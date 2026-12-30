import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { CashMovementType, QuickEntryType, StoreState } from '../../types/store';
import {
  CURRENCY_DECIMALS,
  computeExpectedCash,
  diffMoney,
  getLocalDateISO,
  roundForCurrency,
} from '../../utils/calculations';
import { formatDate, formatMoney, getDictionary } from '../../i18n/translations';
import { MetricBlock } from '../ui/Primitives';
import type { EditableRecord } from '../QuickEntrySheet';

interface CashViewProps {
  state: StoreState;
  onQuickAdd: (type: QuickEntryType) => void;
  onSaveCashCount: (params: { date: string; countedAmount: number; note?: string }) => void;
  onEditRecord: (record: EditableRecord) => void;
  onDeleteRecord: (record: EditableRecord) => void;
}

export const CashView: React.FC<CashViewProps> = ({
  state,
  onQuickAdd,
  onSaveCashCount,
  onEditRecord,
  onDeleteRecord,
}) => {
  const { settings } = state;
  const t = getDictionary(settings.locale);
  const decimals = CURRENCY_DECIMALS[settings.currency] ?? 2;

  const [countInput, setCountInput] = useState('');
  const [countNote, setCountNote] = useState('');
  const [countDate, setCountDate] = useState(getLocalDateISO(settings.timezone));
  const [countError, setCountError] = useState<string | null>(null);

  const cashInfo = useMemo(
    () =>
      computeExpectedCash(
        state.sales,
        state.returns,
        state.purchases,
        state.expenses,
        state.cashMovements,
        undefined,
        settings.currency,
        state.supplierPayments ?? [],
        state.creditEntries ?? []
      ),
    [state, settings.currency]
  );

  const movements = useMemo(
    () =>
      [...state.cashMovements].sort((a, b) =>
        a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.createdAt < b.createdAt ? 1 : -1
      ),
    [state.cashMovements]
  );

  const parsedCount = Number(countInput.replace(/\s/g, '').replace(',', '.'));
  const liveVariance =
    countInput.trim() !== '' && Number.isFinite(parsedCount) && parsedCount >= 0
      ? diffMoney(roundForCurrency(parsedCount, settings.currency), cashInfo.expected, decimals)
      : null;

  const lastCountVariance =
    cashInfo.latestCount && cashInfo.latestCount.expectedAtCount !== undefined
      ? diffMoney(cashInfo.latestCount.amount, cashInfo.latestCount.expectedAtCount, decimals)
      : null;

  const handleCountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(countDate) ||
      countInput.trim() === '' ||
      !Number.isFinite(parsedCount) ||
      parsedCount < 0 ||
      parsedCount > 100000000
    ) {
      setCountError(t.cash.invalidCount);
      return;
    }
    setCountError(null);
    onSaveCashCount({
      date: countDate,
      countedAmount: roundForCurrency(parsedCount, settings.currency),
      note: countNote.trim() || undefined,
    });
    setCountInput('');
    setCountNote('');
  };

  const isOutflow = (mt: CashMovementType) => mt === 'withdrawal' || mt === 'owner_draw';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] sm:text-[30px] font-medium tracking-[-0.03em] text-[#111A18]">
            {t.cash.title}
          </h1>
          <p className="mt-1 text-sm text-[#606F6A]">{t.cash.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => onQuickAdd('cash')}
          className="min-h-[44px] px-4 py-2 livret-btn-primary text-sm font-medium rounded-[10px] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.cash.newMovement}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricBlock
          label={t.cash.theoreticalBalance}
          value={formatMoney(cashInfo.expected, settings.currency, settings.locale)}
          provenance={{ type: 'calculated', text: t.provenance.calculated }}
          emphasized
          variant="pine-tint"
          subline={t.cash.theoreticalSub}
        />
        <MetricBlock
          label={t.cash.lastPhysicalCount}
          value={
            cashInfo.latestCount
              ? formatMoney(cashInfo.latestCount.amount, settings.currency, settings.locale)
              : '—'
          }
          provenance={{
            type: cashInfo.latestCount ? 'recorded' : 'unavailable',
            text: cashInfo.latestCount ? t.provenance.recorded : t.provenance.unavailable,
          }}
          subline={
            cashInfo.latestCount
              ? `${t.cash.recordedOn} ${formatDate(cashInfo.latestCount.date, settings.dateFormat)}`
              : t.cash.noCountYet
          }
        />
        <MetricBlock
          label={t.cash.lastVariance}
          value={
            lastCountVariance !== null
              ? `${lastCountVariance > 0 ? '+' : ''}${formatMoney(lastCountVariance, settings.currency, settings.locale)}`
              : '—'
          }
          provenance={{
            type: lastCountVariance !== null ? 'calculated' : 'unavailable',
            text: lastCountVariance !== null ? t.provenance.calculated : t.provenance.unavailable,
          }}
          valueTone={
            lastCountVariance === null
              ? 'muted'
              : lastCountVariance === 0
              ? 'positive'
              : 'warning'
          }
          subline={t.cash.varianceSub}
        />
      </div>

      {cashInfo.unbrokenSalesWithoutBreakdown > 0 && (
        <p className="text-xs text-[#9A6012] bg-[#FDF8EE] border border-[#EAD5AE] rounded-xl px-4 py-3">
          {t.cash.unbrokenWarn.replace('{count}', String(cashInfo.unbrokenSalesWithoutBreakdown))}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 livret-card p-5 sm:p-6">
          <h2 className="font-display text-lg font-medium text-[#111A18] tracking-[-0.015em] mb-1">
            {t.cash.breakdownTitle}
          </h2>
          <p className="text-xs text-[#606F6A] mb-4">{t.cash.breakdownSub}</p>

          <dl className="divide-y divide-[#ECEFED] text-sm">
            {[
              { label: t.cash.rows.opening, value: cashInfo.openingAndDeposits, sign: '+' },
              { label: t.cash.rows.sales, value: cashInfo.cashSales, sign: '+' },
              ...(cashInfo.cashCreditRepayments > 0
                ? [{ label: t.cash.rows.creditRepayments, value: cashInfo.cashCreditRepayments, sign: '+' }]
                : []),
              { label: t.cash.rows.returns, value: cashInfo.cashReturns, sign: '−' },
              { label: t.cash.rows.purchases, value: cashInfo.cashPurchases, sign: '−' },
              { label: t.cash.rows.expenses, value: cashInfo.cashExpenses, sign: '−' },
              { label: t.cash.rows.withdrawals, value: cashInfo.withdrawalsAndDraws, sign: '−' },
            ].map((row) => (
              <div key={row.label} className="py-3 flex items-center justify-between gap-3">
                <dt className="text-[#3F4D49]">{row.label}</dt>
                <dd className="font-mono tabular-nums font-medium text-[#111A18] whitespace-nowrap">
                  {row.sign} {formatMoney(row.value, settings.currency, settings.locale)}
                </dd>
              </div>
            ))}
            <div className="pt-3.5 flex items-center justify-between gap-3">
              <dt className="font-display font-medium text-[#111A18]">{t.cash.rows.total}</dt>
              <dd className="font-mono tabular-nums text-base font-bold text-[#16423C] whitespace-nowrap">
                {formatMoney(cashInfo.expected, settings.currency, settings.locale)}
              </dd>
            </div>
          </dl>
        </section>

        <section className="lg:col-span-6 livret-card p-5 sm:p-6">
          <h2 className="font-display text-lg font-medium text-[#111A18] tracking-[-0.015em] mb-1">
            {t.cash.countTitle}
          </h2>
          <p className="text-xs text-[#606F6A] mb-4">{t.cash.countSub}</p>

          <form onSubmit={handleCountSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="cc-amount" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
                  {t.cash.countedAmountLabel} ({settings.currency})
                </label>
                <input
                  id="cc-amount"
                  type="text"
                  inputMode="decimal"
                  value={countInput}
                  onChange={(e) => setCountInput(e.target.value)}
                  placeholder={decimals === 0 ? '0' : '0.00'}
                  className="w-full min-h-[46px] px-3.5 text-lg font-mono font-semibold tabular-nums bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
              <div>
                <label htmlFor="cc-date" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
                  {t.cash.countDateLabel}
                </label>
                <input
                  id="cc-date"
                  type="date"
                  value={countDate}
                  onChange={(e) => setCountDate(e.target.value)}
                  className="w-full min-h-[46px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cc-note" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
                {t.cash.noteOptional}
              </label>
              <input
                id="cc-note"
                type="text"
                maxLength={300}
                value={countNote}
                onChange={(e) => setCountNote(e.target.value)}
                placeholder={t.sheet.notePlaceholder}
                className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
              />
            </div>

            <div className="bg-[#F4F5F3] border border-[#E1E5E0] rounded-xl px-4 py-3 flex items-center justify-between text-sm">
              <span className="text-[#3F4D49]">{t.cash.estimatedVariance}</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  liveVariance === null
                    ? 'text-[#606F6A]'
                    : liveVariance === 0
                    ? 'text-[#146C43]'
                    : 'text-[#9A6012]'
                }`}
              >
                {liveVariance === null
                  ? '—'
                  : `${liveVariance > 0 ? '+' : ''}${formatMoney(liveVariance, settings.currency, settings.locale)}`}
              </span>
            </div>

            {countError && <p role="alert" className="text-xs font-medium text-[#A62626]">{countError}</p>}

            <button
              type="submit"
              className="w-full min-h-[46px] px-5 py-2.5 livret-btn-primary text-sm font-medium rounded-[10px] cursor-pointer"
            >
              {t.cash.saveCountBtn}
            </button>
          </form>
        </section>
      </div>

      <section className="livret-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ECEFED]">
          <h2 className="font-display text-lg font-medium text-[#111A18] tracking-[-0.015em]">{t.cash.historyTitle}</h2>
        </div>
        {movements.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#606F6A]">{t.cash.historyEmpty}</div>
        ) : (
          <ul className="divide-y divide-[#ECEFED]">
            {movements.map((m) => {
              const diff =
                m.movementType === 'cash_count' && m.expectedAtCount !== undefined
                  ? diffMoney(m.amount, m.expectedAtCount, decimals)
                  : null;
              return (
                <li
                  key={m.id}
                  className="px-5 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:bg-[#FAFBF9] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#111A18]">
                      {t.cashType[m.movementType]}
                      {m.note ? ` · ${m.note}` : ''}
                    </p>
                    <p className="text-xs text-[#667570] mt-0.5 font-mono tabular-nums">
                      {formatDate(m.date, settings.dateFormat)}
                      {diff !== null && (
                        <span className="font-sans ms-2 text-[#43514D]">
                          · {t.sheet.varianceLabel}: {diff > 0 ? '+' : ''}
                          {formatMoney(diff, settings.currency, settings.locale)}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${
                        isOutflow(m.movementType) ? 'text-[#43514D]' : 'text-[#111A18]'
                      }`}
                    >
                      {isOutflow(m.movementType) ? '−' : ''}
                      {formatMoney(m.amount, settings.currency, settings.locale)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditRecord(m)}
                      className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#43514D] hover:bg-[#E7EAE7] cursor-pointer"
                      aria-label={t.actions.edit}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(m)}
                      className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#667570] hover:bg-[#FEF2F2] hover:text-[#A62626] cursor-pointer"
                      aria-label={t.actions.delete}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
