import type {
  CashMovement,
  CreditEntry,
  CurrencyCode,
  ExpenseRecord,
  PaymentBreakdown,
  PeriodEstimationSnapshot,
  ProfitEstimationConfig,
  PurchaseRecord,
  QuickEntryType,
  ReturnRecord,
  SaleSummary,
  StockItem,
  StoreState,
  SupplierPayment,
} from '../types/store';
import { daysBetween, shiftDaysISO } from '../i18n/translations';

/**
 * Currency decimal precision (minor unit exponent).
 * XOF has 0 decimals; EUR/USD/MAD/GBP/CAD/CHF use 2 decimals (cents/centimes).
 */
export const CURRENCY_DECIMALS: Record<CurrencyCode, number> = {
  EUR: 2,
  USD: 2,
  MAD: 2,
  GBP: 2,
  XOF: 0,
  CAD: 2,
  CHF: 2,
};

export function toMinorUnits(amount: number, decimals = 2): number {
  if (!Number.isFinite(amount)) return 0;
  const factor = Math.pow(10, decimals);
  const sign = amount < 0 ? -1 : 1;
  const rounded = sign * Math.round((Math.abs(amount) + 1e-12) * factor);
  return rounded === 0 ? 0 : rounded;
}

export function fromMinorUnits(minor: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return minor / factor;
}

export function sumMoney(values: number[], decimals = 2): number {
  const totalMinor = values.reduce((acc, v) => acc + toMinorUnits(v, decimals), 0);
  return fromMinorUnits(totalMinor, decimals);
}

export function diffMoney(a: number, b: number, decimals = 2): number {
  return fromMinorUnits(toMinorUnits(a, decimals) - toMinorUnits(b, decimals), decimals);
}

export function round2(n: number): number {
  return fromMinorUnits(toMinorUnits(n, 2), 2);
}

export function roundForCurrency(n: number, currency: CurrencyCode = 'EUR'): number {
  const dec = CURRENCY_DECIMALS[currency] ?? 2;
  return fromMinorUnits(toMinorUnits(n, dec), dec);
}

/**
 * Returns YYYY-MM-DD in the given IANA timezone (shop's intended local date).
 * Ensures date filters behave consistently around midnight across timezones.
 */
export function getLocalDateISO(timezone?: string, refDate: Date = new Date()): string {
  try {
    const tz = timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(refDate);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback to device local date
  }
  const y = refDate.getFullYear();
  const m = String(refDate.getMonth() + 1).padStart(2, '0');
  const d = String(refDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface PeriodSummary {
  start: string;
  end: string;
  grossSales: number;
  salesCount: number;
  returnsTotal: number;
  returnsCount: number;
  netSales: number;
  purchasesTotal: number;
  purchasesPaid: number;
  purchasesDue: number;
  expensesTotal: number;
  expensesCash: number;
  expensesNonCash: number;
  paymentBreakdown: PaymentBreakdown;
  unallocatedSales: number;
  grossProfit: {
    available: boolean;
    value: number | null;
    cogs: number | null;
  };
  estimatedOperatingResult: {
    available: boolean;
    value: number | null;
  };
}

export function inRange(date: string, start: string, end: string): boolean {
  return date >= start && date <= end;
}

export function periodSnapshotId(start: string, end: string): string {
  return `${start}_${end}`;
}

export function findPeriodSnapshot(
  snapshots: PeriodEstimationSnapshot[] | undefined,
  start: string,
  end: string
): PeriodEstimationSnapshot | null {
  if (!snapshots || snapshots.length === 0) return null;
  const targetId = periodSnapshotId(start, end);
  return snapshots.find((s) => s.id === targetId || (s.start === start && s.end === end)) ?? null;
}

export function computePurchaseSettlement(
  purchase: PurchaseRecord,
  supplierPayments: SupplierPayment[] = [],
  currency: CurrencyCode = 'EUR'
): {
  initialPaid: number;
  subsequentPaid: number;
  totalPaid: number;
  remainingDue: number;
  payments: SupplierPayment[];
} {
  const dec = CURRENCY_DECIMALS[currency] ?? 2;
  const payments = supplierPayments
    .filter((sp) => sp.purchaseId === purchase.id)
    .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.createdAt < b.createdAt ? -1 : 1));
  const initialPaidMinor = toMinorUnits(purchase.paidAmount, dec);
  const subsequentPaidMinor = payments.reduce((acc, p) => acc + toMinorUnits(p.amount, dec), 0);
  const totalPaidMinor = initialPaidMinor + subsequentPaidMinor;
  const totalMinor = toMinorUnits(purchase.totalAmount, dec);
  return {
    initialPaid: fromMinorUnits(initialPaidMinor, dec),
    subsequentPaid: fromMinorUnits(subsequentPaidMinor, dec),
    totalPaid: fromMinorUnits(totalPaidMinor, dec),
    remainingDue: fromMinorUnits(Math.max(0, totalMinor - totalPaidMinor), dec),
    payments,
  };
}

