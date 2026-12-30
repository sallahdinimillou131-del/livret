import React, { useMemo, useState } from 'react';
import { Banknote, Download, History, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type {
  LedgerFilter,
  PaymentMethod,
  PurchaseRecord,
  QuickEntryType,
  StoreState,
  SupplierPayment,
} from '../../types/store';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  getDictionary,
  shiftDaysISO,
} from '../../i18n/translations';
import {
  CURRENCY_DECIMALS,
  computePurchaseSettlement,
  diffMoney,
  getLocalDateISO,
  roundForCurrency,
} from '../../utils/calculations';
import { EmptyState } from '../ui/Primitives';
import type { EditableRecord } from '../QuickEntrySheet';

interface LedgerViewProps {
  state: StoreState;
  truncatedCollections?: string[];
  onLoadOlder?: () => void;
  isLoadingOlder?: boolean;
  onQuickAdd: (type?: QuickEntryType) => void;
  onEditRecord: (record: EditableRecord) => void;
  onDeleteRecord: (record: EditableRecord) => void;
  onRecordSupplierPayment?: (payload: {
    purchase: PurchaseRecord;
    date: string;
    amount: number;
    paymentMethod: PaymentMethod;
    note?: string;
  }) => void;
  onDeleteSupplierPayment?: (payment: SupplierPayment) => void;
  onExportCsv: () => void;
}

type DateScope = 'all' | 'today' | '7d' | '30d';

