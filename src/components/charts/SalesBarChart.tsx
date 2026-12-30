import React, { useState } from 'react';
import type { CurrencyCode, Locale } from '../../types/store';
import { formatDateShort, formatMoney } from '../../i18n/translations';

export interface DailyPoint {
  date: string;
  grossSales: number;
  returns: number;
  netSales: number;
  expenses: number;
}

interface SalesBarChartProps {
  data: DailyPoint[];
  currency: CurrencyCode;
  locale: Locale;
  showExpenses?: boolean;
  height?: number;
}

const CHART_COPY: Record<
  Locale,
  { empty: string; noActivity: string; hint: string; netSales: string; returns: string; expenses: string }
> = {
  en: {
    empty: 'No data for this period.',
    noActivity: 'No entries recorded in this period yet.',
    hint: 'Select or hover a bar for details',
    netSales: 'Net sales',
    returns: 'Returns',
    expenses: 'Expenses',
  },
  fr: {
    empty: 'Aucune donnée sur cette période.',
    noActivity: 'Aucune écriture enregistrée sur cette période.',
    hint: 'Touchez ou survolez une barre pour détailler',
    netSales: 'Ventes nettes',
    returns: 'Retours',
    expenses: 'Dépenses',
  },
  it: {
    empty: 'Nessun dato per questo periodo.',
    noActivity: 'Nessuna registrazione in questo periodo.',
    hint: 'Seleziona o passa su una barra per i dettagli',
    netSales: 'Vendite nette',
    returns: 'Resi',
    expenses: 'Spese',
  },
  ar: {
    empty: 'لا توجد بيانات لهذه الفترة.',
    noActivity: 'لا توجد عمليات مسجّلة في هذه الفترة بعد.',
    hint: 'اختر عموداً أو مرّر فوقه لعرض التفاصيل',
    netSales: 'صافي المبيعات',
    returns: 'المرتجعات',
    expenses: 'المصاريف',
  },
};