export interface DuplicateCandidate {
  type: QuickEntryType;
  date: string;
  amount: number;
  note?: string;
  supplier?: string;
  category?: string;
  movementType?: CashMovement['movementType'];
}

export function findPotentialDuplicateEntry(
  state: Pick<StoreState, 'sales' | 'returns' | 'purchases' | 'expenses' | 'cashMovements'>,
  candidate: DuplicateCandidate,
  currency: CurrencyCode = 'EUR',
  excludeId?: string
): { id: string; date: string; amount: number; label: string } | null {
  const dec = CURRENCY_DECIMALS[currency] ?? 2;
  const targetMinor = toMinorUnits(candidate.amount, dec);
  if (targetMinor <= 0) return null;

  const norm = (s?: string) => (s ?? '').trim().toLowerCase();

  if (candidate.type === 'sale') {
    const match = state.sales.find(
      (s) =>
        s.id !== excludeId &&
        s.date === candidate.date &&
        toMinorUnits(s.totalAmount, dec) === targetMinor &&
        (!candidate.note || !s.note || norm(s.note) === norm(candidate.note))
    );
    return match ? { id: match.id, date: match.date, amount: match.totalAmount, label: match.note || 'sale' } : null;
  }
  if (candidate.type === 'return') {
    const match = state.returns.find(
      (r) =>
        r.id !== excludeId &&
        r.date === candidate.date &&
        toMinorUnits(r.amount, dec) === targetMinor
    );
    return match ? { id: match.id, date: match.date, amount: match.amount, label: match.reason || 'return' } : null;
  }
  if (candidate.type === 'purchase') {
    const match = state.purchases.find(
      (p) =>
        p.id !== excludeId &&
        p.date === candidate.date &&
        toMinorUnits(p.totalAmount, dec) === targetMinor &&
        (!candidate.supplier || !p.supplier || norm(p.supplier) === norm(candidate.supplier))
    );
    return match ? { id: match.id, date: match.date, amount: match.totalAmount, label: match.supplier || 'purchase' } : null;
  }
  if (candidate.type === 'expense') {
    const match = state.expenses.find(
      (e) =>
        e.id !== excludeId &&
        e.date === candidate.date &&
        toMinorUnits(e.amount, dec) === targetMinor &&
        (!candidate.category || norm(e.category) === norm(candidate.category))
    );
    return match ? { id: match.id, date: match.date, amount: match.amount, label: match.category } : null;
  }
  if (candidate.type === 'cash') {
    const match = state.cashMovements.find(
      (c) =>
        c.id !== excludeId &&
        c.date === candidate.date &&
        c.movementType === candidate.movementType &&
        toMinorUnits(c.amount, dec) === targetMinor
    );
    return match ? { id: match.id, date: match.date, amount: match.amount, label: match.movementType } : null;
  }
  return null;
}

