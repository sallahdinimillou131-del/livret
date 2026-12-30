import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  CornerUpLeft,
  Package,
  Plus,
  Receipt,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import type { AppView, QuickEntryType, StoreActivity, StoreSettings, StoreState } from '../../types/store';
import {
  CURRENCY_DECIMALS,
  computeDailySeries,
  computeExpectedCash,
  computePeriodSummary,
  computePurchaseSettlement,
  computeStockAlerts,
  diffMoney,
  getLocalDateISO,
  sumMoney,
} from '../../utils/calculations';
import {
  formatDate,
  formatDateShort,
  formatMoney,
  getDictionary,
  shiftDaysISO,
} from '../../i18n/translations';
import { EmptyState, MetricBlock } from '../ui/Primitives';
import { SalesBarChart } from '../charts/SalesBarChart';
import type { EditableRecord } from '../QuickEntrySheet';

const GENERIC_STORE_NAMES = new Set(['my shop', 'ma boutique', 'il mio negozio', 'متجري']);
const GENERIC_OWNER_NAMES = new Set(['owner', 'propriétaire', 'titolare', 'المالك']);

const SETUP_CARD_COPY = {
  en: {
    title: 'Personalize your shop',
    desc: 'Set your shop name, owner name, and activity so your ledger feels like yours.',
    storeLabel: 'Shop name',
    ownerLabel: 'Owner name',
    activityLabel: 'Activity',
    save: 'Save profile',
    saving: 'Saving…',
    dismiss: 'Later',
  },
  fr: {
    title: 'Personnalisez votre boutique',
    desc: 'Renseignez le nom de votre boutique, votre nom et votre activité.',
    storeLabel: 'Nom de la boutique',
    ownerLabel: 'Nom du propriétaire',
    activityLabel: 'Activité',
    save: 'Enregistrer',
    saving: 'Enregistrement…',
    dismiss: 'Plus tard',
  },
  it: {
    title: 'Personalizza il tuo negozio',
    desc: 'Inserisci nome del negozio, nome del titolare e tipo di attività.',
    storeLabel: 'Nome negozio',
    ownerLabel: 'Nome titolare',
    activityLabel: 'Attività',
    save: 'Salva profilo',
    saving: 'Salvataggio…',
    dismiss: 'Più tardi',
  },
  ar: {
    title: 'خصّص متجرك',
    desc: 'أدخل اسم متجرك واسم المالك ونوع النشاط ليصبح السجل باسمك.',
    storeLabel: 'اسم المتجر',
    ownerLabel: 'اسم المالك',
    activityLabel: 'نوع النشاط',
    save: 'حفظ البيانات',
    saving: 'جارٍ الحفظ…',
    dismiss: 'لاحقاً',
  },
} as const;