export const SalesBarChart: React.FC<SalesBarChartProps> = ({
  data,
  currency,
  locale,
  showExpenses = false,
  height = 220,
}) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(
    data.length > 0 ? data.length - 1 : null
  );
  const copy = CHART_COPY[locale] ?? CHART_COPY.en;

  if (data.length === 0) {
    return (
      <div className="h-[180px] flex items-center justify-center text-sm text-[#606F6A]">
        {copy.empty}
      </div>
    );
  }

  const hasAnyValue = data.some((d) => d.netSales > 0 || d.returns > 0 || (showExpenses && d.expenses > 0));

  if (!hasAnyValue) {
    return (
      <div
        className="w-full flex flex-col items-center justify-center border border-dashed border-[#DCE1DC] rounded-xl bg-[#F8F9F8] px-4 text-center"
        style={{ height: Math.max(168, height - 20) }}
      >
        <div className="flex items-end gap-1.5 mb-3 opacity-45" aria-hidden="true">
          {[14, 24, 18, 30, 20, 26, 16].map((h, i) => (
            <div key={i} className="w-3 rounded-t-[3px] bg-[#C6CEC7]" style={{ height: h }} />
          ))}
        </div>
        <p className="text-xs font-medium text-[#606F6A]">{copy.noActivity}</p>
      </div>
    );
  }

  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.netSales, showExpenses ? d.expenses : 0))
  );

  const effectiveActiveIndex =
    activeIndex !== null && activeIndex < data.length ? activeIndex : data.length - 1;
  const selected = data[effectiveActiveIndex];

  const labelStep = data.length <= 7 ? 1 : data.length <= 14 ? 2 : Math.ceil(data.length / 7);

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-5 pb-3 border-b border-[#ECEFED]">
        <div className="text-xs text-[#606F6A]">
          <span className="font-semibold text-[#111A18]">
            {formatDateShort(selected.date, locale)}
          </span>
          <span className="mx-1.5 text-[#C6CEC7]" aria-hidden="true">·</span>
          <span>{copy.hint}</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-[#111A18] font-semibold">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#16423C]" aria-hidden="true" />
            {copy.netSales}: {formatMoney(selected.netSales, currency, locale)}
          </span>
          {selected.returns > 0 && (
            <span className="text-[#9A6012] font-medium">
              {copy.returns}: {formatMoney(selected.returns, currency, locale)}
            </span>
          )}
          {showExpenses && (
            <span className="inline-flex items-center gap-1.5 text-[#3F4D49] font-medium">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-[#B0803B]" aria-hidden="true" />
              {copy.expenses}: {formatMoney(selected.expenses, currency, locale)}
            </span>
          )}
        </div>
      </div>

      <div className="w-full" style={{ height }}>
        <div className="w-full h-full flex items-end gap-1 sm:gap-1.5 pb-6 relative">
          <div className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between pointer-events-none">
            <div className="border-t border-dashed border-[#E1E5E0] relative">
              <span className="hidden sm:inline absolute -top-2.5 end-0 bg-white ps-1.5 text-[10px] font-mono tabular-nums text-[#606F6A]">
                {formatMoney(maxVal, currency, locale, true)}
              </span>
            </div>
            <div className="border-t border-dashed border-[#ECEFED] relative">
              <span className="hidden sm:inline absolute -top-2.5 end-0 bg-white ps-1.5 text-[10px] font-mono tabular-nums text-[#606F6A]">
                {formatMoney(maxVal / 2, currency, locale, true)}
              </span>
            </div>
            <div className="border-t border-[#C6CEC7]" />
          </div>

          {data.map((d, idx) => {
            const netPct = Math.max(d.netSales > 0 ? 3 : 0, (d.netSales / maxVal) * 100);
            const expPct = Math.max(d.expenses > 0 ? 3 : 0, (d.expenses / maxVal) * 100);
            const isActive = effectiveActiveIndex === idx;
            const showLabel = idx % labelStep === 0 || idx === data.length - 1;

            return (
              <button
                key={d.date}
                type="button"
                aria-pressed={isActive}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                className={`relative flex-1 h-full flex flex-col justify-end items-center group cursor-pointer rounded-t-md transition-colors duration-150 focus-visible:outline-offset-0 ${
                  isActive ? 'bg-[#16423C]/[0.045]' : 'hover:bg-[#ECEFED]/45'
                }`}
                aria-label={`${formatDateShort(d.date, locale)}: ${formatMoney(d.netSales, currency, locale)}`}
              >
                <div className="w-full h-full flex items-end justify-center gap-0.5 px-[2px]">
                  <div
                    className={`rounded-t-[4px] transition-[height,background-color] duration-150 ${
                      showExpenses ? 'w-1/2 max-w-[16px]' : 'w-full max-w-[26px]'
                    } ${
                      isActive
                        ? 'bg-[#16423C]'
                        : d.netSales > 0
                        ? 'bg-[#16423C]/35 group-hover:bg-[#16423C]/75'
                        : 'bg-[#E1E5E0]'
                    }`}
                    style={{ height: `${netPct}%` }}
                  />
                  {showExpenses && (
                    <div
                      className={`w-1/2 max-w-[16px] rounded-t-[4px] transition-[height,background-color] duration-150 ${
                        isActive ? 'bg-[#B0803B]' : 'bg-[#B0803B]/40 group-hover:bg-[#B0803B]/80'
                      }`}
                      style={{ height: `${expPct}%` }}
                    />
                  )}
                </div>

                {showLabel && (
                  <span
                    className={`absolute -bottom-5 text-[10px] font-mono tabular-nums whitespace-nowrap ${
                      isActive ? 'text-[#111A18] font-semibold' : 'text-[#606F6A]'
                    }`}
                  >
                    {locale === 'en'
                      ? `${d.date.slice(5, 7)}/${d.date.slice(8, 10)}`
                      : `${d.date.slice(8, 10)}/${d.date.slice(5, 7)}`}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