export function computePeriodSummary(
  state: Pick<StoreState, 'sales' | 'returns' | 'purchases' | 'expenses'> & {
    supplierPayments?: SupplierPayment[];
  },
  start: string,
  end: string,
  estimation?: ProfitEstimationConfig,
  currency: CurrencyCode = 'EUR'
): PeriodSummary {
  const dec = CURRENCY_DECIMALS[currency] ?? 2;
  const salesIn = state.sales.filter((s) => inRange(s.date, start, end));
  const returnsIn = state.returns.filter((r) => inRange(r.date, start, end));
  const purchasesIn = state.purchases.filter((p) => inRange(p.date, start, end));
  const expensesIn = state.expenses.filter((e) => inRange(e.date, start, end));
  const allSupplierPayments = state.supplierPayments ?? [];

  const grossSales = sumMoney(salesIn.map((s) => s.totalAmount), dec);
  const returnsTotal = sumMoney(returnsIn.map((r) => r.amount), dec);
  const netSales = diffMoney(grossSales, returnsTotal, dec);

  const purchasesTotal = sumMoney(purchasesIn.map((p) => p.totalAmount), dec);
  // purchasesPaid reflects total settled on purchases created in this period (initial + dated settlements),
  // while cash reconciliation strictly uses each payment's own actual payment date.
  const settlementsForPeriodPurchases = purchasesIn.map((p) =>
    computePurchaseSettlement(p, allSupplierPayments, currency)
  );
  const purchasesPaid = sumMoney(
    settlementsForPeriodPurchases.map((s) => s.totalPaid),
    dec
  );
  const purchasesDue = sumMoney(
    settlementsForPeriodPurchases.map((s) => s.remainingDue),
    dec
  );

  const expensesTotal = sumMoney(expensesIn.map((e) => e.amount), dec);
  const expensesCash = sumMoney(
    expensesIn.filter((e) => e.isCash).map((e) => e.amount),
    dec
  );
  const expensesNonCash = sumMoney(
    expensesIn.filter((e) => !e.isCash).map((e) => e.amount),
    dec
  );

  let cashMinor = 0;
  let cardMinor = 0;
  let transferMinor = 0;
  let creditMinor = 0;
  let unallocatedMinor = 0;

  for (const s of salesIn) {
    const totalMinor = toMinorUnits(s.totalAmount, dec);
    if (s.hasBreakdown) {
      const c = toMinorUnits(s.breakdown.cash, dec);
      const ca = toMinorUnits(s.breakdown.card, dec);
      const tr = toMinorUnits(s.breakdown.transfer, dec);
      const cr = toMinorUnits(s.breakdown.credit, dec);
      cashMinor += c;
      cardMinor += ca;
      transferMinor += tr;
      creditMinor += cr;
      const allocated = c + ca + tr + cr;
      if (totalMinor > allocated) {
        unallocatedMinor += totalMinor - allocated;
      }
    } else {
      unallocatedMinor += totalMinor;
    }
  }

  // Gross profit is ONLY computed if BOTH opening and closing stock values are explicitly provided & enabled
  let grossProfit: PeriodSummary['grossProfit'] = {
    available: false,
    value: null,
    cogs: null,
  };
  let estimatedOperatingResult: PeriodSummary['estimatedOperatingResult'] = {
    available: false,
    value: null,
  };

  if (
    estimation?.enabled &&
    estimation.openingStockValue !== null &&
    estimation.closingStockValue !== null
  ) {
    const cogsMinor =
      toMinorUnits(estimation.openingStockValue, dec) +
      toMinorUnits(purchasesTotal, dec) -
      toMinorUnits(estimation.closingStockValue, dec);
    const cogs = fromMinorUnits(cogsMinor, dec);
    const gp = diffMoney(netSales, cogs, dec);
    grossProfit = { available: true, value: gp, cogs };
    estimatedOperatingResult = {
      available: true,
      value: diffMoney(gp, expensesTotal, dec),
    };
  }

  return {
    start,
    end,
    grossSales,
    salesCount: salesIn.length,
    returnsTotal,
    returnsCount: returnsIn.length,
    netSales,
    purchasesTotal,
    purchasesPaid,
    purchasesDue,
    expensesTotal,
    expensesCash,
    expensesNonCash,
    paymentBreakdown: {
      cash: fromMinorUnits(cashMinor, dec),
      card: fromMinorUnits(cardMinor, dec),
      transfer: fromMinorUnits(transferMinor, dec),
      credit: fromMinorUnits(creditMinor, dec),
    },
    unallocatedSales: fromMinorUnits(unallocatedMinor, dec),
    grossProfit,
    estimatedOperatingResult,
  };
}

