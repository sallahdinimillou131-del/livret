import type {
  CashMovement,
  CurrencyCode,
  ExpenseRecord,
  PurchaseRecord,
  ReturnRecord,
  SaleSummary,
  StoreState,
  SupplierPayment,
} from '../types/store';
import { CURRENCY_DECIMALS, fromMinorUnits, toMinorUnits } from './calculations';

export type PaginatedCollection =
  | 'dailySummaries'
  | 'returns'
  | 'purchases'
  | 'supplierPayments'
  | 'expenses'
  | 'cashMovements'
  | 'stockItems'
  | 'stocktakes'
  | 'periodSnapshots'
  | 'customers'
  | 'creditEntries'
  | 'suppliers'
  | 'auditLogs';

export const PAGINATED_COLLECTIONS: readonly PaginatedCollection[] = [
  'dailySummaries',
  'returns',
  'purchases',
  'supplierPayments',
  'expenses',
  'cashMovements',
  'stockItems',
  'stocktakes',
  'periodSnapshots',
  'customers',
  'creditEntries',
  'suppliers',
  'auditLogs',
] as const;

export const DATED_PAGINATED_COLLECTIONS: readonly PaginatedCollection[] = [
  'dailySummaries',
  'returns',
  'purchases',
  'supplierPayments',
  'expenses',
  'cashMovements',
  'creditEntries',
] as const;

export interface DeterministicKey {
  date?: string;
  createdAt?: string;
  id: string;
}

export interface PageResult<T> {
  items: T[];
  hasMore: boolean;
  nextCursor: DeterministicKey | null;
}

export interface CollectionPageMeta {
  hasMore: boolean;
  loadedCount: number;
  cursor: DeterministicKey | null;
}

export type PaginationMetaMap = Partial<Record<PaginatedCollection, CollectionPageMeta>>;

function cmpDesc(a: string, b: string): number {
  if (a === b) return 0;
  return a > b ? -1 : 1;
}

/**
 * Deterministic descending comparator matching Firestore composite ordering:
 *   dated:   date DESC, createdAt DESC, id DESC
 *   created: createdAt DESC, id DESC
 *   id-only: id DESC
 */
export function compareDeterministicDesc(a: DeterministicKey, b: DeterministicKey): number {
  if (a.date !== undefined || b.date !== undefined) {
    const dCmp = cmpDesc(a.date ?? '', b.date ?? '');
    if (dCmp !== 0) return dCmp;
  }
  if (a.createdAt !== undefined || b.createdAt !== undefined) {
    const cCmp = cmpDesc(a.createdAt ?? '', b.createdAt ?? '');
    if (cCmp !== 0) return cCmp;
  }
  return cmpDesc(a.id, b.id);
}

/**
 * Pure cursor-based pagination slice over any deterministically ordered array.
 * Uses `limit + 1` lookahead so exact boundary counts (e.g., 500 items for pageSize=500)
 * return `hasMore: false` instead of a false truncation warning.
 */
export function paginateByCursor<T extends DeterministicKey>(
  records: readonly T[],
  pageSize: number,
  afterCursor: DeterministicKey | null = null
): PageResult<T> {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const sorted = [...records].sort(compareDeterministicDesc);
  const filtered = afterCursor
    ? sorted.filter((rec) => compareDeterministicDesc(rec, afterCursor) > 0)
    : sorted;
  const hasMore = filtered.length > safeSize;
  const items = hasMore ? filtered.slice(0, safeSize) : filtered;
  const last = items.length > 0 ? items[items.length - 1] : null;
  return {
    items,
    hasMore,
    nextCursor:
      hasMore && last
        ? { date: last.date, createdAt: last.createdAt, id: last.id }
        : null,
  };
}

/**
 * Merges incoming paginated rows with existing in-memory rows by document ID,
 * preserving newest updates and deterministic order so concurrent adds/deletes
 * never produce duplicate React keys or double-counted totals.
 */
export function mergeUniqueById<T extends DeterministicKey>(
  existing: readonly T[],
  incoming: readonly T[],
  sort = true
): T[] {
  const map = new Map<string, T>();
  for (const item of existing) {
    map.set(item.id, item);
  }
  for (const item of incoming) {
    map.set(item.id, item);
  }
  const merged = Array.from(map.values());
  return sort ? merged.sort(compareDeterministicDesc) : merged;
}

export interface MonthlyRollup {
  month: string; // YYYY-MM
  grossSales: number;
  returnsTotal: number;
  netSales: number;
  expensesTotal: number;
  expensesCash: number;
  purchasesTotal: number;
  purchasesInitialPaid: number;
  supplierSettlementsTotal: number;
  supplierSettlementsCash: number;
  netCashFlow: number; // cash sales - cash returns - cash purchases - cash supplier settlements - cash expenses + openings/deposits - withdrawals/draws
  entryCount: number;
}

/**
 * Builds integer-minor-unit monthly rollups across all dated collections.
 * Safe across multi-month and multi-year histories with exact parity against period summaries.
 */
