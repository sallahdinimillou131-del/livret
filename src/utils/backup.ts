import type {
  CashMovement,
  CreditEntry,
  CurrencyCode,
  Customer,
  ExpenseRecord,
  PeriodEstimationSnapshot,
  PurchaseRecord,
  ReturnRecord,
  SaleSummary,
  StockItem,
  StocktakeEntry,
  StoreState,
  Supplier,
  SupplierPayment,
} from '../types/store';
import { CURRENCY_DECIMALS, generateId, roundForCurrency } from './calculations';

export const BACKUP_SCHEMA_VERSION = 2;

export interface LivretBackupPayload {
  sales: SaleSummary[];
  returns: ReturnRecord[];
  purchases: PurchaseRecord[];
  supplierPayments: SupplierPayment[];
  expenses: ExpenseRecord[];
  cashMovements: CashMovement[];
  stockItems: StockItem[];
  stocktakes: StocktakeEntry[];
  periodSnapshots: PeriodEstimationSnapshot[];
  customers: Customer[];
  creditEntries: CreditEntry[];
  suppliers: Supplier[];
}

export interface LivretBackupEnvelope {
  schemaVersion: number;
  app: 'livret';
  exportedAt: string;
  sourceStoreId?: string;
  data: LivretBackupPayload;
}

export interface BackupCollectionCounts {
  sales: number;
  returns: number;
  purchases: number;
  supplierPayments: number;
  expenses: number;
  cashMovements: number;
  stockItems: number;
  stocktakes: number;
  periodSnapshots: number;
  customers: number;
  creditEntries: number;
  suppliers: number;
  total: number;
}

export interface BackupValidationResult {
  ok: true;
  schemaVersion: number;
  exportedAt: string;
  data: LivretBackupPayload;
  counts: BackupCollectionCounts;
  duplicateCount: number;
  warnings: string[];
}