export function getPreviousPeriodRange(start: string, end: string): { start: string; end: string } {
  const len = daysBetween(start, end);
  return {
    start: shiftDaysISO(start, -len),
    end: shiftDaysISO(start, -1),
  };
}

export function computeExpectedCash(
  sales: SaleSummary[],
  returns: ReturnRecord[],
  purchases: PurchaseRecord[],
  expenses: ExpenseRecord[],
  cashMovements: CashMovement[],
  upToDate?: string,
  currency: CurrencyCode = 'EUR',
  supplierPayments: SupplierPayment[] = [],
  creditEntries: CreditEntry[] = []
): {
  expected: number;
  openingAndDeposits: number;
  cashSales: number;
  cashReturns: number;
  cashPurchases: number;
  cashExpenses: number;
  withdrawalsAndDraws: number;
  cashCreditRepayments: number;
  unbrokenSalesWithoutBreakdown: number;
  latestCount: CashMovement | null;
} {
  const dec = CURRENCY_DECIMALS[currency] ?? 2;
  const within = (d: string) => (upToDate ? d <= upToDate : true);

  let openingMinor = 0;
  let withdrawalMinor = 0;
  let latestCount: CashMovement | null = null;

  for (const m of cashMovements) {
    if (!within(m.date)) continue;
    if (m.movementType === 'opening' || m.movementType === 'deposit') {
      openingMinor += toMinorUnits(m.amount, dec);
    } else if (m.movementType === 'withdrawal' || m.movementType === 'owner_draw') {
      withdrawalMinor += toMinorUnits(m.amount, dec);
    } else if (m.movementType === 'cash_count') {
      if (
        !latestCount ||
        m.date > latestCount.date ||
        (m.date === latestCount.date && m.createdAt > latestCount.createdAt)
      ) {
        latestCount = m;
      }
    }
  }

  let cashSalesMinor = 0;
  let unbrokenSalesWithoutBreakdown = 0;
  for (const s of sales) {
    if (!within(s.date)) continue;
    if (s.hasBreakdown) {
      cashSalesMinor += toMinorUnits(s.breakdown.cash, dec);
    } else {
      unbrokenSalesWithoutBreakdown += 1;
    }
  }

  const cashReturnsMinor = returns
    .filter((r) => within(r.date) && r.refundMethod === 'cash')
    .reduce((acc, r) => acc + toMinorUnits(r.amount, dec), 0);

  const cashPurchaseInitialMinor = purchases
    .filter((p) => within(p.date) && p.paymentMethod === 'cash')
    .reduce((acc, p) => acc + toMinorUnits(p.paidAmount, dec), 0);

  const cashSupplierSettlementsMinor = supplierPayments
    .filter((sp) => within(sp.date) && sp.paymentMethod === 'cash')
    .reduce((acc, sp) => acc + toMinorUnits(sp.amount, dec), 0);

  const cashPurchasesMinor = cashPurchaseInitialMinor + cashSupplierSettlementsMinor;

  const cashExpensesMinor = expenses
    .filter((e) => within(e.date) && e.isCash)
    .reduce((acc, e) => acc + toMinorUnits(e.amount, dec), 0);

  const cashCreditRepaymentsMinor = creditEntries
    .filter((c) => within(c.date) && c.kind === 'repayment' && c.paymentMethod === 'cash')
    .reduce((acc, c) => acc + toMinorUnits(c.amount, dec), 0);

  const expectedMinor =
    openingMinor +
    cashSalesMinor +
    cashCreditRepaymentsMinor -
    cashReturnsMinor -
    cashPurchasesMinor -
    cashExpensesMinor -
    withdrawalMinor;

  return {
    expected: fromMinorUnits(expectedMinor, dec),
    openingAndDeposits: fromMinorUnits(openingMinor, dec),
    cashSales: fromMinorUnits(cashSalesMinor, dec),
    cashReturns: fromMinorUnits(cashReturnsMinor, dec),
    cashPurchases: fromMinorUnits(cashPurchasesMinor, dec),
    cashExpenses: fromMinorUnits(cashExpensesMinor, dec),
    withdrawalsAndDraws: fromMinorUnits(withdrawalMinor, dec),
    cashCreditRepayments: fromMinorUnits(cashCreditRepaymentsMinor, dec),
    unbrokenSalesWithoutBreakdown,
    latestCount,
  };
}