export function computeMonthlyRollups(
  state: Pick<
    StoreState,
    'sales' | 'returns' | 'purchases' | 'expenses' | 'cashMovements'
  > & { supplierPayments?: SupplierPayment[] },
  currency: CurrencyCode = 'EUR'
): MonthlyRollup[] {
  const dec = CURRENCY_DECIMALS[currency] ?? 2;
  const buckets = new Map<
    string,
    {
      grossSales: number;
      returnsTotal: number;
      expensesTotal: number;
      expensesCash: number;
      purchasesTotal: number;
      purchasesInitialPaid: number;
      supplierSettlementsTotal: number;
      supplierSettlementsCash: number;
      cashSales: number;
      cashReturns: number;
      cashPurchasesInitial: number;
      openingsAndDeposits: number;
      withdrawalsAndDraws: number;
      entryCount: number;
    }
  >();

  const getBucket = (date: string) => {
    const month = date.slice(0, 7);
    let b = buckets.get(month);
    if (!b) {
      b = {
        grossSales: 0,
        returnsTotal: 0,
        expensesTotal: 0,
        expensesCash: 0,
        purchasesTotal: 0,
        purchasesInitialPaid: 0,
        supplierSettlementsTotal: 0,
        supplierSettlementsCash: 0,
        cashSales: 0,
        cashReturns: 0,
        cashPurchasesInitial: 0,
        openingsAndDeposits: 0,
        withdrawalsAndDraws: 0,
        entryCount: 0,
      };
      buckets.set(month, b);
    }
    return b;
  };

  for (const s of state.sales as readonly SaleSummary[]) {
    const b = getBucket(s.date);
    b.grossSales += toMinorUnits(s.totalAmount, dec);
    if (s.hasBreakdown) {
      b.cashSales += toMinorUnits(s.breakdown.cash, dec);
    }
    b.entryCount += 1;
  }

  for (const r of state.returns as readonly ReturnRecord[]) {
    const b = getBucket(r.date);
    const minor = toMinorUnits(r.amount, dec);
    b.returnsTotal += minor;
    if (r.refundMethod === 'cash') b.cashReturns += minor;
    b.entryCount += 1;
  }

  for (const p of state.purchases as readonly PurchaseRecord[]) {
    const b = getBucket(p.date);
    b.purchasesTotal += toMinorUnits(p.totalAmount, dec);
    const paidMinor = toMinorUnits(p.paidAmount, dec);
    b.purchasesInitialPaid += paidMinor;
    if (p.paymentMethod === 'cash') b.cashPurchasesInitial += paidMinor;
    b.entryCount += 1;
  }

  for (const sp of (state.supplierPayments ?? []) as readonly SupplierPayment[]) {
    const b = getBucket(sp.date);
    const minor = toMinorUnits(sp.amount, dec);
    b.supplierSettlementsTotal += minor;
    if (sp.paymentMethod === 'cash') b.supplierSettlementsCash += minor;
    b.entryCount += 1;
  }

  for (const e of state.expenses as readonly ExpenseRecord[]) {
    const b = getBucket(e.date);
    const minor = toMinorUnits(e.amount, dec);
    b.expensesTotal += minor;
    if (e.isCash) b.expensesCash += minor;
    b.entryCount += 1;
  }

  for (const c of state.cashMovements as readonly CashMovement[]) {
    const b = getBucket(c.date);
    const minor = toMinorUnits(c.amount, dec);
    if (c.movementType === 'opening' || c.movementType === 'deposit') {
      b.openingsAndDeposits += minor;
    } else if (c.movementType === 'withdrawal' || c.movementType === 'owner_draw') {
      b.withdrawalsAndDraws += minor;
    }
    b.entryCount += 1;
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([month, b]) => {
      const netCashMinor =
        b.openingsAndDeposits +
        b.cashSales -
        b.cashReturns -
        b.cashPurchasesInitial -
        b.supplierSettlementsCash -
        b.expensesCash -
        b.withdrawalsAndDraws;
      return {
        month,
        grossSales: fromMinorUnits(b.grossSales, dec),
        returnsTotal: fromMinorUnits(b.returnsTotal, dec),
        netSales: fromMinorUnits(b.grossSales - b.returnsTotal, dec),
        expensesTotal: fromMinorUnits(b.expensesTotal, dec),
        expensesCash: fromMinorUnits(b.expensesCash, dec),
        purchasesTotal: fromMinorUnits(b.purchasesTotal, dec),
        purchasesInitialPaid: fromMinorUnits(b.purchasesInitialPaid, dec),
        supplierSettlementsTotal: fromMinorUnits(b.supplierSettlementsTotal, dec),
        supplierSettlementsCash: fromMinorUnits(b.supplierSettlementsCash, dec),
        netCashFlow: fromMinorUnits(netCashMinor, dec),
        entryCount: b.entryCount,
      };
    });
}