interface HomeViewProps {
  state: StoreState;
  onQuickAdd: (type: QuickEntryType) => void;
  onEditRecord: (record: EditableRecord) => void;
  onNavigate: (view: AppView) => void;
  onUpdateSettings?: (partial: Partial<StoreSettings>) => Promise<boolean> | void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  state,
  onQuickAdd,
  onEditRecord,
  onNavigate,
  onUpdateSettings,
}) => {
  const { settings } = state;
  const t = getDictionary(settings.locale);
  const decimals = CURRENCY_DECIMALS[settings.currency] ?? 2;
  const today = getLocalDateISO(settings.timezone);
  const monthStart = shiftDaysISO(today, -29);
  const chartStart = shiftDaysISO(today, -13);

  const todaySummary = useMemo(
    () => computePeriodSummary(state, today, today, undefined, settings.currency),
    [state, today, settings.currency]
  );

  const monthSummary = useMemo(
    () => computePeriodSummary(state, monthStart, today, undefined, settings.currency),
    [state, monthStart, today, settings.currency]
  );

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

  const daily14 = useMemo(
    () => computeDailySeries(state, chartStart, today, settings.currency),
    [state, chartStart, today, settings.currency]
  );

  const stockAlerts = useMemo(() => computeStockAlerts(state.stockItems), [state.stockItems]);

  const totalPurchasesDue = useMemo(
    () =>
      sumMoney(
        state.purchases.map(
          (p) => computePurchaseSettlement(p, state.supplierPayments ?? [], settings.currency).remainingDue
        ),
        decimals
      ),
    [state.purchases, state.supplierPayments, settings.currency, decimals]
  );

  const lastEntryDate = useMemo(() => {
    const allDates = [
      ...state.sales.map((s) => s.date),
      ...state.returns.map((r) => r.date),
      ...state.purchases.map((p) => p.date),
      ...state.expenses.map((e) => e.date),
      ...state.cashMovements.map((c) => c.date),
    ];
    if (allDates.length === 0) return null;
    return allDates.sort().reverse()[0];
  }, [state]);

  const recentRecords = useMemo(() => {
    const merged: EditableRecord[] = [
      ...state.sales,
      ...state.returns,
      ...state.purchases,
      ...state.expenses,
      ...state.cashMovements,
    ];
    return merged.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 5);
  }, [state]);

  const renderRowTitle = (rec: EditableRecord) => {
    if (rec.kind === 'sale') return rec.note ? `${t.ledger.typeLabels.sale} · ${rec.note}` : t.ledger.typeLabels.sale;
    if (rec.kind === 'return') return rec.reason ? `${t.ledger.typeLabels.return} · ${rec.reason}` : t.ledger.typeLabels.return;
    if (rec.kind === 'purchase') return rec.supplier ? `${t.ledger.typeLabels.purchase} · ${rec.supplier}` : t.ledger.typeLabels.purchase;
    if (rec.kind === 'expense') return rec.description ? `${rec.category} · ${rec.description}` : rec.category;
    return t.cashType[rec.movementType];
  };

  const renderRowAmount = (rec: EditableRecord) => {
    if (rec.kind === 'sale')
      return { text: `+${formatMoney(rec.totalAmount, settings.currency, settings.locale)}`, tone: 'text-[#146C43]' };
    if (rec.kind === 'return')
      return { text: `−${formatMoney(rec.amount, settings.currency, settings.locale)}`, tone: 'text-[#9A6012]' };
    if (rec.kind === 'purchase')
      return { text: formatMoney(rec.totalAmount, settings.currency, settings.locale), tone: 'text-[#111A18]' };
    if (rec.kind === 'expense')
      return { text: `−${formatMoney(rec.amount, settings.currency, settings.locale)}`, tone: 'text-[#A62626]' };
    if (rec.movementType === 'withdrawal' || rec.movementType === 'owner_draw') {
      return { text: `−${formatMoney(rec.amount, settings.currency, settings.locale)}`, tone: 'text-[#43514D]' };
    }
    return { text: formatMoney(rec.amount, settings.currency, settings.locale), tone: 'text-[#111A18]' };
  };

  const alerts: Array<{
    key: string;
    title: string;
    detail: string;
    action: string;
    target: AppView;
  }> = [];

  if (stockAlerts.length > 0) {
    alerts.push({
      key: 'stock',
      title:
        stockAlerts.length === 1
          ? t.home.alertStockTitleOne
          : t.home.alertStockTitleMany.replace('{count}', String(stockAlerts.length)),
      detail: t.home.alertStockDetail.replace(
        '{names}',
        stockAlerts.slice(0, 2).map((a) => a.name).join(', ')
      ),
      action: t.home.alertStockAction,
      target: 'stock',
    });
  }

  if (totalPurchasesDue > 0) {
    alerts.push({
      key: 'due',
      title: t.home.alertDueTitle.replace(
        '{amount}',
        formatMoney(totalPurchasesDue, settings.currency, settings.locale)
      ),
      detail: t.home.alertDueDetail,
      action: t.home.alertDueAction,
      target: 'ledger',
    });
  }

  if (cashInfo.latestCount && cashInfo.latestCount.expectedAtCount !== undefined) {
    const diff = diffMoney(cashInfo.latestCount.amount, cashInfo.latestCount.expectedAtCount, decimals);
    if (Math.abs(diff) > 0.001) {
      alerts.push({
        key: 'cash-diff',
        title: t.home.alertCashDiffTitle.replace(
          '{amount}',
          `${diff > 0 ? '+' : ''}${formatMoney(diff, settings.currency, settings.locale)}`
        ),
        detail: t.home.alertCashDiffDetail.replace(
          '{date}',
          formatDate(cashInfo.latestCount.date, settings.dateFormat)
        ),
        action: t.home.alertCashDiffAction,
        target: 'cash',
      });
    }
  }

  const firstName = settings.ownerName.trim().split(' ')[0] || '';
  const needsSetup =
    GENERIC_STORE_NAMES.has(settings.storeName.trim().toLowerCase()) ||
    GENERIC_OWNER_NAMES.has(settings.ownerName.trim().toLowerCase());
  const dismissKey = `livret_setup_dismissed_${settings.storeId}`;

  const [setupDismissed, setSetupDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(dismissKey) === '1';
    } catch {
      return false;
    }
  });
  const [setupStore, setSetupStore] = useState(
    GENERIC_STORE_NAMES.has(settings.storeName.trim().toLowerCase()) ? '' : settings.storeName
  );
  const [setupOwner, setSetupOwner] = useState(
    GENERIC_OWNER_NAMES.has(settings.ownerName.trim().toLowerCase()) ? '' : settings.ownerName
  );
  const [setupActivity, setSetupActivity] = useState<StoreActivity>(settings.activity);
  const [setupBusy, setSetupBusy] = useState(false);

  const setupCopy = SETUP_CARD_COPY[settings.locale] ?? SETUP_CARD_COPY.en;

  const dismissSetup = () => {
    setSetupDismissed(true);
    try {
      window.localStorage.setItem(dismissKey, '1');
    } catch {
      // Ignore storage error
    }
  };

  const handleSaveSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateSettings || setupBusy) return;
    const nextStore = setupStore.trim() || settings.storeName;
    const nextOwner = setupOwner.trim() || settings.ownerName;
    if (!nextStore || !nextOwner) return;
    setSetupBusy(true);
    try {
      const res = await onUpdateSettings({
        storeName: nextStore,
        ownerName: nextOwner,
        activity: setupActivity,
      });
      if (res !== false) {
        dismissSetup();
      }
    } finally {
      setSetupBusy(false);
    }
  };

  const checklistDismissKey = `livret_checklist_dismissed_${settings.storeId}`;
  const [checklistDismissed, setChecklistDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(checklistDismissKey) === '1';
    } catch {
      return false;
    }
  });
  const dismissChecklist = () => {
    setChecklistDismissed(true);
    try {
      window.localStorage.setItem(checklistDismissKey, '1');
    } catch {
      // Ignore storage error
    }
  };

  const hasOpeningCash = state.cashMovements.some((c) => c.movementType === 'opening');
  const hasAnySale = state.sales.length > 0;
  const hasAnyStock = state.stockItems.length > 0;
  const hasNamedShop = !needsSetup;
  const checklistSteps = [
    {
      id: 'shop',
      done: hasNamedShop,
      label:
        settings.locale === 'fr'
          ? 'Nommez votre boutique'
          : settings.locale === 'it'
            ? 'Dai un nome al negozio'
            : settings.locale === 'ar'
              ? 'سمِّ متجرك'
              : 'Name your shop',
      action: () => onNavigate('settings'),
    },
    {
      id: 'opening',
      done: hasOpeningCash,
      label:
        settings.locale === 'fr'
          ? 'Enregistrez votre fond de caisse'
          : settings.locale === 'it'
            ? 'Registra il fondo cassa iniziale'
            : settings.locale === 'ar'
              ? 'سجّل الرصيد الافتتاحي للصندوق'
              : 'Record your opening cash',
      action: () => onQuickAdd('cash'),
    },
    {
      id: 'sale',
      done: hasAnySale,
      label:
        settings.locale === 'fr'
          ? 'Saisissez votre première vente du jour'
          : settings.locale === 'it'
            ? 'Registra la prima vendita del giorno'
            : settings.locale === 'ar'
              ? 'سجّل أول ملخص مبيعات يومي'
              : 'Log your first daily sale summary',
      action: () => onQuickAdd('sale'),
    },
    {
      id: 'stock',
      done: hasAnyStock,
      label:
        settings.locale === 'fr'
          ? 'Optionnel : ajoutez un article en stock'
          : settings.locale === 'it'
            ? 'Opzionale: aggiungi un articolo a magazzino'
            : settings.locale === 'ar'
              ? 'اختياري: أضف منتجاً لجرد المخزون'
              : 'Optional: add a stock item to count',
      action: () => onNavigate('stock'),
    },
  ];
  const checklistCompleted = checklistSteps.filter((s) => s.done).length;
  const showChecklist = !checklistDismissed && checklistCompleted < 3;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] sm:text-[32px] font-medium tracking-[-0.03em] text-[#111A18] leading-tight">
            {firstName ? `${t.home.greeting}, ${firstName}` : t.home.greeting}
          </h1>
          <p className="mt-1 text-xs sm:text-[13px] text-[#606F6A]">
            {settings.storeName}
            <span className="mx-1.5 text-[#C6CEC7]" aria-hidden="true">·</span>
            {lastEntryDate
              ? `${t.home.lastEntry}: ${formatDate(lastEntryDate, settings.dateFormat)}`
              : t.home.noEntriesYet}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onQuickAdd('sale')}
          className="min-h-[46px] px-5 py-2.5 livret-btn-primary text-sm font-medium rounded-[10px] flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2.3} />
          <span>{t.actions.addSales}</span>
        </button>
      </div>

      {needsSetup && !setupDismissed && onUpdateSettings && (
        <section className="livret-card p-5">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-medium text-[#111A18] tracking-[-0.015em]">
                {setupCopy.title}
              </h2>
              <p className="text-xs text-[#606F6A] mt-0.5 leading-relaxed">{setupCopy.desc}</p>
            </div>
            <button
              type="button"
              onClick={dismissSetup}
              className="min-h-[40px] min-w-[40px] -mt-1 -me-1 flex items-center justify-center rounded-lg text-[#667570] hover:bg-[#F0F2F0] shrink-0 cursor-pointer"
              aria-label={setupCopy.dismiss}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSaveSetup} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label htmlFor="home-setup-store" className="block text-xs font-medium text-[#43514D] mb-1">
                {setupCopy.storeLabel}
              </label>
              <input
                id="home-setup-store"
                type="text"
                maxLength={120}
                value={setupStore}
                onChange={(e) => setSetupStore(e.target.value)}
                placeholder={settings.storeName}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
              />
            </div>
            <div>
              <label htmlFor="home-setup-owner" className="block text-xs font-medium text-[#3F4D49] mb-1">
                {setupCopy.ownerLabel}
              </label>
              <input
                id="home-setup-owner"
                type="text"
                maxLength={120}
                value={setupOwner}
                onChange={(e) => setSetupOwner(e.target.value)}
                placeholder={settings.ownerName}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
              />
            </div>
            <div>
              <label htmlFor="home-setup-act" className="block text-xs font-medium text-[#3F4D49] mb-1">
                {setupCopy.activityLabel}
              </label>
              <select
                id="home-setup-act"
                value={setupActivity}
                onChange={(e) => setSetupActivity(e.target.value as StoreActivity)}
                className="w-full min-h-[42px] ps-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control cursor-pointer"
              >
                {(['grocery', 'general_retail', 'bakery_depot', 'hardware', 'other'] as StoreActivity[]).map(
                  (act) => (
                    <option key={act} value={act}>
                      {t.activity[act]}
                    </option>
                  )
                )}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={setupBusy}
                className="flex-1 min-h-[42px] px-4 livret-btn-primary disabled:opacity-60 text-xs font-medium rounded-[10px] whitespace-nowrap cursor-pointer"
              >
                {setupBusy ? setupCopy.saving : setupCopy.save}
              </button>
              <button
                type="button"
                onClick={dismissSetup}
                className="min-h-[42px] px-3 text-xs font-medium text-[#606F6A] hover:text-[#111A18] whitespace-nowrap cursor-pointer"
              >
                {setupCopy.dismiss}
              </button>
            </div>
          </form>
        </section>
      )}

      {showChecklist && (
        <section className="livret-card p-5">
          <div className="flex items-start justify-between gap-3 mb-3.5">
            <div>
              <h2 className="font-display text-base font-medium text-[#111A18] tracking-[-0.015em]">
                {settings.locale === 'fr'
                  ? 'Bien démarrer avec Livret'
                  : settings.locale === 'it'
                    ? 'Primi passi con Livret'
                    : settings.locale === 'ar'
                      ? 'خطوات البدء مع Livret'
                      : 'Getting started checklist'}
              </h2>
              <p className="text-xs text-[#667570] mt-0.5">
                {settings.locale === 'fr'
                  ? `${checklistCompleted} / ${checklistSteps.length} étapes effectuées — aucune donnée fictive n’est créée.`
                  : settings.locale === 'it'
                    ? `${checklistCompleted} / ${checklistSteps.length} passaggi completati — nessun dato fittizio.`
                    : settings.locale === 'ar'
                      ? `اكتملت ${checklistCompleted} من ${checklistSteps.length} خطوات — يبدأ Livret فارغاً دون أي بيانات وهمية.`
                      : `${checklistCompleted} of ${checklistSteps.length} done — Livret starts completely clean with no sample data.`}
              </p>
            </div>
            <button
              type="button"
              onClick={dismissChecklist}
              className="min-h-[36px] min-w-[36px] -mt-1 -me-1 flex items-center justify-center rounded-lg text-[#667570] hover:bg-[#F0F2F0] cursor-pointer"
              aria-label={setupCopy.dismiss}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {checklistSteps.map((step) => (
              <button
                key={step.id}
                type="button"
                onClick={step.action}
                className={`min-h-[46px] px-3 py-2.5 rounded-xl border text-start flex items-center gap-2.5 text-xs transition-colors cursor-pointer ${
                  step.done
                    ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#146C43]'
                    : 'bg-[#F6F7F6] hover:bg-[#EBF2F0] border-[#DFE3DF] text-[#111A18]'
                }`}
              >
                {step.done ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#146C43]" />
                ) : (
                  <Circle className="w-4 h-4 shrink-0 text-[#667570]" />
                )}
                <span className={step.done ? 'line-through opacity-80 font-medium' : 'font-medium'}>
                  {step.label}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Fast secondary shortcuts row */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {[
          { type: 'return' as QuickEntryType, label: t.home.shortcuts.return, icon: CornerUpLeft },
          { type: 'expense' as QuickEntryType, label: t.home.shortcuts.expense, icon: Receipt },
          { type: 'purchase' as QuickEntryType, label: t.home.shortcuts.purchase, icon: Package },
          { type: 'cash' as QuickEntryType, label: t.home.shortcuts.cash, icon: Wallet },
        ].map(({ type, label, icon: Icon }) => (
          <button
            key={type}
            type="button"
            onClick={() => onQuickAdd(type)}
            className="min-h-[42px] px-3.5 py-2 bg-white hover:bg-[#F8F9F8] border border-[#E1E5E0] hover:border-[#16423C]/35 shadow-[0_1px_2px_rgba(17,26,24,0.025)] text-[#111A18] text-xs font-medium rounded-[10px] transition-[background-color,border-color,transform] active:scale-[0.985] inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Icon className="w-3.5 h-3.5 text-[#16423C]" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Primary KPI Grid — single selective Obsidian-Pine focal card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <MetricBlock
          label={t.home.netSalesToday}
          value={formatMoney(todaySummary.netSales, settings.currency, settings.locale)}
          provenance={{ type: 'calculated', text: t.provenance.calculated }}
          emphasized
          variant="obsidian"
          subline={
            <span className="tabular-nums">
              {t.home.gross} {formatMoney(todaySummary.grossSales, settings.currency, settings.locale)} ·{' '}
              {t.home.returns} {formatMoney(todaySummary.returnsTotal, settings.currency, settings.locale)}
              {todaySummary.salesCount > 1 ? ` · ${todaySummary.salesCount} ${t.home.entries}` : ''}
            </span>
          }
          onClick={() => onNavigate('ledger')}
        />

        <MetricBlock
          label={t.home.netSales30d}
          value={formatMoney(monthSummary.netSales, settings.currency, settings.locale)}
          provenance={{ type: 'calculated', text: t.provenance.calculated }}
          subline={
            <span className="tabular-nums">
              {monthSummary.salesCount} {t.home.summaries} · {t.home.returns}{' '}
              {formatMoney(monthSummary.returnsTotal, settings.currency, settings.locale)}
            </span>
          }
          onClick={() => onNavigate('reports')}
        />

        <MetricBlock
          label={t.home.expectedCash}
          value={formatMoney(cashInfo.expected, settings.currency, settings.locale)}
          provenance={{ type: 'calculated', text: t.provenance.calculated }}
          subline={
            cashInfo.latestCount
              ? `${t.home.lastCount}: ${formatMoney(cashInfo.latestCount.amount, settings.currency, settings.locale)}`
              : t.home.cashSublineDefault
          }
          onClick={() => onNavigate('cash')}
        />

        <MetricBlock
          label={t.home.expenses30d}
          value={formatMoney(monthSummary.expensesTotal, settings.currency, settings.locale)}
          provenance={{ type: 'recorded', text: t.provenance.recorded }}
          subline={
            <span className="tabular-nums">
              {t.home.cashWord} {formatMoney(monthSummary.expensesCash, settings.currency, settings.locale)} ·{' '}
              {t.home.nonCashWord} {formatMoney(monthSummary.expensesNonCash, settings.currency, settings.locale)}
            </span>
          }
          onClick={() => onNavigate('reports')}
        />
      </div>

      {/* Actionable Alerts (up to 3) */}
      {alerts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {alerts.slice(0, 3).map((alert) => (
            <div
              key={alert.key}
              className="bg-[#FEF7EA] border border-[#E8D2AA] rounded-2xl px-4 py-3.5 flex items-start justify-between gap-4 shadow-[0_1px_2px_rgba(17,26,24,0.02)]"
            >
              <div className="flex items-start gap-3 min-w-0">
                <AlertTriangle className="w-4 h-4 text-[#9A6012] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#111A18]">{alert.title}</p>
                  <p className="text-xs text-[#3F4D49] mt-0.5 leading-relaxed">{alert.detail}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(alert.target)}
                className="text-xs font-semibold text-[#9A6012] hover:text-[#784A0D] inline-flex items-center gap-1 whitespace-nowrap shrink-0 min-h-[40px] -my-1 px-1 cursor-pointer"
              >
                {alert.action}
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main split: Chart + Recent Entries */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-7 livret-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-lg font-medium text-[#111A18] tracking-[-0.015em]">{t.home.chartTitle}</h2>
              <p className="text-xs text-[#606F6A] mt-0.5">{t.home.chartSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-[#16423C] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.home.detailedReports}
            </button>
          </div>
          <SalesBarChart data={daily14} currency={settings.currency} locale={settings.locale} height={210} />
        </section>

        <section className="xl:col-span-5 livret-card flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-[#ECEFED] flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-medium text-[#111A18] tracking-[-0.015em]">{t.home.recentTitle}</h2>
              <p className="text-xs text-[#606F6A] mt-0.5">{t.home.recentSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ledger')}
              className="text-xs font-medium text-[#16423C] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.actions.viewAll}
            </button>
          </div>

          {recentRecords.length === 0 ? (
            <div className="p-5 flex-1 flex items-center">
              <div className="w-full">
                <EmptyState
                  title={t.home.recentEmptyTitle}
                  description={t.home.recentEmptyDesc}
                  actionLabel={t.home.recentEmptyCta}
                  onAction={() => onQuickAdd('sale')}
                />
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-[#ECEFED]">
              {recentRecords.map((rec) => {
                const amt = renderRowAmount(rec);
                const Icon =
                  rec.kind === 'sale'
                    ? TrendingUp
                    : rec.kind === 'return'
                    ? CornerUpLeft
                    : rec.kind === 'purchase'
                    ? Package
                    : rec.kind === 'expense'
                    ? Receipt
                    : Wallet;
                return (
                  <li key={`${rec.kind}-${rec.id}`}>
                    <button
                      type="button"
                      onClick={() => onEditRecord(rec)}
                      className="w-full min-h-[60px] px-5 py-3 flex items-center justify-between gap-3 text-start hover:bg-[#F8F9F8] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-[10px] bg-[#F4F5F3] border border-[#ECEFED] text-[#3F4D49] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#111A18] truncate">
                            {renderRowTitle(rec)}
                          </p>
                          <p className="text-xs text-[#606F6A] mt-0.5">
                            {formatDateShort(rec.date, settings.locale)}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            {rec.kind === 'sale'
                              ? rec.hasBreakdown
                                ? t.sheet.allocated
                                : t.sheet.unallocated
                              : rec.kind === 'expense'
                              ? rec.isCash
                                ? t.home.cashWord
                                : t.home.nonCashWord
                              : rec.kind === 'purchase'
                              ? (() => {
                                  const settlement = computePurchaseSettlement(
                                    rec,
                                    state.supplierPayments ?? [],
                                    settings.currency
                                  );
                                  return settlement.remainingDue > 0
                                    ? `${t.sheet.remainingDue}: ${formatMoney(
                                        settlement.remainingDue,
                                        settings.currency,
                                        settings.locale
                                      )}`
                                    : t.payment[rec.paymentMethod];
                                })()
                              : rec.kind === 'return'
                              ? t.payment[rec.refundMethod]
                              : t.ledger.typeLabels.cash}
                          </p>
                        </div>
                      </div>
                      <span className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 ${amt.tone}`}>
                        {amt.text}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