export function computeDailySeries(
  state: Pick<StoreState, 'sales' | 'returns' | 'expenses'>,
  start: string,
  end: string,
  currency: CurrencyCode = 'EUR'
): { date: string; grossSales: number; returns: number; netSales: number; expenses: number }[] {
  const dec = CURRENCY_DECIMALS[currency] ?? 2;
  const len = Math.min(daysBetween(start, end), 62);
  const out: {
    date: string;
    grossSales: number;
    returns: number;
    netSales: number;
    expenses: number;
  }[] = [];

  for (let i = 0; i < len; i++) {
    const date = shiftDaysISO(start, i);
    const grossSales = sumMoney(
      state.sales.filter((s) => s.date === date).map((b) => b.totalAmount),
      dec
    );
    const returns = sumMoney(
      state.returns.filter((r) => r.date === date).map((b) => b.amount),
      dec
    );
    const expenses = sumMoney(
      state.expenses.filter((e) => e.date === date).map((b) => b.amount),
      dec
    );
    out.push({
      date,
      grossSales,
      returns,
      netSales: diffMoney(grossSales, returns, dec),
      expenses,
    });
  }
  return out;
}

export function computePercentDelta(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return round2(((current - previous) / Math.abs(previous)) * 100);
}

export function computeStockAlerts(items: StockItem[]): StockItem[] {
  return items.filter((item) => item.lastCountedQty <= item.minThreshold);
}

export function computeKnownStockValue(
  items: StockItem[],
  currency: CurrencyCode = 'EUR'
): { value: number; costedCount: number } {
  const dec = CURRENCY_DECIMALS[currency] ?? 2;
  let valueMinor = 0;
  let costedCount = 0;
  for (const item of items) {
    if (
      typeof item.unitCost === 'number' &&
      Number.isFinite(item.unitCost) &&
      item.unitCost > 0 &&
      Number.isFinite(item.lastCountedQty) &&
      item.lastCountedQty >= 0
    ) {
      valueMinor += Math.round(item.lastCountedQty * toMinorUnits(item.unitCost, dec));
      costedCount += 1;
    }
  }
  return { value: fromMinorUnits(valueMinor, dec), costedCount };
}

