import React, { useEffect, useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import type { ProfitEstimationConfig, ReportPeriod, StoreState } from '../../types/store';
import {
  CURRENCY_DECIMALS,
  computeDailySeries,
  computeKnownStockValue,
  computePercentDelta,
  computePeriodSummary,
  findPeriodSnapshot,
  fromMinorUnits,
  getLocalDateISO,
  getPreviousPeriodRange,
  inRange,
  periodSnapshotId,
  roundForCurrency,
  toMinorUnits,
} from '../../utils/calculations';
import {
  formatDate,
  formatMoney,
  getDictionary,
  shiftDaysISO,
} from '../../i18n/translations';
import { MetricBlock, ProvenanceText } from '../ui/Primitives';
import { SalesBarChart } from '../charts/SalesBarChart';
import { LIVRET_CHART_SERIES } from '../../styles/brandTokens';

interface ReportsViewProps {
  state: StoreState;
  truncatedCollections?: string[];
  onLoadOlder?: () => void;
  isLoadingOlder?: boolean;
  onSavePeriodSnapshot?: (snapshot: {
    id: string;
    start: string;
    end: string;
    openingStockValue: number;
    closingStockValue: number;
  }) => void;
  onDeletePeriodSnapshot?: (snapshotId: string) => void;
  onUpdateEstimation: (cfg: ProfitEstimationConfig) => void;
  onExportCsv: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  state,
  truncatedCollections = [],
  onLoadOlder,
  isLoadingOlder = false,
  onSavePeriodSnapshot,
  onDeletePeriodSnapshot,
  onUpdateEstimation,
  onExportCsv,
}) => {
  const { settings } = state;
  const t = getDictionary(settings.locale);
  const today = getLocalDateISO(settings.timezone);

  const [period, setPeriod] = useState<ReportPeriod>('month');
  const [customStart, setCustomStart] = useState(shiftDaysISO(today, -13));
  const [customEnd, setCustomEnd] = useState(today);

  const range = useMemo(() => {
    if (period === 'today') return { start: today, end: today };
    if (period === 'week') return { start: shiftDaysISO(today, -6), end: today };
    if (period === 'month') return { start: shiftDaysISO(today, -29), end: today };
    return customStart <= customEnd
      ? { start: customStart, end: customEnd }
      : { start: customEnd, end: customStart };
  }, [period, today, customStart, customEnd]);

  const prevRange = useMemo(() => getPreviousPeriodRange(range.start, range.end), [range]);

  const currentSnapshot = useMemo(
    () => findPeriodSnapshot(state.periodSnapshots, range.start, range.end),
    [state.periodSnapshots, range.start, range.end]
  );
  const previousSnapshot = useMemo(
    () => findPeriodSnapshot(state.periodSnapshots, prevRange.start, prevRange.end),
    [state.periodSnapshots, prevRange.start, prevRange.end]
  );

  const [showEstForm, setShowEstForm] = useState(false);
  const [openVal, setOpenVal] = useState('');
  const [closeVal, setCloseVal] = useState('');
  const [estError, setEstError] = useState<string | null>(null);

  useEffect(() => {
    setOpenVal(currentSnapshot ? String(currentSnapshot.openingStockValue) : '');
    setCloseVal(currentSnapshot ? String(currentSnapshot.closingStockValue) : '');
  }, [currentSnapshot]);

  const activeEstimation: ProfitEstimationConfig | undefined = currentSnapshot
    ? {
        enabled: true,
        openingStockValue: currentSnapshot.openingStockValue,
        closingStockValue: currentSnapshot.closingStockValue,
      }
    : undefined;

  const prevEstimation: ProfitEstimationConfig | undefined = previousSnapshot
    ? {
        enabled: true,
        openingStockValue: previousSnapshot.openingStockValue,
        closingStockValue: previousSnapshot.closingStockValue,
      }
    : undefined;

  const hasLegacyGlobalEstimate =
    !currentSnapshot &&
    settings.profitEstimation.enabled &&
    settings.profitEstimation.openingStockValue !== null &&
    settings.profitEstimation.closingStockValue !== null;

  const current = useMemo(
    () => computePeriodSummary(state, range.start, range.end, activeEstimation, settings.currency),
    [state, range, activeEstimation, settings.currency]
  );

  const previous = useMemo(
    () => computePeriodSummary(state, prevRange.start, prevRange.end, prevEstimation, settings.currency),
    [state, prevRange, prevEstimation, settings.currency]
  );

  const dailySeries = useMemo(
    () => computeDailySeries(state, range.start, range.end, settings.currency),
    [state, range, settings.currency]
  );

  const expensesByCategory = useMemo(() => {
    const dec = CURRENCY_DECIMALS[settings.currency] ?? 2;
    const map = new Map<string, number>();
    for (const e of state.expenses) {
      if (!inRange(e.date, range.start, range.end)) continue;
      map.set(e.category, (map.get(e.category) ?? 0) + toMinorUnits(e.amount, dec));
    }
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([category, minor]) => ({ category, amount: fromMinorUnits(minor, dec) }));
  }, [state.expenses, range, settings.currency]);

  const knownStock = useMemo(
    () => computeKnownStockValue(state.stockItems, settings.currency),
    [state.stockItems, settings.currency]
  );

  const deltaLabel = (curr: number, prev: number) => {
    const pct = computePercentDelta(curr, prev);
    if (pct === null) return t.reports.noPrevBase;
    const sign = pct > 0 ? '+' : '';
    return `${sign}${pct.toFixed(1)}% ${t.reports.vsPrev}`;
  };

  const totalPaymentCheck = Math.max(1, current.grossSales);

  const paymentRows = [
    { label: t.payment.cash, value: current.paymentBreakdown.cash, color: LIVRET_CHART_SERIES.cash },
    { label: t.payment.card, value: current.paymentBreakdown.card, color: LIVRET_CHART_SERIES.card },
    { label: t.payment.transfer, value: current.paymentBreakdown.transfer, color: LIVRET_CHART_SERIES.transfer },
    { label: t.payment.credit, value: current.paymentBreakdown.credit, color: LIVRET_CHART_SERIES.credit },
    { label: t.reports.unallocated, value: current.unallocatedSales, color: LIVRET_CHART_SERIES.unallocated },
  ].filter((r) => r.value > 0);

  const applyEstimation = (e: React.FormEvent) => {
    e.preventDefault();
    const o = Number(openVal.replace(/\s/g, '').replace(',', '.'));
    const c = Number(closeVal.replace(/\s/g, '').replace(',', '.'));
    if (
      !Number.isFinite(o) ||
      o < 0 ||
      o > 100000000 ||
      !Number.isFinite(c) ||
      c < 0 ||
      c > 100000000
    ) {
      setEstError(t.sheet.errors.invalidAmount);
      return;
    }
    setEstError(null);
    const openingStockValue = roundForCurrency(o, settings.currency);
    const closingStockValue = roundForCurrency(c, settings.currency);
    if (onSavePeriodSnapshot) {
      onSavePeriodSnapshot({
        id: periodSnapshotId(range.start, range.end),
        start: range.start,
        end: range.end,
        openingStockValue,
        closingStockValue,
      });
    } else {
      onUpdateEstimation({
        enabled: true,
        openingStockValue,
        closingStockValue,
      });
    }
    setShowEstForm(false);
  };

  const disableEstimation = () => {
    if (currentSnapshot && onDeletePeriodSnapshot) {
      onDeletePeriodSnapshot(currentSnapshot.id);
    } else {
      onUpdateEstimation({
        enabled: false,
        openingStockValue: null,
        closingStockValue: null,
      });
    }
    setOpenVal('');
    setCloseVal('');
    setShowEstForm(false);
  };

  const printLabel =
    settings.locale === 'fr'
      ? 'Imprimer / PDF'
      : settings.locale === 'it'
        ? 'Stampa / PDF'
        : settings.locale === 'ar'
          ? 'طباعة / PDF'
          : 'Print / Save PDF';

  const generatedLabel =
    settings.locale === 'fr'
      ? 'Généré le'
      : settings.locale === 'it'
        ? 'Generato il'
        : settings.locale === 'ar'
          ? 'تاريخ الإصدار'
          : 'Generated';

  return (
    <div className="space-y-6">
      {/* Print-only A4 Report Masthead */}
      <div className="hidden print:block border-b-2 border-[#111A18] pb-3 mb-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <p className="font-display text-2xl font-medium text-[#111A18]">{settings.storeName}</p>
            <p className="text-xs text-[#43514D] mt-0.5">
              Livret · {t.reports.title} ({formatDate(range.start, settings.dateFormat)} –{' '}
              {formatDate(range.end, settings.dateFormat)})
            </p>
          </div>
          <div className="text-end text-[11px] text-[#667570] font-mono tabular-nums">
            <p>{generatedLabel} {formatDate(today, settings.dateFormat)}</p>
            <p>{settings.currency}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="font-display text-[26px] sm:text-[30px] font-medium tracking-[-0.03em] text-[#111A18]">
            {t.reports.title}
          </h1>
          <p className="mt-1 text-sm text-[#606F6A]">
            {formatDate(range.start, settings.dateFormat)} – {formatDate(range.end, settings.dateFormat)}
            <span className="mx-1.5 text-[#C6CEC7]" aria-hidden="true">·</span>
            {t.reports.comparedTo} {formatDate(prevRange.start, settings.dateFormat)} –{' '}
            {formatDate(prevRange.end, settings.dateFormat)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] px-4 py-2 livret-btn-primary text-xs font-medium rounded-[10px] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{printLabel}</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="min-h-[42px] px-4 py-2 bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] text-[#111A18] text-xs font-medium rounded-[10px] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer active:scale-[0.985]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.actions.exportCsv}</span>
          </button>
        </div>
      </div>

      {truncatedCollections.some((c) =>
        ['dailySummaries', 'returns', 'purchases', 'supplierPayments', 'expenses', 'cashMovements'].includes(c)
      ) && (
        <div className="bg-[#FDF8EE] border border-[#EAD5AE] rounded-xl px-4 py-3 text-xs text-[#784A0D] leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>
            {settings.locale === 'fr'
              ? 'D’autres écritures anciennes ne sont pas encore chargées. Les totaux affichés portent uniquement sur les pages chargées.'
              : settings.locale === 'it'
                ? 'Alcune registrazioni precedenti non sono ancora caricate. I totali riflettono solo le pagine caricate.'
                : settings.locale === 'ar'
                  ? 'هناك عمليات أقدم لم تُحمَّل بعد. تعكس المجاميع والرسوم البيانية الصفحات المحمّلة فقط.'
                  : 'Older records are not loaded yet. Totals and charts shown reflect loaded pages only.'}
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

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 print:hidden">
        <div className="flex items-center gap-1 p-1 bg-[#ECEFED] rounded-xl w-fit overflow-x-auto no-scrollbar border border-[#E1E5E0]/70">
          {(['today', 'week', 'month', 'custom'] as ReportPeriod[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setPeriod(id)}
              className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-[background-color,color,box-shadow] whitespace-nowrap shrink-0 cursor-pointer ${
                period === id
                  ? 'bg-white text-[#111A18] shadow-[0_1px_2px_rgba(17,26,24,0.08)]'
                  : 'text-[#3F4D49] hover:text-[#111A18]'
              }`}
            >
              {t.reports.periods[id]}
            </button>
          ))}
        </div>

        {period === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              aria-label={
                settings.locale === 'fr'
                  ? 'Date de début'
                  : settings.locale === 'it'
                    ? 'Data di inizio'
                    : settings.locale === 'ar'
                      ? 'تاريخ البداية'
                      : 'Start date'
              }
              className="min-h-[42px] px-2.5 bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
            />
            <span className="text-[#606F6A]">–</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              aria-label={
                settings.locale === 'fr'
                  ? 'Date de fin'
                  : settings.locale === 'it'
                    ? 'Data di fine'
                    : settings.locale === 'ar'
                      ? 'تاريخ النهاية'
                      : 'End date'
              }
              className="min-h-[42px] px-2.5 bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricBlock
          label={t.reports.netSales}
          value={formatMoney(current.netSales, settings.currency, settings.locale)}
          provenance={{ type: 'calculated', text: t.provenance.calculated }}
          emphasized
          variant="pine-tint"
          subline={deltaLabel(current.netSales, previous.netSales)}
        />
        <MetricBlock
          label={t.reports.grossSales}
          value={formatMoney(current.grossSales, settings.currency, settings.locale)}
          provenance={{ type: 'recorded', text: t.provenance.recorded }}
          subline={`${t.home.returns}: ${formatMoney(current.returnsTotal, settings.currency, settings.locale)}`}
        />
        <MetricBlock
          label={t.reports.purchasesReceived}
          value={formatMoney(current.purchasesTotal, settings.currency, settings.locale)}
          provenance={{ type: 'recorded', text: t.provenance.recorded }}
          subline={`${t.sheet.paidAmount}: ${formatMoney(current.purchasesPaid, settings.currency, settings.locale)} · ${t.sheet.remainingDue}: ${formatMoney(current.purchasesDue, settings.currency, settings.locale)}`}
        />
        <MetricBlock
          label={t.reports.operatingExpenses}
          value={formatMoney(current.expensesTotal, settings.currency, settings.locale)}
          provenance={{ type: 'recorded', text: t.provenance.recorded }}
          subline={deltaLabel(current.expensesTotal, previous.expensesTotal)}
        />
      </div>

      <section className="livret-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#ECEFED]">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-display text-lg font-medium text-[#111A18]">
                {t.reports.marginTitle}
              </h2>
              <ProvenanceText
                type={current.grossProfit.available ? 'estimated' : 'unavailable'}
                label={current.grossProfit.available ? t.provenance.estimated : t.provenance.unavailable}
              />
            </div>
            <p className="text-xs text-[#667570] mt-1 max-w-2xl leading-relaxed">
              {current.grossProfit.available
                ? t.reports.marginAvailableDesc
                : t.reports.marginUnavailableDesc}
            </p>
            {hasLegacyGlobalEstimate && (
              <p className="text-xs text-[#784A0D] mt-1.5 max-w-2xl leading-relaxed">
                {settings.locale === 'fr'
                  ? 'Une ancienne valorisation globale est enregistrée, mais elle n’est plus réutilisée automatiquement sur d’autres périodes. Enregistrez les valeurs propres à cette période.'
                  : settings.locale === 'it'
                    ? 'È presente una precedente valutazione globale, ma non viene più applicata automaticamente ad altri periodi. Salva i valori specifici per questo periodo.'
                    : settings.locale === 'ar'
                      ? 'يوجد تقييم عام سابق للمخزون، لكنه لم يعد يُعاد استخدامه تلقائياً لفترات أخرى. احفظ قيماً خاصة بهذه الفترة.'
                      : 'A legacy global stock valuation exists, but it is no longer reused across unrelated periods. Save stock values specifically for this date range.'}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0 print:hidden">
            <button
              type="button"
              onClick={() => setShowEstForm((v) => !v)}
              className="min-h-[38px] px-3.5 text-xs font-medium text-[#16423C] bg-[#EBF2F0] hover:bg-[#DCE8E4] rounded-lg whitespace-nowrap cursor-pointer"
            >
              {current.grossProfit.available ? t.reports.adjustBtn : t.reports.configureBtn}
            </button>
            {current.grossProfit.available && (
              <button
                type="button"
                onClick={disableEstimation}
                className="min-h-[38px] px-3 text-xs font-medium text-[#43514D] hover:text-[#111A18] whitespace-nowrap cursor-pointer"
              >
                {t.reports.hideBtn}
              </button>
            )}
          </div>
        </div>

        {showEstForm && (
          <form onSubmit={applyEstimation} className="mt-4 p-4 bg-[#F6F7F6] border border-[#DFE3DF] rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#43514D]">
              <span>
                {t.reports.openingStock} &amp; {t.reports.closingStock} ({settings.currency})
              </span>
              {knownStock.costedCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCloseVal(String(knownStock.value));
                  }}
                  className="font-medium text-[#16423C] hover:underline whitespace-nowrap cursor-pointer"
                >
                  {t.reports.prefillStock} ({formatMoney(knownStock.value, settings.currency, settings.locale)})
                </button>
              )}
            </div>
            <div className="grid sm:grid-cols-3 gap-3 items-end">
              <div>
                <label htmlFor="est-open" className="block text-xs font-medium text-[#43514D] mb-1">
                  {t.reports.openingStock} ({settings.currency})
                </label>
                <input
                  id="est-open"
                  type="text"
                  inputMode="decimal"
                  value={openVal}
                  onChange={(e) => setOpenVal(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums bg-white border border-[#C9D0C9] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="est-close" className="block text-xs font-medium text-[#43514D] mb-1">
                  {t.reports.closingStock} ({settings.currency})
                </label>
                <input
                  id="est-close"
                  type="text"
                  inputMode="decimal"
                  value={closeVal}
                  onChange={(e) => setCloseVal(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums bg-white border border-[#C9D0C9] rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="min-h-[42px] px-4 bg-[#16423C] hover:bg-[#0E2F2B] text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                {t.reports.calcEstimateBtn}
              </button>
            </div>
            {estError && <p role="alert" className="text-xs font-medium text-[#A62626]">{estError}</p>}
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-5">
          <div>
            <p className="text-xs text-[#667570]">{t.reports.cogs}</p>
            <p className="mt-1 font-display text-2xl font-medium tabular-nums text-[#111A18]">
              {current.grossProfit.available && current.grossProfit.cogs !== null
                ? formatMoney(current.grossProfit.cogs, settings.currency, settings.locale)
                : t.provenance.unavailable}
            </p>
            <p className="text-[11px] text-[#667570] mt-0.5">{t.reports.cogsFormula}</p>
          </div>
          <div>
            <p className="text-xs text-[#667570]">{t.reports.grossMargin}</p>
            <p className="mt-1 font-display text-2xl font-medium tabular-nums text-[#111A18]">
              {current.grossProfit.available && current.grossProfit.value !== null
                ? formatMoney(current.grossProfit.value, settings.currency, settings.locale)
                : t.provenance.unavailable}
            </p>
            <p className="text-[11px] text-[#667570] mt-0.5">{t.reports.grossMarginFormula}</p>
          </div>
          <div>
            <p className="text-xs text-[#667570]">{t.reports.operatingResult}</p>
            <p
              className={`mt-1 font-display text-2xl font-medium tabular-nums ${
                !current.estimatedOperatingResult.available || current.estimatedOperatingResult.value === null
                  ? 'text-[#667570]'
                  : current.estimatedOperatingResult.value >= 0
                  ? 'text-[#146C43]'
                  : 'text-[#A62626]'
              }`}
            >
              {current.estimatedOperatingResult.available && current.estimatedOperatingResult.value !== null
                ? formatMoney(current.estimatedOperatingResult.value, settings.currency, settings.locale)
                : t.provenance.unavailable}
            </p>
            <p className="text-[11px] text-[#667570] mt-0.5">{t.reports.operatingResultFormula}</p>
          </div>
        </div>
      </section>

      <section className="livret-card p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="font-display text-lg font-medium text-[#111A18] tracking-[-0.015em]">{t.reports.chartTitle}</h2>
          <p className="text-xs text-[#606F6A] mt-0.5">{t.reports.chartSubtitle}</p>
        </div>
        <SalesBarChart
          data={dailySeries}
          currency={settings.currency}
          locale={settings.locale}
          showExpenses
          height={230}
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="livret-card p-5 sm:p-6">
          <h2 className="font-display text-lg font-medium text-[#111A18] tracking-[-0.015em] mb-1">
            {t.reports.paymentSplitTitle}
          </h2>
          <p className="text-xs text-[#606F6A] mb-4">{t.reports.paymentSplitSub}</p>

          {paymentRows.length === 0 ? (
            <p className="text-sm text-[#606F6A]">{t.reports.noSalesInPeriod}</p>
          ) : (
            <>
              <div className="h-3 w-full rounded-full overflow-hidden flex bg-[#ECEFED] mb-5">
                {paymentRows.map((row) => (
                  <div
                    key={row.label}
                    style={{
                      width: `${Math.max(1, (row.value / totalPaymentCheck) * 100)}%`,
                      backgroundColor: row.color,
                    }}
                    title={`${row.label}: ${formatMoney(row.value, settings.currency, settings.locale)}`}
                  />
                ))}
              </div>
              <dl className="divide-y divide-[#ECEFED] text-sm">
                {paymentRows.map((row) => (
                  <div key={row.label} className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-[#3F4D49]">
                      <span
                        className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                        style={{ backgroundColor: row.color }}
                        aria-hidden="true"
                      />
                      {row.label}
                    </dt>
                    <dd className="font-mono tabular-nums font-medium text-[#111A18]">
                      {formatMoney(row.value, settings.currency, settings.locale)}{' '}
                      <span className="text-xs text-[#606F6A] ms-1">
                        ({Math.round((row.value / totalPaymentCheck) * 100)}%)
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </section>

        <section className="livret-card p-5 sm:p-6">
          <h2 className="font-display text-lg font-medium text-[#111A18] tracking-[-0.015em] mb-1">
            {t.reports.expensesByCatTitle}
          </h2>
          <p className="text-xs text-[#606F6A] mb-4">
            {t.home.cashWord}: {formatMoney(current.expensesCash, settings.currency, settings.locale)}
            <span className="mx-1.5 text-[#C6CEC7]" aria-hidden="true">·</span>
            {t.home.nonCashWord}: {formatMoney(current.expensesNonCash, settings.currency, settings.locale)}
          </p>

          {expensesByCategory.length === 0 ? (
            <p className="text-sm text-[#606F6A]">{t.reports.noExpensesInPeriod}</p>
          ) : (
            <div className="space-y-3.5">
              {expensesByCategory.map((row) => {
                const pct = current.expensesTotal > 0 ? (row.amount / current.expensesTotal) * 100 : 0;
                return (
                  <div key={row.category}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-[#3F4D49]">{row.category}</span>
                      <span className="font-mono tabular-nums font-medium text-[#111A18]">
                        {formatMoney(row.amount, settings.currency, settings.locale)}
                      </span>
                    </div>
                    <div className="h-2 bg-[#ECEFED] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#16423C] rounded-full"
                        style={{ width: `${Math.max(2, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <section className="livret-card p-5 sm:p-6">
        <h2 className="font-display text-base font-medium text-[#111A18] tracking-[-0.015em] mb-3.5">
          {t.reports.definitionsTitle}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 text-xs text-[#3F4D49] leading-[1.6]">
          {t.reports.defs.map((d) => (
            <div key={d.title}>
              <p className="font-semibold text-[#111A18]">{d.title}</p>
              <p className="mt-1">{d.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