export const LedgerView: React.FC<LedgerViewProps> = ({
  state,
  truncatedCollections = [],
  onLoadOlder,
  isLoadingOlder = false,
  onQuickAdd,
  onEditRecord,
  onDeleteRecord,
  onRecordSupplierPayment,
  onDeleteSupplierPayment,
  onExportCsv,
}) => {
  const { settings } = state;
  const t = getDictionary(settings.locale);
  const decimals = CURRENCY_DECIMALS[settings.currency] ?? 2;
  const supplierPayments = state.supplierPayments ?? [];

  const [section, setSection] = useState<'entries' | 'audit'>('entries');
  const [filter, setFilter] = useState<LedgerFilter>('all');
  const [dateScope, setDateScope] = useState<DateScope>('all');
  const [query, setQuery] = useState('');
  const [payingPurchase, setPayingPurchase] = useState<PurchaseRecord | null>(null);
  const [payDate, setPayDate] = useState(getLocalDateISO(settings.timezone));
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [payNote, setPayNote] = useState('');
  const [payError, setPayError] = useState<string | null>(null);

  const today = getLocalDateISO(settings.timezone);
  const totalEntriesCount =
    state.sales.length +
    state.returns.length +
    state.purchases.length +
    supplierPayments.length +
    state.expenses.length +
    state.cashMovements.length;
  const hasActiveFilters = filter !== 'all' || dateScope !== 'all' || query.trim().length > 0;
  const clearFilters = () => {
    setFilter('all');
    setDateScope('all');
    setQuery('');
  };

  const records = useMemo(() => {
    const merged: EditableRecord[] = [
      ...state.sales,
      ...state.returns,
      ...state.purchases,
      ...state.expenses,
      ...state.cashMovements,
    ];

    const minDate =
      dateScope === 'today'
        ? today
        : dateScope === '7d'
        ? shiftDaysISO(today, -6)
        : dateScope === '30d'
        ? shiftDaysISO(today, -29)
        : '';

    const q = query.trim().toLowerCase();

    return merged
      .filter((r) => (filter === 'all' ? true : r.kind === filter))
      .filter((r) => (minDate ? r.date >= minDate : true))
      .filter((r) => {
        if (!q) return true;
        const hay = [
          r.date,
          r.kind,
          r.kind === 'sale' ? r.note : '',
          r.kind === 'return' ? `${r.reason ?? ''} ${t.payment[r.refundMethod]}` : '',
          r.kind === 'purchase' ? `${r.supplier ?? ''} ${r.note ?? ''}` : '',
          r.kind === 'expense' ? `${r.category} ${r.description ?? ''}` : '',
          r.kind === 'cash' ? `${t.cashType[r.movementType]} ${r.note ?? ''}` : '',
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.createdAt < b.createdAt ? 1 : -1));
  }, [state, filter, dateScope, query, today, t]);

  const describe = (r: EditableRecord): { title: string; meta: string; amount: string; tone: string } => {
    if (r.kind === 'sale') {
      const splitText = r.hasBreakdown
        ? [
            r.breakdown.cash ? `${t.payment.cash}: ${formatMoney(r.breakdown.cash, settings.currency, settings.locale, true)}` : '',
            r.breakdown.card ? `${t.payment.card}: ${formatMoney(r.breakdown.card, settings.currency, settings.locale, true)}` : '',
            r.breakdown.transfer ? `${t.payment.transfer}: ${formatMoney(r.breakdown.transfer, settings.currency, settings.locale, true)}` : '',
            r.breakdown.credit ? `${t.payment.credit}: ${formatMoney(r.breakdown.credit, settings.currency, settings.locale, true)}` : '',
          ]
            .filter(Boolean)
            .join(' · ')
        : t.sheet.unallocated;
      return {
        title: r.note ? `${t.ledger.typeLabels.sale} · ${r.note}` : t.ledger.typeLabels.sale,
        meta: splitText || t.sheet.unallocated,
        amount: `+${formatMoney(r.totalAmount, settings.currency, settings.locale)}`,
        tone: 'text-[#146C43]',
      };
    }
    if (r.kind === 'return') {
      return {
        title: r.reason ? `${t.ledger.typeLabels.return} · ${r.reason}` : t.ledger.typeLabels.return,
        meta: t.payment[r.refundMethod],
        amount: `−${formatMoney(r.amount, settings.currency, settings.locale)}`,
        tone: 'text-[#9A6012]',
      };
    }
    if (r.kind === 'purchase') {
      const settlement = computePurchaseSettlement(r, supplierPayments, settings.currency);
      const due = settlement.remainingDue;
      return {
        title: r.supplier ? `${t.ledger.typeLabels.purchase} · ${r.supplier}` : t.ledger.typeLabels.purchase,
        meta:
          due > 0
            ? `${t.sheet.paidAmount}: ${formatMoney(settlement.totalPaid, settings.currency, settings.locale)} · ${t.sheet.remainingDue}: ${formatMoney(due, settings.currency, settings.locale)}`
            : `${t.sheet.paidAmount}: ${formatMoney(settlement.totalPaid, settings.currency, settings.locale)} · ${t.payment[r.paymentMethod]}`,
        amount: formatMoney(r.totalAmount, settings.currency, settings.locale),
        tone: 'text-[#111A18]',
      };
    }
    if (r.kind === 'expense') {
      return {
        title: r.description ? `${r.category} · ${r.description}` : r.category,
        meta: r.isCash ? t.sheet.cashOutHint : `${t.home.nonCashWord} · ${t.payment[r.paymentMethod]}`,
        amount: `−${formatMoney(r.amount, settings.currency, settings.locale)}`,
        tone: 'text-[#A62626]',
      };
    }
    const isOut = r.movementType === 'withdrawal' || r.movementType === 'owner_draw';
    const countDiff =
      r.movementType === 'cash_count' && r.expectedAtCount !== undefined
        ? diffMoney(r.amount, r.expectedAtCount, decimals)
        : null;
    return {
      title: t.cashType[r.movementType],
      meta:
        r.movementType === 'cash_count' && countDiff !== null
          ? `${t.sheet.varianceLabel}: ${countDiff > 0 ? '+' : ''}${formatMoney(countDiff, settings.currency, settings.locale)}${r.note ? ` · ${r.note}` : ''}`
          : r.note || t.ledger.typeLabels.cash,
      amount: `${isOut ? '−' : ''}${formatMoney(r.amount, settings.currency, settings.locale)}`,
      tone: isOut ? 'text-[#43514D]' : 'text-[#111A18]',
    };
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] sm:text-[30px] font-medium tracking-[-0.03em] text-[#111A18]">
            {t.ledger.title}
          </h1>
          <p className="mt-1 text-sm text-[#606F6A]">{t.ledger.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="min-h-[42px] px-3.5 py-2 bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] text-[#111A18] text-xs font-medium rounded-[10px] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.985]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.actions.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickAdd(filter !== 'all' ? filter : undefined)}
            className="min-h-[42px] px-4 py-2 livret-btn-primary text-xs font-medium rounded-[10px] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.nav.add}</span>
          </button>
        </div>
      </div>

      {truncatedCollections.length > 0 && (
        <div className="bg-[#FDF8EE] border border-[#EAD5AE] rounded-xl px-4 py-3 text-xs text-[#784A0D] leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>
            {settings.locale === 'fr'
              ? 'D’autres écritures plus anciennes existent. Les plus récentes sont affichées pour le moment.'
              : settings.locale === 'it'
                ? 'Esistono registrazioni più vecchie. Al momento sono mostrate le più recenti.'
                : settings.locale === 'ar'
                  ? 'توجد عمليات أقدم. تُعرض الآن أحدث الصفحات المحمّلة فقط.'
                  : 'Older records are available. Only the most recent pages are currently loaded.'}
          </span>
          {onLoadOlder && (
            <button
              type="button"
              disabled={isLoadingOlder}
              onClick={onLoadOlder}
              className="min-h-[34px] px-3 py-1.5 rounded-lg bg-white border border-[#D8B97F] hover:bg-[#FAF3E3] text-[#784A0D] font-semibold whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
            >
              {isLoadingOlder
                ? settings.locale === 'fr'
                  ? 'Chargement…'
                  : settings.locale === 'it'
                    ? 'Caricamento…'
                    : settings.locale === 'ar'
                      ? 'جارٍ التحميل…'
                      : 'Loading…'
                : settings.locale === 'fr'
                  ? 'Charger plus'
                  : settings.locale === 'it'
                    ? 'Carica precedenti'
                    : settings.locale === 'ar'
                      ? 'تحميل الأقدم'
                      : 'Load older records'}
            </button>
          )}
        </div>
      )}

      {/* Mode switcher */}
      <div className="flex items-center gap-1 p-1 bg-[#ECEFED] border border-[#E1E5E0]/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setSection('entries')}
          className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-[background-color,color,box-shadow] whitespace-nowrap cursor-pointer ${
            section === 'entries'
              ? 'bg-white text-[#111A18] shadow-[0_1px_2px_rgba(17,26,24,0.08)]'
              : 'text-[#3F4D49] hover:text-[#111A18]'
          }`}
        >
          {t.ledger.entriesTab} ({records.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('audit')}
          className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-[background-color,color,box-shadow] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            section === 'audit'
              ? 'bg-white text-[#111A18] shadow-[0_1px_2px_rgba(17,26,24,0.08)]'
              : 'text-[#3F4D49] hover:text-[#111A18]'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          {t.ledger.auditTab} ({state.auditLogs.length})
        </button>
      </div>

      {section === 'entries' ? (
        <>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#ECEFED] border border-[#E1E5E0]/70 rounded-xl overflow-x-auto no-scrollbar">
              {(['all', 'sale', 'return', 'purchase', 'expense', 'cash'] as LedgerFilter[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-[background-color,color,box-shadow] whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === id
                      ? 'bg-white text-[#111A18] shadow-[0_1px_2px_rgba(17,26,24,0.08)]'
                      : 'text-[#3F4D49] hover:text-[#111A18]'
                  }`}
                >
                  {t.ledger.filters[id]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-60">
                <Search className="w-4 h-4 text-[#606F6A] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.actions.search}
                  aria-label={t.actions.search}
                  className="w-full min-h-[42px] ps-9 pe-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] text-[#111A18] placeholder:text-[#606F6A]/70 livret-control"
                />
              </div>
              <select
                value={dateScope}
                onChange={(e) => setDateScope(e.target.value as DateScope)}
                aria-label={t.ledger.cols.date}
                className="min-h-[42px] ps-3 text-xs font-medium bg-white border border-[#DCE1DC] rounded-[10px] text-[#111A18] livret-control cursor-pointer"
              >
                <option value="all">{t.ledger.dateScopes.all}</option>
                <option value="today">{t.ledger.dateScopes.today}</option>
                <option value="7d">{t.ledger.dateScopes.d7}</option>
                <option value="30d">{t.ledger.dateScopes.d30}</option>
              </select>
            </div>
          </div>

          {records.length === 0 ? (
            totalEntriesCount > 0 && hasActiveFilters ? (
              <EmptyState
                title={
                  settings.locale === 'fr'
                    ? 'Aucun résultat correspondant'
                    : settings.locale === 'it'
                      ? 'Nessun risultato corrispondente'
                      : settings.locale === 'ar'
                        ? 'لا توجد عمليات مطابقة'
                        : 'No matching entries'
                }
                description={
                  settings.locale === 'fr'
                    ? 'Aucune écriture ne correspond à votre recherche ou aux filtres sélectionnés.'
                    : settings.locale === 'it'
                      ? 'Nessuna registrazione corrisponde alla ricerca o ai filtri attivi.'
                      : settings.locale === 'ar'
                        ? 'لا توجد أي عملية تطابق البحث أو عوامل التصفية الحالية.'
                        : 'No entries match your current search or filters.'
                }
                actionLabel={
                  settings.locale === 'fr'
                    ? 'Réinitialiser les filtres'
                    : settings.locale === 'it'
                      ? 'Cancella filtri'
                      : settings.locale === 'ar'
                        ? 'مسح التصفية'
                        : 'Clear filters'
                }
                onAction={clearFilters}
              />
            ) : (
              <EmptyState
                title={t.ledger.emptyTitle}
                description={t.ledger.emptyDesc}
                actionLabel={t.ledger.emptyCta}
                onAction={() => onQuickAdd(filter !== 'all' ? filter : undefined)}
              />
            )
          ) : (
            <div className="livret-card overflow-hidden">
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#E1E5E0] bg-[#F8F9F8] text-start text-xs font-medium text-[#606F6A]">
                      <th className="py-3 ps-5 pe-3 text-start whitespace-nowrap">{t.ledger.cols.date}</th>
                      <th className="py-3 px-3 text-start whitespace-nowrap">{t.ledger.cols.type}</th>
                      <th className="py-3 px-3 text-start">{t.ledger.cols.detail}</th>
                      <th className="py-3 px-3 text-end whitespace-nowrap">{t.ledger.cols.amount}</th>
                      <th className="py-3 ps-3 pe-5 text-end whitespace-nowrap">{t.ledger.cols.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEFED]">
                    {records.map((rec) => {
                      const info = describe(rec);
                      return (
                        <tr key={`${rec.kind}-${rec.id}`} className="hover:bg-[#F8F9F8] transition-colors">
                          <td className="py-3.5 ps-5 pe-3 font-mono text-xs tabular-nums text-[#3F4D49] whitespace-nowrap">
                            {formatDate(rec.date, settings.dateFormat)}
                          </td>
                          <td className="py-3.5 px-3 text-xs font-medium text-[#43514D] whitespace-nowrap">
                            {t.ledger.typeLabels[rec.kind]}
                          </td>
                          <td className="py-3.5 px-3 min-w-[240px]">
                            <p className="font-medium text-[#111A18]">{info.title}</p>
                            <p className="text-xs text-[#667570] mt-0.5">{info.meta}</p>
                          </td>
                          <td className={`py-3.5 px-3 text-end font-mono font-semibold tabular-nums whitespace-nowrap ${info.tone}`}>
                            {info.amount}
                          </td>
                          <td className="py-3.5 ps-3 pe-5 text-end whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {rec.kind === 'purchase' &&
                                onRecordSupplierPayment &&
                                computePurchaseSettlement(rec, supplierPayments, settings.currency)
                                  .remainingDue > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const s = computePurchaseSettlement(
                                        rec,
                                        supplierPayments,
                                        settings.currency
                                      );
                                      setPayingPurchase(rec);
                                      setPayDate(today);
                                      setPayAmount(String(s.remainingDue));
                                      setPayMethod('cash');
                                      setPayNote('');
                                      setPayError(null);
                                    }}
                                    className="min-h-[36px] px-2.5 inline-flex items-center gap-1 rounded-lg text-xs font-medium text-[#16423C] bg-[#EBF2F0] hover:bg-[#DCE8E4] transition-colors cursor-pointer"
                                  >
                                    <Banknote className="w-3.5 h-3.5" />
                                    <span>
                                      {settings.locale === 'fr'
                                        ? 'Payer'
                                        : settings.locale === 'it'
                                          ? 'Paga'
                                          : settings.locale === 'ar'
                                            ? 'تسديد'
                                            : 'Pay'}
                                    </span>
                                  </button>
                                )}
                              <button
                                type="button"
                                onClick={() => onEditRecord(rec)}
                                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#43514D] hover:bg-[#E7EAE7] hover:text-[#111A18] transition-colors cursor-pointer"
                                aria-label={`${t.actions.edit} ${info.title}`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteRecord(rec)}
                                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#667570] hover:bg-[#FEF2F2] hover:text-[#A62626] transition-colors cursor-pointer"
                                aria-label={`${t.actions.delete} ${info.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="md:hidden divide-y divide-[#F0F2F0]">
                {records.map((rec) => {
                  const info = describe(rec);
                  return (
                    <li key={`${rec.kind}-${rec.id}`} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-[#667570] font-mono tabular-nums">
                            {formatDate(rec.date, settings.dateFormat)}
                            <span className="mx-1.5 font-sans" aria-hidden="true">·</span>
                            <span className="font-sans">{t.ledger.typeLabels[rec.kind]}</span>
                          </p>
                          <p className="text-sm font-semibold text-[#111A18] mt-1">{info.title}</p>
                          <p className="text-xs text-[#667570] mt-0.5">{info.meta}</p>
                        </div>
                        <span className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 ${info.tone}`}>
                          {info.amount}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {rec.kind === 'purchase' &&
                          onRecordSupplierPayment &&
                          computePurchaseSettlement(rec, supplierPayments, settings.currency)
                            .remainingDue > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const s = computePurchaseSettlement(
                                  rec,
                                  supplierPayments,
                                  settings.currency
                                );
                                setPayingPurchase(rec);
                                setPayDate(today);
                                setPayAmount(String(s.remainingDue));
                                setPayMethod('cash');
                                setPayNote('');
                                setPayError(null);
                              }}
                              className="min-h-[44px] px-3.5 text-xs font-medium text-[#16423C] bg-[#EBF2F0] hover:bg-[#DCE8E4] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Banknote className="w-3.5 h-3.5" />
                              <span>
                                {settings.locale === 'fr'
                                  ? 'Payer'
                                  : settings.locale === 'it'
                                    ? 'Paga'
                                    : settings.locale === 'ar'
                                      ? 'تسديد'
                                      : 'Pay'}
                              </span>
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => onEditRecord(rec)}
                          className="min-h-[44px] px-3.5 text-xs font-medium text-[#111A18] bg-[#F6F7F6] hover:bg-[#E7EAE7] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          {t.actions.edit}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(rec)}
                          className="min-h-[44px] px-3.5 text-xs font-medium text-[#A62626] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {t.actions.delete}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </>
      ) : (
        <div className="livret-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#ECEFED]">
            <h2 className="font-display text-lg font-medium text-[#111A18] tracking-[-0.015em]">{t.ledger.auditTitle}</h2>
            <p className="text-xs text-[#606F6A] mt-0.5">{t.ledger.auditSubtitle}</p>
          </div>
          {state.auditLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#606F6A]">{t.ledger.auditEmpty}</div>
          ) : (
            <ul className="divide-y divide-[#ECEFED]">
              {state.auditLogs.map((log) => (
                <li key={log.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-[#111A18]">{log.summary}</p>
                    <span className="text-xs font-mono tabular-nums text-[#606F6A]">
                      {formatDateTime(log.timestamp, settings.dateFormat)}
                    </span>
                  </div>
                  <p className="text-xs text-[#3F4D49] mt-1">
                    {t.ledger.auditActions[log.action]}
                    <span className="mx-1.5 text-[#C6CEC7]" aria-hidden="true">·</span>
                    {t.ledger.by} {log.actor}
                    {log.reason ? ` · ${t.ledger.reason}: ${log.reason}` : ''}
                  </p>
                  {(log.before || log.after) && (
                    <div className="mt-2 text-xs text-[#3F4D49] space-y-0.5">
                      {log.before && <p>{t.ledger.before}: {log.before}</p>}
                      {log.after && <p className="text-[#111A18]">{t.ledger.after}: {log.after}</p>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {supplierPayments.length > 0 && section === 'entries' && (filter === 'all' || filter === 'purchase') && (
        <section className="livret-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#ECEFED]">
            <h2 className="font-display text-base font-medium text-[#111A18] tracking-[-0.015em]">
              {settings.locale === 'fr'
                ? 'Règlements fournisseurs datés'
                : settings.locale === 'it'
                  ? 'Pagamenti fornitori datati'
                  : settings.locale === 'ar'
                    ? 'تسديدات الموردين المؤرخة'
                    : 'Dated supplier settlements'}
            </h2>
          </div>
          <ul className="divide-y divide-[#ECEFED]">
            {[...supplierPayments]
              .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.createdAt < b.createdAt ? 1 : -1))
              .map((sp) => (
                <li key={sp.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#111A18] truncate">
                      {sp.supplierName || t.ledger.typeLabels.purchase}
                      {sp.note ? ` · ${sp.note}` : ''}
                    </p>
                    <p className="text-xs text-[#667570] font-mono tabular-nums mt-0.5">
                      {formatDate(sp.date, settings.dateFormat)}
                      <span className="font-sans ms-2">{t.payment[sp.paymentMethod]}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#111A18]">
                      −{formatMoney(sp.amount, settings.currency, settings.locale)}
                    </span>
                    {onDeleteSupplierPayment && (
                      <button
                        type="button"
                        onClick={() => onDeleteSupplierPayment(sp)}
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-[#667570] hover:bg-[#FEF2F2] hover:text-[#A62626] cursor-pointer"
                        aria-label={t.actions.delete}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
          </ul>
        </section>
      )}

      {payingPurchase && onRecordSupplierPayment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1816]/55 backdrop-blur-[3px] p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          onClick={() => setPayingPurchase(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-[#E1E5E0] shadow-[0_24px_60px_-16px_rgba(15,24,22,0.28)] p-5 sm:p-6 space-y-4 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-medium text-[#111A18]">
                {settings.locale === 'fr'
                  ? 'Enregistrer un règlement'
                  : settings.locale === 'it'
                    ? 'Registra pagamento fornitore'
                    : settings.locale === 'ar'
                      ? 'تسجيل أداء للمورد'
                      : 'Record supplier payment'}
              </h2>
              <button
                type="button"
                onClick={() => setPayingPurchase(null)}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#667570] hover:bg-[#F0F2F0] cursor-pointer"
                aria-label={t.actions.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#43514D]">
              {payingPurchase.supplier || t.ledger.typeLabels.purchase} ·{' '}
              {formatDate(payingPurchase.date, settings.dateFormat)} ·{' '}
              {t.sheet.remainingDue}:{' '}
              <strong className="font-mono">
                {formatMoney(
                  computePurchaseSettlement(payingPurchase, supplierPayments, settings.currency)
                    .remainingDue,
                  settings.currency,
                  settings.locale
                )}
              </strong>
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const settlement = computePurchaseSettlement(
                  payingPurchase,
                  supplierPayments,
                  settings.currency
                );
                const parsed = Number(payAmount.replace(/\s/g, '').replace(',', '.'));
                if (
                  !/^\d{4}-\d{2}-\d{2}$/.test(payDate) ||
                  !Number.isFinite(parsed) ||
                  parsed <= 0 ||
                  roundForCurrency(parsed, settings.currency) > settlement.remainingDue
                ) {
                  setPayError(t.sheet.errors.invalidPaid);
                  return;
                }
                setPayError(null);
                onRecordSupplierPayment({
                  purchase: payingPurchase,
                  date: payDate,
                  amount: roundForCurrency(parsed, settings.currency),
                  paymentMethod: payMethod,
                  note: payNote.trim() || undefined,
                });
                setPayingPurchase(null);
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sp-amount" className="block text-xs font-medium text-[#43514D] mb-1">
                    {t.sheet.amountTotal} ({settings.currency})
                  </label>
                  <input
                    id="sp-amount"
                    type="text"
                    inputMode="decimal"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums border border-[#C9D0C9] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="sp-date" className="block text-xs font-medium text-[#43514D] mb-1">
                    {t.sheet.dateLabel}
                  </label>
                  <input
                    id="sp-date"
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm border border-[#C9D0C9] rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['cash', 'card', 'transfer'] as PaymentMethod[]).map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPayMethod(pm)}
                    className={`min-h-[40px] text-xs font-medium rounded-lg border cursor-pointer ${
                      payMethod === pm
                        ? 'bg-[#16423C] border-[#16423C] text-white'
                        : 'bg-white border-[#DFE3DF] text-[#43514D]'
                    }`}
                  >
                    {t.payment[pm]}
                  </button>
                ))}
              </div>
              <input
                type="text"
                maxLength={300}
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder={t.sheet.notePlaceholder}
                className="w-full min-h-[42px] px-3 text-sm border border-[#C9D0C9] rounded-lg"
              />
              {payError && <p role="alert" className="text-xs font-medium text-[#A62626]">{payError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingPurchase(null)}
                  className="min-h-[42px] px-4 text-xs font-medium border border-[#DFE3DF] rounded-lg cursor-pointer"
                >
                  {t.actions.cancel}
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 text-xs font-medium text-white bg-[#16423C] hover:bg-[#0E2F2B] rounded-lg cursor-pointer"
                >
                  {t.actions.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