export function generateId(prefix: string): string {
  const ts = Date.now().toString(36);
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint8Array(6);
    cryptoObj.getRandomValues(buf);
    const rand = Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${prefix}_${ts}_${rand}`;
  }
  return `${prefix}_${ts}_${Math.random().toString(36).slice(2, 10)}`;
}

export function buildLedgerCsv(state: StoreState): string {
  const locale = state.settings.locale ?? 'en';
  const csvCopy =
    locale === 'fr'
      ? {
          headers: [
            'ID',
            'Date',
            'Type',
            'Catégorie / Mode',
            'Montant',
            'Devise',
            'Impact espèces',
            'Reste dû',
            'Note / Fournisseur',
          ],
          sale: 'Vente (résumé)',
          unallocated: 'Non ventilé',
          cashShort: 'Esp',
          cardShort: 'CB',
          transferShort: 'Vir',
          creditShort: 'Cr',
          ret: 'Retour',
          purchase: 'Achat marchandise',
          expense: 'Dépense',
          cash: 'Espèces',
          cashMovementPrefix: 'Caisse',
          movementTypes: {
            opening: 'Ouverture',
            deposit: 'Dépôt',
            withdrawal: 'Retrait',
            owner_draw: 'Retrait propriétaire',
            cash_count: 'Comptage physique',
          } as Record<string, string>,
        }
      : locale === 'it'
        ? {
            headers: [
              'ID',
              'Data',
              'Tipo',
              'Categoria / Metodo',
              'Importo',
              'Valuta',
              'Impatto cassa',
              'Residuo dovuto',
              'Nota / Fornitore',
            ],
            sale: 'Vendita (riepilogo)',
            unallocated: 'Non ripartito',
            cashShort: 'Cont',
            cardShort: 'Carta',
            transferShort: 'Bon',
            creditShort: 'Cred',
            ret: 'Reso',
            purchase: 'Acquisto merce',
            expense: 'Spesa',
            cash: 'Contanti',
            cashMovementPrefix: 'Cassa',
            movementTypes: {
              opening: 'Apertura',
              deposit: 'Deposito',
              withdrawal: 'Prelievo',
              owner_draw: 'Prelievo titolare',
              cash_count: 'Conteggio fisico',
            } as Record<string, string>,
          }
        : locale === 'ar'
          ? {
              headers: [
                'المعرف',
                'التاريخ',
                'النوع',
                'الفئة / الطريقة',
                'المبلغ',
                'العملة',
                'الأثر النقدي',
                'المتبقي المستحق',
                'ملاحظة / المورد',
              ],
              sale: 'مبيعات (ملخص)',
              unallocated: 'غير موزّع',
              cashShort: 'نقداً',
              cardShort: 'بطاقة',
              transferShort: 'تحويل',
              creditShort: 'آجل',
              ret: 'مرتجع',
              purchase: 'شراء بضاعة',
              expense: 'مصروف',
              cash: 'نقداً',
              cashMovementPrefix: 'الصندوق',
              movementTypes: {
                opening: 'رصيد افتتاحي',
                deposit: 'إيداع',
                withdrawal: 'سحب',
                owner_draw: 'مسحوبات المالك',
                cash_count: 'جرد فعلي',
              } as Record<string, string>,
            }
        : {
            headers: [
              'ID',
              'Date',
              'Type',
              'Category / Method',
              'Amount',
              'Currency',
              'Cash Impact',
              'Balance Due',
              'Note / Supplier',
            ],
            sale: 'Sale (summary)',
            unallocated: 'Unallocated',
            cashShort: 'Cash',
            cardShort: 'Card',
            transferShort: 'Transf',
            creditShort: 'Cred',
            ret: 'Return',
            purchase: 'Merchandise purchase',
            expense: 'Expense',
            cash: 'Cash',
            cashMovementPrefix: 'Cash',
            movementTypes: {
              opening: 'Opening',
              deposit: 'Deposit',
              withdrawal: 'Withdrawal',
              owner_draw: 'Owner draw',
              cash_count: 'Physical count',
            } as Record<string, string>,
          };

  const rows: string[][] = [csvCopy.headers];

  const dec = CURRENCY_DECIMALS[state.settings.currency] ?? 2;
  const fmt = (n: number) => n.toFixed(dec);
  const esc = (val: string | number | undefined | null) => {
    const s = String(val ?? '').replace(/"/g, '""');
    // Allow pure negative finite numbers (e.g., "-50.00") so spreadsheets keep numeric SUM support;
    // neutralize all formula injection prefixes (including leading whitespace).
    const isSafeNegativeNumber = /^-\d+(\.\d+)?$/.test(s);
    const safe = !isSafeNegativeNumber && /^\s*[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${safe}"`;
  };

  for (const s of state.sales) {
    rows.push([
      s.id,
      s.date,
      csvCopy.sale,
      s.hasBreakdown
        ? `${csvCopy.cashShort}:${fmt(s.breakdown.cash)} ${csvCopy.cardShort}:${fmt(s.breakdown.card)} ${csvCopy.transferShort}:${fmt(s.breakdown.transfer)} ${csvCopy.creditShort}:${fmt(s.breakdown.credit)}`
        : csvCopy.unallocated,
      fmt(s.totalAmount),
      state.settings.currency,
      s.hasBreakdown ? fmt(s.breakdown.cash) : '',
      '',
      s.note ?? '',
    ]);
  }
  for (const r of state.returns) {
    rows.push([
      r.id,
      r.date,
      csvCopy.ret,
      r.refundMethod,
      fmt(-r.amount),
      state.settings.currency,
      r.refundMethod === 'cash' ? fmt(-r.amount) : '0',
      '',
      r.reason ?? '',
    ]);
  }
  const supplierPayments = state.supplierPayments ?? [];
  for (const p of state.purchases) {
    const settlement = computePurchaseSettlement(p, supplierPayments, state.settings.currency);
    rows.push([
      p.id,
      p.date,
      csvCopy.purchase,
      p.paymentMethod,
      fmt(p.totalAmount),
      state.settings.currency,
      p.paymentMethod === 'cash' ? fmt(-p.paidAmount) : '0',
      fmt(settlement.remainingDue),
      [p.supplier, p.note].filter(Boolean).join(' — '),
    ]);
  }
  const spLabel =
    locale === 'fr'
      ? 'Règlement fournisseur'
      : locale === 'it'
        ? 'Pagamento fornitore'
        : locale === 'ar'
          ? 'تسديد للمورد'
          : 'Supplier settlement';
  for (const sp of supplierPayments) {
    rows.push([
      sp.id,
      sp.date,
      spLabel,
      sp.paymentMethod,
      fmt(-sp.amount),
      state.settings.currency,
      sp.paymentMethod === 'cash' ? fmt(-sp.amount) : '0',
      '',
      [sp.supplierName, sp.note || sp.purchaseId].filter(Boolean).join(' — '),
    ]);
  }
  for (const e of state.expenses) {
    rows.push([
      e.id,
      e.date,
      csvCopy.expense,
      `${e.category} (${e.isCash ? csvCopy.cash : e.paymentMethod})`,
      fmt(-e.amount),
      state.settings.currency,
      e.isCash ? fmt(-e.amount) : '0',
      '',
      e.description ?? '',
    ]);
  }
  for (const c of state.cashMovements) {
    const sign = c.movementType === 'withdrawal' || c.movementType === 'owner_draw' ? -1 : 1;
    const typeLabel = csvCopy.movementTypes[c.movementType] ?? c.movementType;
    rows.push([
      c.id,
      c.date,
      `${csvCopy.cashMovementPrefix}: ${typeLabel}`,
      csvCopy.cash,
      fmt(c.movementType === 'cash_count' ? c.amount : sign * c.amount),
      state.settings.currency,
      c.movementType === 'cash_count' ? '' : fmt(sign * c.amount),
      '',
      c.note ?? '',
    ]);
  }

  return rows.map((row) => row.map(esc).join(';')).join('\n');
}

export function triggerDownload(filename: string, content: string, mime = 'text/csv;charset=utf-8;') {
  const blob = new Blob(['\uFEFF' + content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