export interface BackupValidationError {
  ok: false;
  error: string;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_METHODS = new Set(['cash', 'card', 'transfer', 'credit']);
const VALID_REPAYMENT_METHODS = new Set(['cash', 'card', 'transfer']);
const VALID_CASH_TYPES = new Set(['opening', 'deposit', 'withdrawal', 'owner_draw', 'cash_count']);

function isFiniteNonNeg(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0;
}

function isFinitePos(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

function sanitizeId(raw: unknown, prefix: string): string {
  if (typeof raw === 'string' && SAFE_ID_RE.test(raw)) return raw;
  return generateId(prefix);
}

function sanitizeIso(raw: unknown): string {
  if (typeof raw === 'string' && !Number.isNaN(Date.parse(raw))) return raw;
  return new Date().toISOString();
}

function optStr(raw: unknown, max: number): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

export function buildVersionedBackupJson(state: StoreState): string {
  const envelope: LivretBackupEnvelope = {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    app: 'livret',
    exportedAt: new Date().toISOString(),
    sourceStoreId: state.settings.storeId || undefined,
    data: {
      sales: state.sales,
      returns: state.returns,
      purchases: state.purchases,
      supplierPayments: state.supplierPayments ?? [],
      expenses: state.expenses,
      cashMovements: state.cashMovements,
      stockItems: state.stockItems,
      stocktakes: state.stocktakes,
      periodSnapshots: state.periodSnapshots ?? [],
      customers: state.customers ?? [],
      creditEntries: state.creditEntries ?? [],
      suppliers: state.suppliers ?? [],
    },
  };
  return JSON.stringify(envelope, null, 2);
}

/**
 * Validates and normalizes a v1 or v2 Livret JSON backup strictly for the target authenticated owner.
 * Re-scopes every document's `storeId` and `ownerUid` to guarantee strict cross-account isolation.
 */
export function parseAndValidateBackup(params: {
  rawJson: string;
  targetStoreId: string;
  targetOwnerUid: string;
  targetActor: string;
  existingState?: StoreState;
}): BackupValidationResult | BackupValidationError {
  const { rawJson, targetStoreId, targetOwnerUid, targetActor, existingState } = params;
  if (!rawJson || !rawJson.trim()) {
    return { ok: false, error: 'Backup file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON format. Please select a valid Livret backup file.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup root must be a JSON object.' };
  }

  const root = parsed as Record<string, unknown>;
  const warnings: string[] = [];

  // Support both versioned envelope (v2 / v1) and legacy flat StoreState exports (v1 implicit)
  let schemaVersion = 1;
  let exportedAt = new Date().toISOString();
  let source: Record<string, unknown>;

  if ('schemaVersion' in root) {
    if (typeof root.schemaVersion !== 'number' || !Number.isInteger(root.schemaVersion)) {
      return { ok: false, error: 'Backup schemaVersion must be an integer.' };
    }
    schemaVersion = root.schemaVersion;
    if (schemaVersion < 1 || schemaVersion > BACKUP_SCHEMA_VERSION) {
      return {
        ok: false,
        error: `Unsupported backup schema version (${schemaVersion}). Supported versions: 1–${BACKUP_SCHEMA_VERSION}.`,
      };
    }
    if (root.app !== undefined && root.app !== 'livret') {
      return { ok: false, error: 'This file is not a Livret backup.' };
    }
    exportedAt = sanitizeIso(root.exportedAt);
    if (!root.data || typeof root.data !== 'object' || Array.isArray(root.data)) {
      return { ok: false, error: 'Backup envelope is missing the data object.' };
    }
    source = root.data as Record<string, unknown>;
    if (
      typeof root.sourceStoreId === 'string' &&
      targetStoreId &&
      root.sourceStoreId !== targetStoreId
    ) {
      warnings.push('Backup originated from another store ID; records will be isolated under your current store.');
    }
  } else {
    // Legacy v1 flat StoreState export
    source = root;
    warnings.push('Legacy backup format (v1) detected. Missing newer sections default to empty.');
  }

  const asArr = (key: string): Record<string, unknown>[] => {
    const v = source[key];
    if (v === undefined) return [];
    if (!Array.isArray(v)) {
      throw new Error(`Field "${key}" must be an array.`);
    }
    return v.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'));
  };

  try {
    const sales: SaleSummary[] = [];
    for (const x of asArr('sales')) {
      if (typeof x.date !== 'string' || !DATE_RE.test(x.date)) {
        return { ok: false, error: 'A sale record has an invalid date (expected YYYY-MM-DD).' };
      }
      if (!isFinitePos(x.totalAmount)) {
        return { ok: false, error: 'A sale record has an invalid totalAmount (must be > 0).' };
      }
      const b = (x.breakdown ?? {}) as Record<string, unknown>;
      sales.push({
        id: sanitizeId(x.id, 'sale'),
        storeId: targetStoreId,
        ownerUid: targetOwnerUid,
        kind: 'sale',
        date: x.date,
        totalAmount: x.totalAmount,
        hasBreakdown: Boolean(x.hasBreakdown),
        breakdown: {
          cash: isFiniteNonNeg(b.cash) ? b.cash : 0,
          card: isFiniteNonNeg(b.card) ? b.card : 0,
          transfer: isFiniteNonNeg(b.transfer) ? b.transfer : 0,
          credit: isFiniteNonNeg(b.credit) ? b.credit : 0,
        },
        note: optStr(x.note, 300),
        createdBy: optStr(x.createdBy, 120) ?? targetActor,
        createdAt: sanitizeIso(x.createdAt),
        updatedAt: sanitizeIso(x.updatedAt),
      });
    }

    const returns: ReturnRecord[] = [];
    for (const x of asArr('returns')) {
      if (typeof x.date !== 'string' || !DATE_RE.test(x.date)) {
        return { ok: false, error: 'A return record has an invalid date.' };
      }
      if (!isFinitePos(x.amount)) {
        return { ok: false, error: 'A return record has an invalid amount.' };
      }
      if (typeof x.refundMethod !== 'string' || !VALID_METHODS.has(x.refundMethod)) {
        return { ok: false, error: 'A return record has an invalid refundMethod.' };
      }
      returns.push({
        id: sanitizeId(x.id, 'ret'),
        storeId: targetStoreId,
        ownerUid: targetOwnerUid,
        kind: 'return',
        date: x.date,
        amount: x.amount,
        refundMethod: x.refundMethod as ReturnRecord['refundMethod'],
        reason: optStr(x.reason, 300),
        createdBy: optStr(x.createdBy, 120) ?? targetActor,
        createdAt: sanitizeIso(x.createdAt),
        updatedAt: sanitizeIso(x.updatedAt),
      });
    }

    const purchases: PurchaseRecord[] = [];
    for (const x of asArr('purchases')) {
      if (typeof x.date !== 'string' || !DATE_RE.test(x.date)) {
        return { ok: false, error: 'A purchase record has an invalid date.' };
      }
      if (!isFinitePos(x.totalAmount) || !isFiniteNonNeg(x.paidAmount)) {
        return { ok: false, error: 'A purchase record has invalid amounts.' };
      }
      if (x.paidAmount > x.totalAmount + 0.001) {
        return { ok: false, error: 'A purchase record has paidAmount greater than totalAmount.' };
      }
      if (typeof x.paymentMethod !== 'string' || !VALID_METHODS.has(x.paymentMethod)) {
        return { ok: false, error: 'A purchase record has an invalid paymentMethod.' };
      }
      purchases.push({
        id: sanitizeId(x.id, 'pur'),
        storeId: targetStoreId,
        ownerUid: targetOwnerUid,
        kind: 'purchase',
        date: x.date,
        totalAmount: x.totalAmount,
        paidAmount: x.paidAmount,
        paymentMethod: x.paymentMethod as PurchaseRecord['paymentMethod'],
        supplier: optStr(x.supplier, 160),
        note: optStr(x.note, 300),
        createdBy: optStr(x.createdBy, 120) ?? targetActor,
        createdAt: sanitizeIso(x.createdAt),
        updatedAt: sanitizeIso(x.updatedAt),
      });
    }

    const supplierPayments: SupplierPayment[] = [];
    for (const x of asArr('supplierPayments')) {
      if (typeof x.date !== 'string' || !DATE_RE.test(x.date) || !isFinitePos(x.amount)) {
        return { ok: false, error: 'A supplier payment record is invalid.' };
      }
      if (typeof x.purchaseId !== 'string' || !SAFE_ID_RE.test(x.purchaseId)) {
        return { ok: false, error: 'A supplier payment is missing a valid purchaseId.' };
      }
      if (typeof x.paymentMethod !== 'string' || !VALID_METHODS.has(x.paymentMethod)) {
        return { ok: false, error: 'A supplier payment has an invalid paymentMethod.' };
      }
      supplierPayments.push({
        id: sanitizeId(x.id, 'sp'),
        storeId: targetStoreId,
        ownerUid: targetOwnerUid,
        kind: 'supplier_payment',
        purchaseId: x.purchaseId,
        supplierId: typeof x.supplierId === 'string' && SAFE_ID_RE.test(x.supplierId) ? x.supplierId : undefined,
        supplierName: optStr(x.supplierName, 160),
        date: x.date,
        amount: x.amount,
        paymentMethod: x.paymentMethod as SupplierPayment['paymentMethod'],
        note: optStr(x.note, 300),
        createdBy: optStr(x.createdBy, 120) ?? targetActor,
        createdAt: sanitizeIso(x.createdAt),
        updatedAt: sanitizeIso(x.updatedAt),
      });
    }

    const expenses: ExpenseRecord[] = [];
    for (const x of asArr('expenses')) {
      if (typeof x.date !== 'string' || !DATE_RE.test(x.date) || !isFinitePos(x.amount)) {
        return { ok: false, error: 'An expense record is invalid.' };
      }
      if (typeof x.paymentMethod !== 'string' || !VALID_METHODS.has(x.paymentMethod)) {
        return { ok: false, error: 'An expense record has an invalid paymentMethod.' };
      }
      expenses.push({
        id: sanitizeId(x.id, 'exp'),
        storeId: targetStoreId,
        ownerUid: targetOwnerUid,
        kind: 'expense',
        date: x.date,
        amount: x.amount,
        category: optStr(x.category, 80) ?? 'Other',
        paymentMethod: x.paymentMethod as ExpenseRecord['paymentMethod'],
        isCash: x.paymentMethod === 'cash',
        description: optStr(x.description, 300),
        createdBy: optStr(x.createdBy, 120) ?? targetActor,
        createdAt: sanitizeIso(x.createdAt),
        updatedAt: sanitizeIso(x.updatedAt),
      });
    }

    const cashMovements: CashMovement[] = [];
    for (const x of asArr('cashMovements')) {
      if (typeof x.date !== 'string' || !DATE_RE.test(x.date)) {
        return { ok: false, error: 'A cash movement has an invalid date.' };
      }
      if (typeof x.movementType !== 'string' || !VALID_CASH_TYPES.has(x.movementType)) {
        return { ok: false, error: 'A cash movement has an invalid movementType.' };
      }
      const validAmt = x.movementType === 'cash_count' ? isFiniteNonNeg(x.amount) : isFinitePos(x.amount);
      if (!validAmt) {
        return { ok: false, error: 'A cash movement has an invalid amount.' };
      }
      cashMovements.push({
        id: sanitizeId(x.id, 'cash'),
        storeId: targetStoreId,
        ownerUid: targetOwnerUid,
        kind: 'cash',
        movementType: x.movementType as CashMovement['movementType'],
        date: x.date,
        amount: x.amount as number,
        expectedAtCount:
          typeof x.expectedAtCount === 'number' && Number.isFinite(x.expectedAtCount)
            ? x.expectedAtCount
            : undefined,
        note: optStr(x.note, 300),
        createdBy: optStr(x.createdBy, 120) ?? targetActor,
        createdAt: sanitizeIso(x.createdAt),
        updatedAt: sanitizeIso(x.updatedAt),
      });
    }

    const stockItems: StockItem[] = [];
    for (const x of asArr('stockItems')) {
      const name = optStr(x.name, 140);
      if (!name) return { ok: false, error: 'A stock item is missing a name.' };
      if (!isFiniteNonNeg(x.lastCountedQty) || !isFiniteNonNeg(x.minThreshold)) {
        return { ok: false, error: `Stock item "${name}" has invalid quantities.` };
      }
      stockItems.push({
        id: sanitizeId(x.id, 'stk'),
        storeId: targetStoreId,
        name,
        category: optStr(x.category, 80) ?? 'Other',
        unit: optStr(x.unit, 40) ?? 'units',
        lastCountedQty: x.lastCountedQty,
        lastCountDate:
          typeof x.lastCountDate === 'string' && DATE_RE.test(x.lastCountDate)
            ? x.lastCountDate
            : new Date().toISOString().slice(0, 10),
        minThreshold: x.minThreshold,
        unitCost: isFiniteNonNeg(x.unitCost) ? x.unitCost : undefined,
        note: optStr(x.note, 300),
        updatedAt: sanitizeIso(x.updatedAt),
      });
    }

    const stocktakes: StocktakeEntry[] = [];
    for (const x of asArr('stocktakes')) {
      if (typeof x.itemId !== 'string' || !SAFE_ID_RE.test(x.itemId)) continue;
      if (!isFiniteNonNeg(x.previousQty) || !isFiniteNonNeg(x.countedQty)) continue;
      stocktakes.push({
        id: sanitizeId(x.id, 'stkt'),
        storeId: targetStoreId,
        itemId: x.itemId,
        itemName: optStr(x.itemName, 140) ?? 'Item',
        date: typeof x.date === 'string' && DATE_RE.test(x.date) ? x.date : new Date().toISOString().slice(0, 10),
        previousQty: x.previousQty,
        countedQty: x.countedQty,
        unit: optStr(x.unit, 40) ?? 'units',
        note: optStr(x.note, 300),
        createdBy: optStr(x.createdBy, 120) ?? targetActor,
        createdAt: sanitizeIso(x.createdAt),
      });
    }

    const periodSnapshots: PeriodEstimationSnapshot[] = [];
    for (const x of asArr('periodSnapshots')) {
      if (typeof x.start !== 'string' || !DATE_RE.test(x.start)) continue;
      if (typeof x.end !== 'string' || !DATE_RE.test(x.end) || x.start > x.end) continue;
      if (!isFiniteNonNeg(x.openingStockValue) || !isFiniteNonNeg(x.closingStockValue)) continue;
      periodSnapshots.push({
        id: sanitizeId(x.id ?? `${x.start}_${x.end}`, 'snap'),
        storeId: targetStoreId,
        ownerUid: targetOwnerUid,
        start: x.start,
        end: x.end,
        openingStockValue: x.openingStockValue,
        closingStockValue: x.closingStockValue,
        updatedAt: sanitizeIso(x.updatedAt),
      });
    }

    const customers: Customer[] = [];
    for (const x of asArr('customers')) {
      const name = optStr(x.name, 140);
      if (!name) return { ok: false, error: 'A customer record is missing a name.' };
      customers.push({
        id: sanitizeId(x.id, 'cust'),
        storeId: targetStoreId,
        ownerUid: targetOwnerUid,
        name,
        phone: optStr(x.phone, 40),
        note: optStr(x.note, 300),
        status: x.status === 'archived' ? 'archived' : 'active',
        createdBy: optStr(x.createdBy, 120) ?? targetActor,
        createdAt: sanitizeIso(x.createdAt),
        updatedAt: sanitizeIso(x.updatedAt),
      });
    }

    const creditEntries: CreditEntry[] = [];
    for (const x of asArr('creditEntries')) {
      if (typeof x.customerId !== 'string' || !SAFE_ID_RE.test(x.customerId)) {
        return { ok: false, error: 'A credit entry is missing a valid customerId.' };
      }
      if (typeof x.date !== 'string' || !DATE_RE.test(x.date) || !isFinitePos(x.amount)) {
        return { ok: false, error: 'A credit entry is invalid.' };
      }
      const kind = x.kind === 'repayment' ? 'repayment' : 'credit_given';
      const pm =
        kind === 'repayment' && typeof x.paymentMethod === 'string' && VALID_REPAYMENT_METHODS.has(x.paymentMethod)
          ? (x.paymentMethod as 'cash' | 'card' | 'transfer')
          : kind === 'repayment'
            ? 'cash'
            : undefined;
      creditEntries.push({
        id: sanitizeId(x.id, 'crd'),
        storeId: targetStoreId,
        ownerUid: targetOwnerUid,
        customerId: x.customerId,
        kind,
        date: x.date,
        amount: x.amount,
        paymentMethod: pm,
        note: optStr(x.note, 300),
        createdBy: optStr(x.createdBy, 120) ?? targetActor,
        createdAt: sanitizeIso(x.createdAt),
        updatedAt: sanitizeIso(x.updatedAt),
      });
    }

    const suppliers: Supplier[] = [];
    for (const x of asArr('suppliers')) {
      const name = optStr(x.name, 140);
      if (!name) return { ok: false, error: 'A supplier record is missing a name.' };
      suppliers.push({
        id: sanitizeId(x.id, 'sup'),
        storeId: targetStoreId,
        ownerUid: targetOwnerUid,
        name,
        phone: optStr(x.phone, 40),
        note: optStr(x.note, 300),
        status: x.status === 'archived' ? 'archived' : 'active',
        createdBy: optStr(x.createdBy, 120) ?? targetActor,
        createdAt: sanitizeIso(x.createdAt),
        updatedAt: sanitizeIso(x.updatedAt),
      });
    }

    const data: LivretBackupPayload = {
      sales,
      returns,
      purchases,
      supplierPayments,
      expenses,
      cashMovements,
      stockItems,
      stocktakes,
      periodSnapshots,
      customers,
      creditEntries,
      suppliers,
    };

    const counts: BackupCollectionCounts = {
      sales: sales.length,
      returns: returns.length,
      purchases: purchases.length,
      supplierPayments: supplierPayments.length,
      expenses: expenses.length,
      cashMovements: cashMovements.length,
      stockItems: stockItems.length,
      stocktakes: stocktakes.length,
      periodSnapshots: periodSnapshots.length,
      customers: customers.length,
      creditEntries: creditEntries.length,
      suppliers: suppliers.length,
      total:
        sales.length +
        returns.length +
        purchases.length +
        supplierPayments.length +
        expenses.length +
        cashMovements.length +
        stockItems.length +
        stocktakes.length +
        periodSnapshots.length +
        customers.length +
        creditEntries.length +
        suppliers.length,
    };

    let duplicateCount = 0;
    if (existingState) {
      const countDups = (existingIds: Set<string>, incoming: { id: string }[]) =>
        incoming.reduce((acc, item) => acc + (existingIds.has(item.id) ? 1 : 0), 0);
      duplicateCount =
        countDups(new Set(existingState.sales.map((i) => i.id)), sales) +
        countDups(new Set(existingState.returns.map((i) => i.id)), returns) +
        countDups(new Set(existingState.purchases.map((i) => i.id)), purchases) +
        countDups(new Set((existingState.supplierPayments ?? []).map((i) => i.id)), supplierPayments) +
        countDups(new Set(existingState.expenses.map((i) => i.id)), expenses) +
        countDups(new Set(existingState.cashMovements.map((i) => i.id)), cashMovements) +
        countDups(new Set(existingState.stockItems.map((i) => i.id)), stockItems) +
        countDups(new Set(existingState.stocktakes.map((i) => i.id)), stocktakes) +
        countDups(new Set((existingState.periodSnapshots ?? []).map((i) => i.id)), periodSnapshots) +
        countDups(new Set((existingState.customers ?? []).map((i) => i.id)), customers) +
        countDups(new Set((existingState.creditEntries ?? []).map((i) => i.id)), creditEntries) +
        countDups(new Set((existingState.suppliers ?? []).map((i) => i.id)), suppliers);
    }

    return { ok: true, schemaVersion, exportedAt, data, counts, duplicateCount, warnings };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to validate backup file.',
    };
  }
}

export function mergeBackupIntoPayload(
  existing: StoreState,
  incoming: LivretBackupPayload,
  mode: 'skip_duplicates' | 'replace_matching' = 'skip_duplicates'
): LivretBackupPayload {
  const mergeList = <T extends { id: string }>(curr: readonly T[], add: readonly T[]): T[] => {
    const map = new Map<string, T>();
    for (const item of curr) map.set(item.id, item);
    for (const item of add) {
      if (mode === 'skip_duplicates' && map.has(item.id)) continue;
      map.set(item.id, item);
    }
    return Array.from(map.values());
  };

  return {
    sales: mergeList(existing.sales, incoming.sales),
    returns: mergeList(existing.returns, incoming.returns),
    purchases: mergeList(existing.purchases, incoming.purchases),
    supplierPayments: mergeList(existing.supplierPayments ?? [], incoming.supplierPayments),
    expenses: mergeList(existing.expenses, incoming.expenses),
    cashMovements: mergeList(existing.cashMovements, incoming.cashMovements),
    stockItems: mergeList(existing.stockItems, incoming.stockItems),
    stocktakes: mergeList(existing.stocktakes, incoming.stocktakes),
    periodSnapshots: mergeList(existing.periodSnapshots ?? [], incoming.periodSnapshots),
    customers: mergeList(existing.customers ?? [], incoming.customers),
    creditEntries: mergeList(existing.creditEntries ?? [], incoming.creditEntries),
    suppliers: mergeList(existing.suppliers ?? [], incoming.suppliers),
  };
}

// --- RFC-4180 CSV parser & Stock CSV Import / Export ---

export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    const next = src[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

function escapeCsvCell(val: string | number | undefined): string {
  if (val === undefined || val === null) return '""';
  const raw = String(val);
  // Prevent CSV formula injection while preserving pure numeric values (including negatives)
  const isPureNumber = /^-?\d+(?:\.\d+)?$/.test(raw);
  const safe = !isPureNumber && /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildStockCsv(items: readonly StockItem[]): string {
  const header = ['name', 'category', 'unit', 'lastCountedQty', 'lastCountDate', 'minThreshold', 'unitCost', 'note'];
  const lines = [header.map(escapeCsvCell).join(',')];
  for (const item of items) {
    lines.push(
      [
        item.name,
        item.category,
        item.unit,
        item.lastCountedQty,
        item.lastCountDate,
        item.minThreshold,
        item.unitCost ?? '',
        item.note ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\r\n');
}

export interface ParsedStockCsvRow {
  name: string;
  category: string;
  unit: string;
  lastCountedQty: number;
  lastCountDate: string;
  minThreshold: number;
  unitCost?: number;
  note?: string;
}

export const MAX_STOCK_QTY = 10_000_000;
export const MAX_STOCK_UNIT_COST = 10_000_000;

export interface StockCsvDuplicateSummary {
  existingMatches: string[];
  csvDuplicateNames: string[];
  rowFlags: Array<{ matchesExisting: boolean; duplicateInCsv: boolean }>;
}

function normalizeItemName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function analyzeStockCsvDuplicates(
  rows: readonly ParsedStockCsvRow[],
  existingItems: readonly Pick<StockItem, 'name'>[]
): StockCsvDuplicateSummary {
  const existingSet = new Set(existingItems.map((i) => normalizeItemName(i.name)));
  const seenCounts = new Map<string, number>();
  for (const row of rows) {
    const key = normalizeItemName(row.name);
    seenCounts.set(key, (seenCounts.get(key) ?? 0) + 1);
  }

  const existingMatchSet = new Set<string>();
  const csvDupSet = new Set<string>();
  const rowFlags = rows.map((row) => {
    const key = normalizeItemName(row.name);
    const matchesExisting = existingSet.has(key);
    const duplicateInCsv = (seenCounts.get(key) ?? 0) > 1;
    if (matchesExisting) existingMatchSet.add(row.name.trim());
    if (duplicateInCsv) csvDupSet.add(row.name.trim());
    return { matchesExisting, duplicateInCsv };
  });

  return {
    existingMatches: Array.from(existingMatchSet),
    csvDuplicateNames: Array.from(csvDupSet),
    rowFlags,
  };
}

export interface StockCsvImportPreview {
  rows: ParsedStockCsvRow[];
  errors: { line: number; message: string }[];
  detectedColumns: Record<string, string>;
}

export function parseStockCsvImport(
  csvText: string,
  currency: CurrencyCode = 'EUR',
  todayIso = new Date().toISOString().slice(0, 10)
): StockCsvImportPreview {
  const table = parseCsvRows(csvText);
  if (table.length < 2) {
    return {
      rows: [],
      errors: [{ line: 1, message: 'CSV must include a header row and at least one item row.' }],
      detectedColumns: {},
    };
  }

  const headers = table[0].map((h) => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
  const findCol = (aliases: string[]): number =>
    headers.findIndex((h) => aliases.some((a) => h === a));

  const idxName = findCol(['name', 'nom', 'nome', 'item', 'product', 'produit', 'prodotto']);
  const idxCat = findCol(['category', 'categorie', 'categoria']);
  const idxUnit = findCol(['unit', 'unite', 'unita']);
  const idxQty = findCol(['lastcountedqty', 'qty', 'quantity', 'quantite', 'quantita', 'count', 'stock']);
  const idxDate = findCol(['lastcountdate', 'date']);
  const idxMin = findCol(['minthreshold', 'min', 'minimum', 'seuil', 'soglia']);
  const idxCost = findCol(['unitcost', 'cost', 'cout', 'costo', 'price']);
  const idxNote = findCol(['note', 'notes', 'nota']);

  const detectedColumns: Record<string, string> = {};
  if (idxName >= 0) detectedColumns.name = table[0][idxName];
  if (idxCat >= 0) detectedColumns.category = table[0][idxCat];
  if (idxUnit >= 0) detectedColumns.unit = table[0][idxUnit];
  if (idxQty >= 0) detectedColumns.qty = table[0][idxQty];
  if (idxMin >= 0) detectedColumns.minThreshold = table[0][idxMin];
  if (idxCost >= 0) detectedColumns.unitCost = table[0][idxCost];

  if (idxName === -1) {
    return {
      rows: [],
      errors: [{ line: 1, message: 'Missing required "name" column in header row.' }],
      detectedColumns,
    };
  }

  const dec = CURRENCY_DECIMALS[currency] ?? 2;
  const rows: ParsedStockCsvRow[] = [];
  const errors: { line: number; message: string }[] = [];

  for (let i = 1; i < table.length; i += 1) {
    const lineNum = i + 1;
    const cols = table[i];
    const name = (cols[idxName] ?? '').trim().slice(0, 140);
    if (!name) {
      errors.push({ line: lineNum, message: 'Missing item name.' });
      continue;
    }

    const parseNumField = (idx: number, fallback: number): number => {
      if (idx < 0) return fallback;
      const raw = (cols[idx] ?? '').replace(/\s/g, '').replace(',', '.');
      if (!raw) return fallback;
      return Number(raw);
    };

    const qty = parseNumField(idxQty, 0);
    if (!Number.isFinite(qty) || qty < 0 || qty > MAX_STOCK_QTY) {
      errors.push({ line: lineNum, message: `Invalid quantity for "${name}".` });
      continue;
    }

    const minThreshold = parseNumField(idxMin, 0);
    if (!Number.isFinite(minThreshold) || minThreshold < 0 || minThreshold > MAX_STOCK_QTY) {
      errors.push({ line: lineNum, message: `Invalid min threshold for "${name}".` });
      continue;
    }

    let unitCost: number | undefined;
    if (idxCost >= 0) {
      const rawCost = (cols[idxCost] ?? '').replace(/\s/g, '').replace(',', '.');
      if (rawCost) {
        const parsedCost = Number(rawCost);
        if (!Number.isFinite(parsedCost) || parsedCost < 0 || parsedCost > MAX_STOCK_UNIT_COST) {
          errors.push({ line: lineNum, message: `Invalid unit cost for "${name}".` });
          continue;
        }
        unitCost = dec === 0 ? Math.round(parsedCost) : roundForCurrency(parsedCost, currency);
      }
    }

    const rawDate = idxDate >= 0 ? (cols[idxDate] ?? '').trim() : '';
    const lastCountDate = DATE_RE.test(rawDate) ? rawDate : todayIso;

    rows.push({
      name,
      category: (idxCat >= 0 ? (cols[idxCat] ?? '').trim() : '') || 'Other',
      unit: (idxUnit >= 0 ? (cols[idxUnit] ?? '').trim() : '') || 'units',
      lastCountedQty: qty,
      lastCountDate,
      minThreshold,
      unitCost,
      note: idxNote >= 0 ? optStr(cols[idxNote], 300) : undefined,
    });
  }

  return { rows, errors, detectedColumns };
}
