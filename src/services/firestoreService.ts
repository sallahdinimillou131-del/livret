import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  documentId,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { deleteUser, type User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getDefaultExpenseCategories } from '../data/defaults';
import type {
  AuditAction,
  AuditEntityType,
  AuditLog,
  AuthorizedUserRecord,
  AuthorizedUserStatus,
  CashMovement,
  CreditEntry,
  CurrencyCode,
  Customer,
  DateFormatOption,
  ExpenseRecord,
  Locale,
  PeriodEstimationSnapshot,
  PurchaseRecord,
  ReturnRecord,
  SaleSummary,
  StockItem,
  StocktakeEntry,
  StoreActivity,
  StoreSettings,
  StoreState,
  Supplier,
  SupplierPayment,
} from '../types/store';
import { isOwnerAccount, isValidEmailFormat, normalizeEmailKey } from '../config/access';
import { normalizeContactName } from '../utils/contacts';
import { generateId } from '../utils/calculations';
import {
  mergeUniqueById,
  type PaginatedCollection,
} from '../utils/pagination';
import type { LivretBackupPayload, ParsedStockCsvRow } from '../utils/backup';

export const DEFAULT_PAGE_SIZE = 500;
export const DEFAULT_STOCK_PAGE_SIZE = 500;
export const DEFAULT_HISTORY_PAGE_SIZE = 250;

export type CloudCursorMap = Partial<Record<PaginatedCollection, QueryDocumentSnapshot<DocumentData>>>;

const DATED_COLLECTIONS = new Set<PaginatedCollection>([
  'dailySummaries',
  'returns',
  'purchases',
  'supplierPayments',
  'expenses',
  'cashMovements',
  'creditEntries',
]);

const CREATED_AT_COLLECTIONS = new Set<PaginatedCollection>(['stocktakes', 'auditLogs']);

export class ConcurrencyConflictError extends Error {
  readonly code = 'LIVRET_CONCURRENCY_CONFLICT';
  constructor(message = 'This record was updated in another session. Reload to get the latest version.') {
    super(message);
    this.name = 'ConcurrencyConflictError';
  }
}

function sanitizeFirestoreLocale(raw: unknown): 'en' | 'fr' | 'it' {
  if (raw === 'fr' || raw === 'it' || raw === 'en') return raw;
  return 'en';
}

function sanitizeLocale(raw: unknown): Locale {
  if (raw === 'fr' || raw === 'it' || raw === 'en' || raw === 'ar') return raw;
  return 'en';
}

function sanitizeDateFormat(raw: unknown, locale: Locale): DateFormatOption {
  if (raw === 'DD/MM/YYYY' || raw === 'MM/DD/YYYY' || raw === 'YYYY-MM-DD') return raw;
  return locale === 'en' ? 'YYYY-MM-DD' : 'DD/MM/YYYY';
}

function trimStr(val: string | undefined, max: number): string | undefined {
  if (val === undefined) return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, max);
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export interface EnsureStoreParams {
  storeName?: string;
  ownerName?: string;
  activity?: StoreActivity;
  locale?: Locale;
  currency?: CurrencyCode;
}

export interface UserProfileDoc {
  uid: string;
  storeId: string;
  displayName: string;
  email?: string;
  phoneNumber?: string;
  locale: Locale;
}

function storeIdForUid(uid: string): string {
  return `store_${uid.slice(0, 120)}`;
}

/**
 * Ensures an authenticated user has a `/users/{uid}` profile and owned `/stores/{storeId}` doc.
 * Uses atomic batch write on first sign-in so no orphaned user/store records can exist.
 * New accounts always begin with genuine empty collections.
 */
export async function ensureUserAndStore(
  user: User,
  params?: EnsureStoreParams
): Promise<{ profile: UserProfileDoc; settings: StoreSettings; isNew: boolean }> {
  const userPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const p = userSnap.data();
      const storeId = String(p.storeId);
      const storeSnap = await getDoc(doc(db, 'stores', storeId));
      if (storeSnap.exists()) {
        const s = storeSnap.data();
        if (String(s.ownerUid ?? '') !== user.uid) {
          handleFirestoreError(
            new Error('Store ownership mismatch for authenticated account.'),
            OperationType.GET,
            `stores/${storeId}`
          );
        }
        const safeLocale = sanitizeLocale(s.locale ?? p.locale);
        return {
          isNew: false,
          profile: {
            uid: String(p.uid),
            storeId,
            displayName: String(p.displayName ?? ''),
            email: typeof p.email === 'string' ? p.email : user.email ?? undefined,
            phoneNumber: typeof p.phoneNumber === 'string' ? p.phoneNumber : undefined,
            locale: safeLocale,
          },
          settings: {
            storeId,
            ownerUid: String(s.ownerUid),
            storeName: String(s.storeName),
            ownerName: String(s.ownerName),
            activity: (s.activity as StoreActivity) ?? 'grocery',
            locale: safeLocale,
            currency: (s.currency as CurrencyCode) ?? 'EUR',
            dateFormat: sanitizeDateFormat(s.dateFormat, safeLocale),
            timezone: String(s.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC'),
            expenseCategories:
              Array.isArray(s.expenseCategories) && s.expenseCategories.length > 0
                ? s.expenseCategories.map(String)
                : getDefaultExpenseCategories(safeLocale),
            onboardingCompleted: true,
            isDemoMode: false,
            phoneLinked: Boolean(user.phoneNumber),
            profitEstimation: s.profitEstimation ?? {
              enabled: false,
              openingStockValue: null,
              closingStockValue: null,
            },
            lastLocalSaveAt: tsToIso(s.updatedAt),
          },
        };
      }
    }

    // First-time authenticated user: atomically bootstrap /users/{uid} and /stores/{storeId}
    const storeId = storeIdForUid(user.uid);
    const requestedLocale: Locale = sanitizeLocale(params?.locale);
    const firestoreLocale = sanitizeFirestoreLocale(params?.locale);
    const fallbackOwner =
      requestedLocale === 'fr'
        ? 'Propriétaire'
        : requestedLocale === 'it'
          ? 'Titolare'
          : requestedLocale === 'ar'
            ? 'المالك'
            : 'Owner';
    const fallbackStore =
      requestedLocale === 'fr'
        ? 'Ma boutique'
        : requestedLocale === 'it'
          ? 'Il mio negozio'
          : requestedLocale === 'ar'
            ? 'متجري'
            : 'My shop';

    const displayName =
      trimStr(params?.ownerName, 120) ||
      trimStr(user.displayName ?? undefined, 120) ||
      trimStr(user.email?.split('@')[0], 120) ||
      fallbackOwner;
    const storeName = trimStr(params?.storeName, 120) || fallbackStore;
    const currency: CurrencyCode = params?.currency ?? 'EUR';
    const activity: StoreActivity = params?.activity ?? 'grocery';
    const dateFormat: DateFormatOption = requestedLocale === 'en' ? 'YYYY-MM-DD' : 'DD/MM/YYYY';
    const timezone = (Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC').slice(0, 64);
    const defaultCategories = getDefaultExpenseCategories(requestedLocale);

    const profilePayload: Record<string, unknown> = {
      uid: user.uid,
      storeId,
      displayName,
      locale: firestoreLocale,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (user.email) profilePayload.email = user.email.slice(0, 200);
    if (user.phoneNumber) profilePayload.phoneNumber = user.phoneNumber.slice(0, 32);

    const storePayload = {
      storeId,
      ownerUid: user.uid,
      storeName,
      ownerName: displayName,
      activity,
      locale: firestoreLocale,
      currency,
      dateFormat,
      timezone,
      expenseCategories: defaultCategories,
      profitEstimation: {
        enabled: false,
        openingStockValue: null,
        closingStockValue: null,
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'users', user.uid), profilePayload);
    batch.set(doc(db, 'stores', storeId), storePayload);
    await batch.commit();

    return {
      isNew: true,
      profile: {
        uid: user.uid,
        storeId,
        displayName,
        email: user.email ?? undefined,
        phoneNumber: user.phoneNumber ?? undefined,
        locale: requestedLocale,
      },
      settings: {
        storeId,
        ownerUid: user.uid,
        storeName,
        ownerName: displayName,
        activity,
        locale: requestedLocale,
        currency,
        dateFormat,
        timezone,
        expenseCategories: defaultCategories,
        onboardingCompleted: true,
        isDemoMode: false,
        phoneLinked: Boolean(user.phoneNumber),
        profitEstimation: {
          enabled: false,
          openingStockValue: null,
          closingStockValue: null,
        },
        lastLocalSaveAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export interface CloudStoreLoadResult {
  state: StoreState;
  truncatedCollections: PaginatedCollection[];
  cursors: CloudCursorMap;
}

function buildCollectionQuery(
  storeId: string,
  ownerUid: string,
  colName: PaginatedCollection,
  pageSize: number,
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const constraints: QueryConstraint[] = [where('ownerUid', '==', ownerUid)];
  if (DATED_COLLECTIONS.has(colName)) {
    constraints.push(orderBy('date', 'desc'), orderBy('createdAt', 'desc'), orderBy(documentId(), 'desc'));
  } else if (CREATED_AT_COLLECTIONS.has(colName)) {
    constraints.push(orderBy('createdAt', 'desc'), orderBy(documentId(), 'desc'));
  } else {
    constraints.push(orderBy(documentId(), 'desc'));
  }
  if (cursor) {
    constraints.push(startAfter(cursor));
  }
  // Fetch pageSize + 1 so exact boundary counts (e.g. exactly 500 docs) report hasMore=false.
  constraints.push(limit(pageSize + 1));
  return query(collection(db, 'stores', storeId, colName), ...constraints);
}

function sliceLookahead(
  docs: QueryDocumentSnapshot<DocumentData>[],
  pageSize: number
): { pageDocs: QueryDocumentSnapshot<DocumentData>[]; hasMore: boolean; nextCursor?: QueryDocumentSnapshot<DocumentData> } {
  const hasMore = docs.length > pageSize;
  const pageDocs = hasMore ? docs.slice(0, pageSize) : docs;
  const nextCursor = hasMore && pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : undefined;
  return { pageDocs, hasMore, nextCursor };
}

function mapSaleDoc(d: QueryDocumentSnapshot<DocumentData>): SaleSummary {
  const x = d.data();
  return {
    id: d.id,
    storeId: String(x.storeId),
    ownerUid: String(x.ownerUid),
    kind: 'sale',
    date: String(x.date),
    totalAmount: Number(x.totalAmount),
    hasBreakdown: Boolean(x.hasBreakdown),
    breakdown: {
      cash: Number(x.breakdown?.cash ?? 0),
      card: Number(x.breakdown?.card ?? 0),
      transfer: Number(x.breakdown?.transfer ?? 0),
      credit: Number(x.breakdown?.credit ?? 0),
    },
    note: typeof x.note === 'string' ? x.note : undefined,
    createdBy: String(x.createdBy ?? ''),
    createdAt: tsToIso(x.createdAt),
    updatedAt: tsToIso(x.updatedAt),
  };
}

function mapReturnDoc(d: QueryDocumentSnapshot<DocumentData>): ReturnRecord {
  const x = d.data();
  return {
    id: d.id,
    storeId: String(x.storeId),
    ownerUid: String(x.ownerUid),
    kind: 'return',
    date: String(x.date),
    amount: Number(x.amount),
    refundMethod: x.refundMethod,
    reason: typeof x.reason === 'string' ? x.reason : undefined,
    createdBy: String(x.createdBy ?? ''),
    createdAt: tsToIso(x.createdAt),
    updatedAt: tsToIso(x.updatedAt),
  };
}

function mapPurchaseDoc(d: QueryDocumentSnapshot<DocumentData>): PurchaseRecord {
  const x = d.data();
  return {
    id: d.id,
    storeId: String(x.storeId),
    ownerUid: String(x.ownerUid),
    kind: 'purchase',
    date: String(x.date),
    totalAmount: Number(x.totalAmount),
    paidAmount: Number(x.paidAmount),
    paymentMethod: x.paymentMethod,
    supplier: typeof x.supplier === 'string' ? x.supplier : undefined,
    note: typeof x.note === 'string' ? x.note : undefined,
    createdBy: String(x.createdBy ?? ''),
    createdAt: tsToIso(x.createdAt),
    updatedAt: tsToIso(x.updatedAt),
  };
}

function mapSupplierPaymentDoc(d: QueryDocumentSnapshot<DocumentData>): SupplierPayment {
  const x = d.data();
  return {
    id: d.id,
    storeId: String(x.storeId),
    ownerUid: String(x.ownerUid),
    kind: 'supplier_payment',
    purchaseId: String(x.purchaseId),
    supplierId: typeof x.supplierId === 'string' ? x.supplierId : undefined,
    supplierName: typeof x.supplierName === 'string' ? x.supplierName : undefined,
    date: String(x.date),
    amount: Number(x.amount),
    paymentMethod: x.paymentMethod,
    note: typeof x.note === 'string' ? x.note : undefined,
    createdBy: String(x.createdBy ?? ''),
    createdAt: tsToIso(x.createdAt),
    updatedAt: tsToIso(x.updatedAt),
  };
}

function mapExpenseDoc(d: QueryDocumentSnapshot<DocumentData>): ExpenseRecord {
  const x = d.data();
  return {
    id: d.id,
    storeId: String(x.storeId),
    ownerUid: String(x.ownerUid),
    kind: 'expense',
    date: String(x.date),
    amount: Number(x.amount),
    category: String(x.category),
    paymentMethod: x.paymentMethod,
    isCash: Boolean(x.isCash),
    description: typeof x.description === 'string' ? x.description : undefined,
    createdBy: String(x.createdBy ?? ''),
    createdAt: tsToIso(x.createdAt),
    updatedAt: tsToIso(x.updatedAt),
  };
}

function mapCashDoc(d: QueryDocumentSnapshot<DocumentData>): CashMovement {
  const x = d.data();
  return {
    id: d.id,
    storeId: String(x.storeId),
    ownerUid: String(x.ownerUid),
    kind: 'cash',
    movementType: x.movementType,
    date: String(x.date),
    amount: Number(x.amount),
    expectedAtCount: typeof x.expectedAtCount === 'number' ? x.expectedAtCount : undefined,
    note: typeof x.note === 'string' ? x.note : undefined,
    createdBy: String(x.createdBy ?? ''),
    createdAt: tsToIso(x.createdAt),
    updatedAt: tsToIso(x.updatedAt),
  };
}

function mapStockItemDoc(d: QueryDocumentSnapshot<DocumentData>): StockItem {
  const x = d.data();
  return {
    id: d.id,
    storeId: String(x.storeId),
    name: String(x.name),
    category: String(x.category),
    unit: String(x.unit),
    lastCountedQty: Number(x.lastCountedQty),
    lastCountDate: String(x.lastCountDate),
    minThreshold: Number(x.minThreshold),
    unitCost: typeof x.unitCost === 'number' ? x.unitCost : undefined,
    note: typeof x.note === 'string' ? x.note : undefined,
    updatedAt: tsToIso(x.updatedAt),
  };
}

function mapStocktakeDoc(d: QueryDocumentSnapshot<DocumentData>): StocktakeEntry {
  const x = d.data();
  return {
    id: d.id,
    storeId: String(x.storeId),
    itemId: String(x.itemId),
    itemName: String(x.itemName),
    date: String(x.date),
    previousQty: Number(x.previousQty),
    countedQty: Number(x.countedQty),
    unit: String(x.unit),
    note: typeof x.note === 'string' ? x.note : undefined,
    createdBy: String(x.createdBy ?? ''),
    createdAt: tsToIso(x.createdAt),
  };
}

function mapPeriodSnapshotDoc(d: QueryDocumentSnapshot<DocumentData>): PeriodEstimationSnapshot {
  const x = d.data();
  return {
    id: d.id,
    storeId: String(x.storeId),
    ownerUid: String(x.ownerUid),
    start: String(x.start),
    end: String(x.end),
    openingStockValue: Number(x.openingStockValue),
    closingStockValue: Number(x.closingStockValue),
    updatedAt: tsToIso(x.updatedAt),
  };
}

function mapCustomerDoc(d: QueryDocumentSnapshot<DocumentData>): Customer {
  const x = d.data();
  return {
    id: d.id,
    storeId: String(x.storeId),
    ownerUid: String(x.ownerUid),
    name: String(x.name),
    phone: typeof x.phone === 'string' ? x.phone : undefined,
    note: typeof x.note === 'string' ? x.note : undefined,
    status: x.status === 'archived' ? 'archived' : 'active',
    createdBy: String(x.createdBy ?? ''),
    createdAt: tsToIso(x.createdAt),
    updatedAt: tsToIso(x.updatedAt),
  };
}

function mapCreditEntryDoc(d: QueryDocumentSnapshot<DocumentData>): CreditEntry {
  const x = d.data();
  return {
    id: d.id,
    storeId: String(x.storeId),
    ownerUid: String(x.ownerUid),
    customerId: String(x.customerId),
    kind: x.kind === 'repayment' ? 'repayment' : 'credit_given',
    date: String(x.date),
    amount: Number(x.amount),
    paymentMethod:
      x.paymentMethod === 'cash' || x.paymentMethod === 'card' || x.paymentMethod === 'transfer'
        ? x.paymentMethod
        : undefined,
    note: typeof x.note === 'string' ? x.note : undefined,
    createdBy: String(x.createdBy ?? ''),
    createdAt: tsToIso(x.createdAt),
    updatedAt: tsToIso(x.updatedAt),
  };
}

function mapSupplierDoc(d: QueryDocumentSnapshot<DocumentData>): Supplier {
  const x = d.data();
  return {
    id: d.id,
    storeId: String(x.storeId),
    ownerUid: String(x.ownerUid),
    name: String(x.name),
    phone: typeof x.phone === 'string' ? x.phone : undefined,
    note: typeof x.note === 'string' ? x.note : undefined,
    status: x.status === 'archived' ? 'archived' : 'active',
    createdBy: String(x.createdBy ?? ''),
    createdAt: tsToIso(x.createdAt),
    updatedAt: tsToIso(x.updatedAt),
  };
}

function mapAuditDoc(d: QueryDocumentSnapshot<DocumentData>): AuditLog {
  const x = d.data();
  return {
    id: d.id,
    storeId: String(x.storeId),
    entityType: x.entityType as AuditEntityType,
    entityId: String(x.entityId),
    action: x.action as AuditAction,
    summary: String(x.summary),
    before: typeof x.before === 'string' ? x.before : undefined,
    after: typeof x.after === 'string' ? x.after : undefined,
    reason: typeof x.reason === 'string' ? x.reason : undefined,
    actor: String(x.actor ?? ''),
    timestamp: tsToIso(x.createdAt),
  };
}

export async function loadCloudStoreState(
  storeId: string,
  ownerUid: string,
  settings: StoreSettings
): Promise<StoreState> {
  const { state } = await loadCloudStoreStateWithMeta(storeId, ownerUid, settings);
  return state;
}

/**
 * Loads the initial page of each owner-scoped collection in parallel using deterministic
 * cursor-based ordering (`date DESC, createdAt DESC, __name__ DESC`) and `limit + 1` lookahead.
 * Exposes exact `hasMore` status via `truncatedCollections` and Firestore cursors via `cursors`.
 */
async function fetchListDocs(
  storeId: string,
  ownerUid: string,
  colName: PaginatedCollection,
  pageSize: number,
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const path = `stores/${storeId}/${colName}`;
  try {
    return await getDocs(buildCollectionQuery(storeId, ownerUid, colName, pageSize, cursor));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadCloudStoreStateWithMeta(
  storeId: string,
  ownerUid: string,
  settings: StoreSettings
): Promise<CloudStoreLoadResult> {
  const [
    salesSnap,
    returnsSnap,
    purchasesSnap,
    supplierPaymentsSnap,
    expensesSnap,
    cashSnap,
    stockItemsSnap,
    stocktakesSnap,
    periodSnapshotsSnap,
    customersSnap,
    creditEntriesSnap,
    suppliersSnap,
    auditSnap,
  ] = await Promise.all([
    fetchListDocs(storeId, ownerUid, 'dailySummaries', DEFAULT_PAGE_SIZE),
    fetchListDocs(storeId, ownerUid, 'returns', DEFAULT_PAGE_SIZE),
    fetchListDocs(storeId, ownerUid, 'purchases', DEFAULT_PAGE_SIZE),
    fetchListDocs(storeId, ownerUid, 'supplierPayments', DEFAULT_PAGE_SIZE),
    fetchListDocs(storeId, ownerUid, 'expenses', DEFAULT_PAGE_SIZE),
    fetchListDocs(storeId, ownerUid, 'cashMovements', DEFAULT_PAGE_SIZE),
    fetchListDocs(storeId, ownerUid, 'stockItems', DEFAULT_STOCK_PAGE_SIZE),
    fetchListDocs(storeId, ownerUid, 'stocktakes', DEFAULT_HISTORY_PAGE_SIZE),
    fetchListDocs(storeId, ownerUid, 'periodSnapshots', DEFAULT_HISTORY_PAGE_SIZE),
    fetchListDocs(storeId, ownerUid, 'customers', DEFAULT_STOCK_PAGE_SIZE),
    fetchListDocs(storeId, ownerUid, 'creditEntries', DEFAULT_PAGE_SIZE),
    fetchListDocs(storeId, ownerUid, 'suppliers', DEFAULT_STOCK_PAGE_SIZE),
    fetchListDocs(storeId, ownerUid, 'auditLogs', DEFAULT_HISTORY_PAGE_SIZE),
  ]);

  try {

    const truncatedCollections: PaginatedCollection[] = [];
    const cursors: CloudCursorMap = {};

    const track = (col: PaginatedCollection, docs: QueryDocumentSnapshot<DocumentData>[], size: number) => {
      const sliced = sliceLookahead(docs, size);
      if (sliced.hasMore && sliced.nextCursor) {
        truncatedCollections.push(col);
        cursors[col] = sliced.nextCursor;
      }
      return sliced.pageDocs;
    };

    const sales = track('dailySummaries', salesSnap.docs, DEFAULT_PAGE_SIZE).map(mapSaleDoc);
    const returns = track('returns', returnsSnap.docs, DEFAULT_PAGE_SIZE).map(mapReturnDoc);
    const purchases = track('purchases', purchasesSnap.docs, DEFAULT_PAGE_SIZE).map(mapPurchaseDoc);
    const supplierPayments = track('supplierPayments', supplierPaymentsSnap.docs, DEFAULT_PAGE_SIZE).map(
      mapSupplierPaymentDoc
    );
    const expenses = track('expenses', expensesSnap.docs, DEFAULT_PAGE_SIZE).map(mapExpenseDoc);
    const cashMovements = track('cashMovements', cashSnap.docs, DEFAULT_PAGE_SIZE).map(mapCashDoc);
    const stockItems = track('stockItems', stockItemsSnap.docs, DEFAULT_STOCK_PAGE_SIZE).map(mapStockItemDoc);
    const stocktakes = track('stocktakes', stocktakesSnap.docs, DEFAULT_HISTORY_PAGE_SIZE)
      .map(mapStocktakeDoc)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const periodSnapshots = track('periodSnapshots', periodSnapshotsSnap.docs, DEFAULT_HISTORY_PAGE_SIZE).map(
      mapPeriodSnapshotDoc
    );
    const customers = track('customers', customersSnap.docs, DEFAULT_STOCK_PAGE_SIZE).map(mapCustomerDoc);
    const creditEntries = track('creditEntries', creditEntriesSnap.docs, DEFAULT_PAGE_SIZE).map(
      mapCreditEntryDoc
    );
    const suppliers = track('suppliers', suppliersSnap.docs, DEFAULT_STOCK_PAGE_SIZE).map(mapSupplierDoc);
    const auditLogs = track('auditLogs', auditSnap.docs, DEFAULT_HISTORY_PAGE_SIZE)
      .map(mapAuditDoc)
      .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));

    return {
      state: {
        settings,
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
        auditLogs,
      },
      truncatedCollections,
      cursors,
    };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('{') && error.message.includes('"operationType"')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.LIST, `stores/${storeId}`);
  }
}

/**
 * Fetches the next page of older records for every collection that still has a cursor,
 * deduplicating by document ID so concurrent writes/deletes never duplicate or corrupt totals.
 */
export async function loadOlderCloudRecords(params: {
  storeId: string;
  ownerUid: string;
  currentState: StoreState;
  cursors: CloudCursorMap;
  collections?: PaginatedCollection[];
  pageSize?: number;
}): Promise<CloudStoreLoadResult> {
  const { storeId, ownerUid, currentState, cursors } = params;
  const targets = (params.collections ?? (Object.keys(cursors) as PaginatedCollection[])).filter(
    (c) => Boolean(cursors[c])
  );
  if (targets.length === 0) {
    return { state: currentState, truncatedCollections: [], cursors: {} };
  }

  const nextState: StoreState = {
    ...currentState,
    sales: [...currentState.sales],
    returns: [...currentState.returns],
    purchases: [...currentState.purchases],
    supplierPayments: [...(currentState.supplierPayments ?? [])],
    expenses: [...currentState.expenses],
    cashMovements: [...currentState.cashMovements],
    stockItems: [...currentState.stockItems],
    stocktakes: [...currentState.stocktakes],
    periodSnapshots: [...(currentState.periodSnapshots ?? [])],
    customers: [...(currentState.customers ?? [])],
    creditEntries: [...(currentState.creditEntries ?? [])],
    suppliers: [...(currentState.suppliers ?? [])],
    auditLogs: [...currentState.auditLogs],
  };

  const nextCursors: CloudCursorMap = { ...cursors };
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE;

  try {
    await Promise.all(
      targets.map(async (col) => {
        const cursor = cursors[col];
        if (!cursor) return;
        const snap = await fetchListDocs(storeId, ownerUid, col, pageSize, cursor);
        const sliced = sliceLookahead(snap.docs, pageSize);
        if (sliced.hasMore && sliced.nextCursor) {
          nextCursors[col] = sliced.nextCursor;
        } else {
          delete nextCursors[col];
        }

        switch (col) {
          case 'dailySummaries':
            nextState.sales = mergeUniqueById(nextState.sales, sliced.pageDocs.map(mapSaleDoc));
            break;
          case 'returns':
            nextState.returns = mergeUniqueById(nextState.returns, sliced.pageDocs.map(mapReturnDoc));
            break;
          case 'purchases':
            nextState.purchases = mergeUniqueById(nextState.purchases, sliced.pageDocs.map(mapPurchaseDoc));
            break;
          case 'supplierPayments':
            nextState.supplierPayments = mergeUniqueById(
              nextState.supplierPayments ?? [],
              sliced.pageDocs.map(mapSupplierPaymentDoc)
            );
            break;
          case 'expenses':
            nextState.expenses = mergeUniqueById(nextState.expenses, sliced.pageDocs.map(mapExpenseDoc));
            break;
          case 'cashMovements':
            nextState.cashMovements = mergeUniqueById(
              nextState.cashMovements,
              sliced.pageDocs.map(mapCashDoc)
            );
            break;
          case 'stockItems':
            nextState.stockItems = mergeUniqueById(
              nextState.stockItems,
              sliced.pageDocs.map(mapStockItemDoc),
              false
            );
            break;
          case 'stocktakes':
            nextState.stocktakes = mergeUniqueById(
              nextState.stocktakes,
              sliced.pageDocs.map(mapStocktakeDoc)
            );
            break;
          case 'periodSnapshots':
            nextState.periodSnapshots = mergeUniqueById(
              nextState.periodSnapshots ?? [],
              sliced.pageDocs.map(mapPeriodSnapshotDoc),
              false
            );
            break;
          case 'customers':
            nextState.customers = mergeUniqueById(
              nextState.customers ?? [],
              sliced.pageDocs.map(mapCustomerDoc),
              false
            );
            break;
          case 'creditEntries':
            nextState.creditEntries = mergeUniqueById(
              nextState.creditEntries ?? [],
              sliced.pageDocs.map(mapCreditEntryDoc)
            );
            break;
          case 'suppliers':
            nextState.suppliers = mergeUniqueById(
              nextState.suppliers ?? [],
              sliced.pageDocs.map(mapSupplierDoc),
              false
            );
            break;
          case 'auditLogs': {
            const byId = new Map<string, AuditLog>();
            for (const a of nextState.auditLogs) byId.set(a.id, a);
            for (const a of sliced.pageDocs.map(mapAuditDoc)) byId.set(a.id, a);
            nextState.auditLogs = Array.from(byId.values()).sort((a, b) =>
              a.timestamp < b.timestamp ? 1 : -1
            );
            break;
          }
        }
      })
    );

    return {
      state: nextState,
      truncatedCollections: Object.keys(nextCursors) as PaginatedCollection[],
      cursors: nextCursors,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `stores/${storeId}`);
  }
}

function buildAuditDoc(
  storeId: string,
  ownerUid: string,
  actor: string,
  entityType: AuditEntityType,
  entityId: string,
  action: AuditAction,
  summary: string,
  before?: string,
  after?: string,
  reason?: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    storeId,
    ownerUid,
    entityType,
    entityId: entityId.slice(0, 128),
    action,
    summary: summary.slice(0, 240),
    actor: actor.slice(0, 120),
    createdAt: serverTimestamp(),
  };
  const b = trimStr(before, 400);
  const a = trimStr(after, 400);
  const r = trimStr(reason, 300);
  if (b) payload.before = b;
  if (a) payload.after = a;
  if (r) payload.reason = r;
  return payload;
}

/**
 * Saves or updates a ledger record atomically alongside its audit log entry.
 * On updates, uses a Firestore transaction with optional optimistic concurrency check
 * on `updatedAt` so simultaneous edits from two devices never silently overwrite each other.
 * Returns the authoritative server `updatedAt` ISO string so subsequent edits stay in sync.
 */
export async function cloudSaveRecord(params: {
  storeId: string;
  ownerUid: string;
  actor: string;
  collectionName:
    | 'dailySummaries'
    | 'returns'
    | 'purchases'
    | 'supplierPayments'
    | 'expenses'
    | 'cashMovements'
    | 'customers'
    | 'creditEntries'
    | 'suppliers';
  docId: string;
  isUpdate: boolean;
  expectedUpdatedAt?: string;
  data: Record<string, unknown>;
  audit: {
    entityType: AuditEntityType;
    summary: string;
    before?: string;
    after?: string;
    reason?: string;
  };
}): Promise<{ updatedAt: string; auditLog: AuditLog }> {
  const path = `stores/${params.storeId}/${params.collectionName}/${params.docId}`;
  const ref = doc(db, 'stores', params.storeId, params.collectionName, params.docId);
  const auditId = generateId('aud');
  const audRef = doc(db, 'stores', params.storeId, 'auditLogs', auditId);
  const action: AuditAction = params.isUpdate ? 'update' : 'create';
  const auditPayload = buildAuditDoc(
    params.storeId,
    params.ownerUid,
    params.actor,
    params.audit.entityType,
    params.docId,
    action,
    params.audit.summary,
    params.audit.before,
    params.audit.after,
    params.audit.reason
  );

  try {
    if (params.isUpdate) {
      const updatePayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      for (const [k, v] of Object.entries(params.data)) {
        updatePayload[k] = v === undefined ? deleteField() : v;
      }
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) {
          throw new ConcurrencyConflictError('This record no longer exists or was deleted in another session.');
        }
        if (params.expectedUpdatedAt) {
          const currentIso = tsToIso(snap.data()?.updatedAt);
          if (currentIso !== params.expectedUpdatedAt) {
            throw new ConcurrencyConflictError();
          }
        }
        tx.update(ref, updatePayload);
        tx.set(audRef, auditPayload);
      });
    } else {
      const createPayload: Record<string, unknown> = {
        storeId: params.storeId,
        ownerUid: params.ownerUid,
        createdBy: params.actor.slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      for (const [k, v] of Object.entries(params.data)) {
        if (v !== undefined) createPayload[k] = v;
      }
      const batch = writeBatch(db);
      batch.set(ref, createPayload);
      batch.set(audRef, auditPayload);
      await batch.commit();
    }

    // Read back the authoritative serverTimestamp once so subsequent in-session edits match it.
    const freshSnap = await getDoc(ref);
    const updatedAt = freshSnap.exists() ? tsToIso(freshSnap.data()?.updatedAt) : new Date().toISOString();
    return {
      updatedAt,
      auditLog: {
        id: auditId,
        storeId: params.storeId,
        entityType: params.audit.entityType,
        entityId: params.docId.slice(0, 128),
        action,
        summary: params.audit.summary.slice(0, 240),
        before: trimStr(params.audit.before, 400),
        after: trimStr(params.audit.after, 400),
        reason: trimStr(params.audit.reason, 300),
        actor: params.actor.slice(0, 120),
        timestamp: updatedAt,
      },
    };
  } catch (error) {
    if (error instanceof ConcurrencyConflictError) {
      throw error;
    }
    handleFirestoreError(
      error,
      params.isUpdate ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function cloudDeleteRecord(params: {
  storeId: string;
  ownerUid: string;
  actor: string;
  collectionName:
    | 'dailySummaries'
    | 'returns'
    | 'purchases'
    | 'supplierPayments'
    | 'expenses'
    | 'cashMovements'
    | 'stockItems'
    | 'periodSnapshots'
    | 'customers'
    | 'creditEntries'
    | 'suppliers';
  docId: string;
  entityType: AuditEntityType;
  summary: string;
  before?: string;
}): Promise<{ auditLog: AuditLog }> {
  const path = `stores/${params.storeId}/${params.collectionName}/${params.docId}`;
  const auditId = generateId('aud');
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'stores', params.storeId, params.collectionName, params.docId));
    batch.set(
      doc(db, 'stores', params.storeId, 'auditLogs', auditId),
      buildAuditDoc(
        params.storeId,
        params.ownerUid,
        params.actor,
        params.entityType,
        params.docId,
        'delete',
        params.summary,
        params.before,
        'Deleted'
      )
    );
    await batch.commit();
    return {
      auditLog: {
        id: auditId,
        storeId: params.storeId,
        entityType: params.entityType,
        entityId: params.docId.slice(0, 128),
        action: 'delete',
        summary: params.summary.slice(0, 240),
        before: trimStr(params.before, 400),
        after: 'Deleted',
        actor: params.actor.slice(0, 120),
        timestamp: new Date().toISOString(),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudSaveStockItem(params: {
  storeId: string;
  ownerUid: string;
  actor: string;
  itemId: string;
  isUpdate: boolean;
  expectedUpdatedAt?: string;
  item: {
    name: string;
    category: string;
    unit: string;
    lastCountedQty: number;
    lastCountDate: string;
    minThreshold: number;
    unitCost?: number;
    note?: string;
  };
  before?: string;
}): Promise<{ updatedAt: string; auditLog: AuditLog }> {
  const path = `stores/${params.storeId}/stockItems/${params.itemId}`;
  const ref = doc(db, 'stores', params.storeId, 'stockItems', params.itemId);
  const auditId = generateId('aud');
  const audRef = doc(db, 'stores', params.storeId, 'auditLogs', auditId);
  const action: AuditAction = params.isUpdate ? 'update' : 'create';
  const summary = params.isUpdate
    ? `Item updated — ${params.item.name}`
    : `Item added — ${params.item.name}`;
  const after = `${params.item.lastCountedQty} ${params.item.unit}`;

  try {
    const payload: Record<string, unknown> = {
      name: params.item.name.trim().slice(0, 140),
      category: (params.item.category.trim() || 'Other').slice(0, 80),
      unit: (params.item.unit.trim() || 'units').slice(0, 40),
      lastCountedQty: params.item.lastCountedQty,
      lastCountDate: params.item.lastCountDate,
      minThreshold: params.item.minThreshold,
      updatedAt: serverTimestamp(),
    };
    if (params.item.unitCost !== undefined && Number.isFinite(params.item.unitCost)) {
      payload.unitCost = params.item.unitCost;
    } else if (params.isUpdate) {
      payload.unitCost = deleteField();
    }
    const cleanNote = trimStr(params.item.note, 300);
    if (cleanNote) {
      payload.note = cleanNote;
    } else if (params.isUpdate) {
      payload.note = deleteField();
    }

    const auditDoc = buildAuditDoc(
      params.storeId,
      params.ownerUid,
      params.actor,
      'stock_item',
      params.itemId,
      action,
      summary,
      params.before,
      after
    );

    if (params.isUpdate) {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) {
          throw new ConcurrencyConflictError('This item was deleted in another session.');
        }
        if (params.expectedUpdatedAt) {
          const currentIso = tsToIso(snap.data()?.updatedAt);
          if (currentIso !== params.expectedUpdatedAt) {
            throw new ConcurrencyConflictError();
          }
        }
        tx.update(ref, payload);
        tx.set(audRef, auditDoc);
      });
    } else {
      const batch = writeBatch(db);
      batch.set(ref, {
        ...payload,
        storeId: params.storeId,
        ownerUid: params.ownerUid,
        createdAt: serverTimestamp(),
      });
      batch.set(audRef, auditDoc);
      await batch.commit();
    }

    const freshSnap = await getDoc(ref);
    const updatedAt = freshSnap.exists() ? tsToIso(freshSnap.data()?.updatedAt) : new Date().toISOString();
    return {
      updatedAt,
      auditLog: {
        id: auditId,
        storeId: params.storeId,
        entityType: 'stock_item',
        entityId: params.itemId.slice(0, 128),
        action,
        summary: summary.slice(0, 240),
        before: trimStr(params.before, 400),
        after: trimStr(after, 400),
        actor: params.actor.slice(0, 120),
        timestamp: updatedAt,
      },
    };
  } catch (error) {
    if (error instanceof ConcurrencyConflictError) {
      throw error;
    }
    handleFirestoreError(
      error,
      params.isUpdate ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function cloudRecordStocktake(params: {
  storeId: string;
  ownerUid: string;
  actor: string;
  item: StockItem;
  countedQty: number;
  date: string;
  note?: string;
  expectedUpdatedAt?: string;
}): Promise<{ stocktakeId: string; previousQty: number; updatedAt: string; auditLog: AuditLog }> {
  const stocktakeId = generateId('stkt');
  const auditId = generateId('aud');
  const path = `stores/${params.storeId}/stocktakes/${stocktakeId}`;
  const itemRef = doc(db, 'stores', params.storeId, 'stockItems', params.item.id);
  const stocktakeRef = doc(db, 'stores', params.storeId, 'stocktakes', stocktakeId);
  const auditRef = doc(db, 'stores', params.storeId, 'auditLogs', auditId);

  try {
    const cleanNote = trimStr(params.note, 300);
    let authoritativePreviousQty = params.item.lastCountedQty;
    let authoritativeName = params.item.name.slice(0, 140);
    let authoritativeUnit = params.item.unit.slice(0, 40);

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(itemRef);
      if (!snap.exists()) {
        throw new ConcurrencyConflictError('This item was deleted in another session.');
      }
      const data = snap.data();
      if (params.expectedUpdatedAt) {
        const currentIso = tsToIso(data?.updatedAt);
        if (currentIso !== params.expectedUpdatedAt) {
          throw new ConcurrencyConflictError();
        }
      }
      authoritativePreviousQty = Number(data?.lastCountedQty ?? params.item.lastCountedQty);
      authoritativeName = String(data?.name ?? params.item.name).slice(0, 140);
      authoritativeUnit = String(data?.unit ?? params.item.unit).slice(0, 40);

      const stPayload: Record<string, unknown> = {
        storeId: params.storeId,
        ownerUid: params.ownerUid,
        itemId: params.item.id,
        itemName: authoritativeName,
        date: params.date,
        previousQty: authoritativePreviousQty,
        countedQty: params.countedQty,
        unit: authoritativeUnit,
        createdBy: params.actor.slice(0, 120),
        createdAt: serverTimestamp(),
      };
      if (cleanNote) stPayload.note = cleanNote;

      tx.update(itemRef, {
        lastCountedQty: params.countedQty,
        lastCountDate: params.date,
        updatedAt: serverTimestamp(),
      });
      tx.set(stocktakeRef, stPayload);
      tx.set(
        auditRef,
        buildAuditDoc(
          params.storeId,
          params.ownerUid,
          params.actor,
          'stocktake',
          stocktakeId,
          'create',
          `Periodic stocktake — ${authoritativeName}`,
          `${authoritativePreviousQty} ${authoritativeUnit}`,
          `${params.countedQty} ${authoritativeUnit}`,
          cleanNote
        )
      );
    });

    const freshSnap = await getDoc(itemRef);
    const updatedAt = freshSnap.exists() ? tsToIso(freshSnap.data()?.updatedAt) : new Date().toISOString();
    return {
      stocktakeId,
      previousQty: authoritativePreviousQty,
      updatedAt,
      auditLog: {
        id: auditId,
        storeId: params.storeId,
        entityType: 'stocktake',
        entityId: stocktakeId.slice(0, 128),
        action: 'create',
        summary: `Periodic stocktake — ${authoritativeName}`.slice(0, 240),
        before: `${authoritativePreviousQty} ${authoritativeUnit}`,
        after: `${params.countedQty} ${authoritativeUnit}`,
        reason: cleanNote,
        actor: params.actor.slice(0, 120),
        timestamp: updatedAt,
      },
    };
  } catch (error) {
    if (error instanceof ConcurrencyConflictError) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cloudUpdateStoreSettings(
  storeId: string,
  ownerUid: string,
  partial: Partial<StoreSettings>
): Promise<void> {
  const path = `stores/${storeId}`;
  try {
    const allowed: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (partial.storeName !== undefined) allowed.storeName = partial.storeName.trim().slice(0, 120);
    if (partial.ownerName !== undefined) allowed.ownerName = partial.ownerName.trim().slice(0, 120);
    if (partial.activity !== undefined) allowed.activity = partial.activity;
    const canSyncLocale =
      partial.locale !== undefined &&
      (partial.locale === 'en' || partial.locale === 'fr' || partial.locale === 'it');
    if (canSyncLocale) allowed.locale = sanitizeFirestoreLocale(partial.locale);
    if (partial.currency !== undefined) allowed.currency = partial.currency;
    if (partial.dateFormat !== undefined) allowed.dateFormat = partial.dateFormat;
    if (partial.timezone !== undefined) allowed.timezone = partial.timezone.slice(0, 64);
    if (partial.expenseCategories !== undefined) {
      const seen = new Set<string>();
      const cleaned: string[] = [];
      for (const raw of partial.expenseCategories) {
        const s = String(raw).trim().slice(0, 80);
        if (!s) continue;
        const key = s.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        cleaned.push(s);
        if (cleaned.length >= 25) break;
      }
      if (cleaned.length > 0) {
        allowed.expenseCategories = cleaned;
      }
    }
    if (partial.profitEstimation !== undefined) {
      allowed.profitEstimation = partial.profitEstimation;
    }

    const batch = writeBatch(db);
    batch.update(doc(db, 'stores', storeId), allowed);
    if (partial.ownerName !== undefined || canSyncLocale) {
      const userUpdate: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (partial.ownerName !== undefined) {
        userUpdate.displayName = partial.ownerName.trim().slice(0, 120);
      }
      if (canSyncLocale) {
        userUpdate.locale = sanitizeFirestoreLocale(partial.locale);
      }
      batch.update(doc(db, 'users', ownerUid), userUpdate);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudSavePeriodSnapshot(params: {
  storeId: string;
  ownerUid: string;
  actor: string;
  snapshotId: string;
  start: string;
  end: string;
  openingStockValue: number;
  closingStockValue: number;
  exists: boolean;
}): Promise<{ snapshot: PeriodEstimationSnapshot; auditLog: AuditLog }> {
  const path = `stores/${params.storeId}/periodSnapshots/${params.snapshotId}`;
  const ref = doc(db, 'stores', params.storeId, 'periodSnapshots', params.snapshotId);
  const auditId = generateId('aud');
  const audRef = doc(db, 'stores', params.storeId, 'auditLogs', auditId);
  const action: AuditAction = params.exists ? 'update' : 'create';

  try {
    const batch = writeBatch(db);
    if (params.exists) {
      batch.update(ref, {
        openingStockValue: params.openingStockValue,
        closingStockValue: params.closingStockValue,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(ref, {
        id: params.snapshotId,
        storeId: params.storeId,
        ownerUid: params.ownerUid,
        start: params.start,
        end: params.end,
        openingStockValue: params.openingStockValue,
        closingStockValue: params.closingStockValue,
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(
      audRef,
      buildAuditDoc(
        params.storeId,
        params.ownerUid,
        params.actor,
        'period_snapshot',
        params.snapshotId,
        action,
        `Stock valuation (${params.start}–${params.end})`,
        undefined,
        `${params.openingStockValue} -> ${params.closingStockValue}`
      )
    );
    await batch.commit();
    const now = new Date().toISOString();
    return {
      snapshot: {
        id: params.snapshotId,
        storeId: params.storeId,
        ownerUid: params.ownerUid,
        start: params.start,
        end: params.end,
        openingStockValue: params.openingStockValue,
        closingStockValue: params.closingStockValue,
        updatedAt: now,
      },
      auditLog: {
        id: auditId,
        storeId: params.storeId,
        entityType: 'period_snapshot',
        entityId: params.snapshotId,
        action,
        summary: `Stock valuation (${params.start}–${params.end})`.slice(0, 240),
        after: `${params.openingStockValue} -> ${params.closingStockValue}`,
        actor: params.actor.slice(0, 120),
        timestamp: now,
      },
    };
  } catch (error) {
    handleFirestoreError(
      error,
      params.exists ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

const MAX_SAFE_REAUTH_AGE_MS = 4.5 * 60 * 1000;

export interface AccountDeletionResult {
  authDeleted: boolean;
  dataDeleted: boolean;
  requiresRecentLogin: boolean;
  failedStep?: 'reauth' | 'subcollections' | 'store' | 'user_profile' | 'auth';
}

function isSessionFreshForDeletion(user: User): boolean {
  const raw = user.metadata?.lastSignInTime;
  if (!raw) return false;
  const signedInAt = Date.parse(raw);
  if (!Number.isFinite(signedInAt)) return false;
  return Date.now() - signedInAt <= MAX_SAFE_REAUTH_AGE_MS;
}

/**
 * Safely deletes only the authenticated owner's store subcollections, store doc, user profile doc,
 * and Firebase Auth account.
 *
 * Safety guarantees:
 * 1. Verifies session freshness BEFORE deleting any Firestore document so stale sessions
 *    never lose shop data before hitting `auth/requires-recent-login`.
 * 2. Deletes subcollections scoped strictly to `ownerUid == user.uid` in chunks of 400.
 * 3. Deletes `users/{uid}` last (immediately before `deleteUser`), preserving the `storeId`
 *    pointer for safe retry if a transient network error interrupts cleanup.
 * 4. Leaves `/authorizedUsers/{emailKey}` untouched (managed separately by the app owner).
 */
export async function cloudDeleteAccountAndData(
  user: User,
  storeId: string
): Promise<AccountDeletionResult> {
  if (!isSessionFreshForDeletion(user)) {
    return {
      authDeleted: false,
      dataDeleted: false,
      requiresRecentLogin: true,
      failedStep: 'reauth',
    };
  }

  const subcollections = [
    'dailySummaries',
    'returns',
    'purchases',
    'supplierPayments',
    'expenses',
    'cashMovements',
    'stockItems',
    'stocktakes',
    'periodSnapshots',
    'creditEntries',
    'customers',
    'suppliers',
    'auditLogs',
  ];

  let activeStep: AccountDeletionResult['failedStep'] = 'subcollections';
  try {
    for (const col of subcollections) {
      while (true) {
        const snap = await getDocs(
          query(collection(db, 'stores', storeId, col), where('ownerUid', '==', user.uid), limit(400))
        );
        if (snap.empty) break;
        const batch = writeBatch(db);
        snap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
        if (snap.docs.length < 400) break;
      }
    }

    activeStep = 'store';
    const storeRef = doc(db, 'stores', storeId);
    const storeSnap = await getDoc(storeRef);
    if (storeSnap.exists()) {
      await deleteDoc(storeRef);
    }

    activeStep = 'user_profile';
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      await deleteDoc(userRef);
    }

    activeStep = 'auth';
    try {
      await deleteUser(user);
      return { authDeleted: true, dataDeleted: true, requiresRecentLogin: false };
    } catch (authErr) {
      const code = (authErr as { code?: string })?.code;
      if (code === 'auth/requires-recent-login') {
        return {
          authDeleted: false,
          dataDeleted: true,
          requiresRecentLogin: true,
          failedStep: 'auth',
        };
      }
      throw authErr;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stores/${storeId}#${activeStep}`);
  }
}

export interface BackupRestoreExistingIds {
  sales: Set<string>;
  returns: Set<string>;
  purchases: Set<string>;
  supplierPayments: Set<string>;
  expenses: Set<string>;
  cashMovements: Set<string>;
  stockItems: Set<string>;
  stocktakes: Set<string>;
  periodSnapshots: Set<string>;
  customers: Set<string>;
  creditEntries: Set<string>;
  suppliers: Set<string>;
}

export interface CloudRestoreResult {
  written: number;
  skipped: number;
  skippedOrphans: number;
}

const MAX_BATCH_OPS = 350;

interface PendingWrite {
  ref: ReturnType<typeof doc>;
  kind: 'set' | 'update';
  data: Record<string, unknown>;
}

async function commitPendingWrites(writes: PendingWrite[]): Promise<void> {
  for (let i = 0; i < writes.length; i += MAX_BATCH_OPS) {
    const chunk = writes.slice(i, i + MAX_BATCH_OPS);
    const batch = writeBatch(db);
    for (const op of chunk) {
      if (op.kind === 'set') {
        batch.set(op.ref, op.data);
      } else {
        batch.update(op.ref, op.data);
      }
    }
    await batch.commit();
  }
}

function cleanOptionalFields(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function buildUpdateWithDeletes(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { updatedAt: serverTimestamp() };
  for (const [k, v] of Object.entries(obj)) {
    out[k] = v === undefined ? deleteField() : v;
  }
  return out;
}

/**
 * Restores a validated backup payload scoped strictly to the authenticated owner.
 * Writes parent collections before child collections so Firestore `exists()` rules pass.
 */
export async function cloudRestoreBackup(params: {
  storeId: string;
  ownerUid: string;
  actor: string;
  payload: LivretBackupPayload;
  existingIds: BackupRestoreExistingIds;
  mode: 'skip_duplicates' | 'replace_matching';
}): Promise<CloudRestoreResult> {
  const { storeId, ownerUid, actor, payload, existingIds, mode } = params;
  const safeActor = (actor || 'Owner').slice(0, 120);
  let written = 0;
  let skipped = 0;
  let skippedOrphans = 0;

  const wave1: PendingWrite[] = [];
  const wave2: PendingWrite[] = [];

  const availablePurchaseIds = new Set<string>(existingIds.purchases);
  const availableCustomerIds = new Set<string>(existingIds.customers);

  // Customers (parent of creditEntries)
  for (const item of payload.customers) {
    availableCustomerIds.add(item.id);
    const exists = existingIds.customers.has(item.id);
    if (exists && mode === 'skip_duplicates') {
      skipped += 1;
      continue;
    }
    const ref = doc(db, 'stores', storeId, 'customers', item.id);
    if (exists) {
      wave1.push({
        ref,
        kind: 'update',
        data: buildUpdateWithDeletes({
          name: item.name.slice(0, 140),
          phone: item.phone?.slice(0, 40),
          note: item.note?.slice(0, 300),
          status: item.status,
        }),
      });
    } else {
      wave1.push({
        ref,
        kind: 'set',
        data: cleanOptionalFields({
          storeId,
          ownerUid,
          name: item.name.slice(0, 140),
          phone: item.phone?.slice(0, 40),
          note: item.note?.slice(0, 300),
          status: item.status,
          createdBy: (item.createdBy || safeActor).slice(0, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      });
    }
    written += 1;
  }

  // Suppliers
  for (const item of payload.suppliers) {
    const exists = existingIds.suppliers.has(item.id);
    if (exists && mode === 'skip_duplicates') {
      skipped += 1;
      continue;
    }
    const ref = doc(db, 'stores', storeId, 'suppliers', item.id);
    if (exists) {
      wave1.push({
        ref,
        kind: 'update',
        data: buildUpdateWithDeletes({
          name: item.name.slice(0, 140),
          phone: item.phone?.slice(0, 40),
          note: item.note?.slice(0, 300),
          status: item.status,
        }),
      });
    } else {
      wave1.push({
        ref,
        kind: 'set',
        data: cleanOptionalFields({
          storeId,
          ownerUid,
          name: item.name.slice(0, 140),
          phone: item.phone?.slice(0, 40),
          note: item.note?.slice(0, 300),
          status: item.status,
          createdBy: (item.createdBy || safeActor).slice(0, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      });
    }
    written += 1;
  }

  // Daily sales summaries
  for (const item of payload.sales) {
    const exists = existingIds.sales.has(item.id);
    if (exists && mode === 'skip_duplicates') {
      skipped += 1;
      continue;
    }
    const ref = doc(db, 'stores', storeId, 'dailySummaries', item.id);
    if (exists) {
      wave1.push({
        ref,
        kind: 'update',
        data: buildUpdateWithDeletes({
          date: item.date,
          totalAmount: item.totalAmount,
          hasBreakdown: item.hasBreakdown,
          breakdown: item.breakdown,
          note: item.note?.slice(0, 300),
        }),
      });
    } else {
      wave1.push({
        ref,
        kind: 'set',
        data: cleanOptionalFields({
          storeId,
          ownerUid,
          kind: 'sale',
          date: item.date,
          totalAmount: item.totalAmount,
          hasBreakdown: item.hasBreakdown,
          breakdown: item.breakdown,
          note: item.note?.slice(0, 300),
          createdBy: (item.createdBy || safeActor).slice(0, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      });
    }
    written += 1;
  }

  // Returns
  for (const item of payload.returns) {
    const exists = existingIds.returns.has(item.id);
    if (exists && mode === 'skip_duplicates') {
      skipped += 1;
      continue;
    }
    const ref = doc(db, 'stores', storeId, 'returns', item.id);
    if (exists) {
      wave1.push({
        ref,
        kind: 'update',
        data: buildUpdateWithDeletes({
          date: item.date,
          amount: item.amount,
          refundMethod: item.refundMethod,
          reason: item.reason?.slice(0, 300),
        }),
      });
    } else {
      wave1.push({
        ref,
        kind: 'set',
        data: cleanOptionalFields({
          storeId,
          ownerUid,
          kind: 'return',
          date: item.date,
          amount: item.amount,
          refundMethod: item.refundMethod,
          reason: item.reason?.slice(0, 300),
          createdBy: (item.createdBy || safeActor).slice(0, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      });
    }
    written += 1;
  }

  // Purchases (parent of supplierPayments)
  for (const item of payload.purchases) {
    availablePurchaseIds.add(item.id);
    const exists = existingIds.purchases.has(item.id);
    if (exists && mode === 'skip_duplicates') {
      skipped += 1;
      continue;
    }
    const ref = doc(db, 'stores', storeId, 'purchases', item.id);
    if (exists) {
      wave1.push({
        ref,
        kind: 'update',
        data: buildUpdateWithDeletes({
          date: item.date,
          totalAmount: item.totalAmount,
          paidAmount: item.paidAmount,
          paymentMethod: item.paymentMethod,
          supplier: item.supplier?.slice(0, 160),
          note: item.note?.slice(0, 300),
        }),
      });
    } else {
      wave1.push({
        ref,
        kind: 'set',
        data: cleanOptionalFields({
          storeId,
          ownerUid,
          kind: 'purchase',
          date: item.date,
          totalAmount: item.totalAmount,
          paidAmount: item.paidAmount,
          paymentMethod: item.paymentMethod,
          supplier: item.supplier?.slice(0, 160),
          note: item.note?.slice(0, 300),
          createdBy: (item.createdBy || safeActor).slice(0, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      });
    }
    written += 1;
  }

  // Expenses
  for (const item of payload.expenses) {
    const exists = existingIds.expenses.has(item.id);
    if (exists && mode === 'skip_duplicates') {
      skipped += 1;
      continue;
    }
    const ref = doc(db, 'stores', storeId, 'expenses', item.id);
    if (exists) {
      wave1.push({
        ref,
        kind: 'update',
        data: buildUpdateWithDeletes({
          date: item.date,
          amount: item.amount,
          category: item.category.slice(0, 80),
          paymentMethod: item.paymentMethod,
          isCash: item.paymentMethod === 'cash',
          description: item.description?.slice(0, 300),
        }),
      });
    } else {
      wave1.push({
        ref,
        kind: 'set',
        data: cleanOptionalFields({
          storeId,
          ownerUid,
          kind: 'expense',
          date: item.date,
          amount: item.amount,
          category: item.category.slice(0, 80),
          paymentMethod: item.paymentMethod,
          isCash: item.paymentMethod === 'cash',
          description: item.description?.slice(0, 300),
          createdBy: (item.createdBy || safeActor).slice(0, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      });
    }
    written += 1;
  }

  // Cash movements
  for (const item of payload.cashMovements) {
    const exists = existingIds.cashMovements.has(item.id);
    if (exists && mode === 'skip_duplicates') {
      skipped += 1;
      continue;
    }
    const ref = doc(db, 'stores', storeId, 'cashMovements', item.id);
    if (exists) {
      wave1.push({
        ref,
        kind: 'update',
        data: buildUpdateWithDeletes({
          movementType: item.movementType,
          date: item.date,
          amount: item.amount,
          expectedAtCount: item.expectedAtCount,
          note: item.note?.slice(0, 300),
        }),
      });
    } else {
      wave1.push({
        ref,
        kind: 'set',
        data: cleanOptionalFields({
          storeId,
          ownerUid,
          kind: 'cash',
          movementType: item.movementType,
          date: item.date,
          amount: item.amount,
          expectedAtCount: item.expectedAtCount,
          note: item.note?.slice(0, 300),
          createdBy: (item.createdBy || safeActor).slice(0, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      });
    }
    written += 1;
  }

  // Stock items
  for (const item of payload.stockItems) {
    const exists = existingIds.stockItems.has(item.id);
    if (exists && mode === 'skip_duplicates') {
      skipped += 1;
      continue;
    }
    const ref = doc(db, 'stores', storeId, 'stockItems', item.id);
    if (exists) {
      wave1.push({
        ref,
        kind: 'update',
        data: buildUpdateWithDeletes({
          name: item.name.slice(0, 140),
          category: item.category.slice(0, 80),
          unit: item.unit.slice(0, 40),
          lastCountedQty: item.lastCountedQty,
          lastCountDate: item.lastCountDate,
          minThreshold: item.minThreshold,
          unitCost: item.unitCost,
          note: item.note?.slice(0, 300),
        }),
      });
    } else {
      wave1.push({
        ref,
        kind: 'set',
        data: cleanOptionalFields({
          storeId,
          ownerUid,
          name: item.name.slice(0, 140),
          category: item.category.slice(0, 80),
          unit: item.unit.slice(0, 40),
          lastCountedQty: item.lastCountedQty,
          lastCountDate: item.lastCountDate,
          minThreshold: item.minThreshold,
          unitCost: item.unitCost,
          note: item.note?.slice(0, 300),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      });
    }
    written += 1;
  }

  // Period estimation snapshots
  for (const item of payload.periodSnapshots) {
    const exists = existingIds.periodSnapshots.has(item.id);
    if (exists && mode === 'skip_duplicates') {
      skipped += 1;
      continue;
    }
    const ref = doc(db, 'stores', storeId, 'periodSnapshots', item.id);
    if (exists) {
      wave1.push({
        ref,
        kind: 'update',
        data: {
          openingStockValue: item.openingStockValue,
          closingStockValue: item.closingStockValue,
          updatedAt: serverTimestamp(),
        },
      });
    } else {
      wave1.push({
        ref,
        kind: 'set',
        data: {
          id: item.id,
          storeId,
          ownerUid,
          start: item.start,
          end: item.end,
          openingStockValue: item.openingStockValue,
          closingStockValue: item.closingStockValue,
          updatedAt: serverTimestamp(),
        },
      });
    }
    written += 1;
  }

  // Wave 2: Child collections whose rules verify parent existence via exists()
  for (const item of payload.supplierPayments) {
    if (!availablePurchaseIds.has(item.purchaseId)) {
      skippedOrphans += 1;
      continue;
    }
    const exists = existingIds.supplierPayments.has(item.id);
    if (exists && mode === 'skip_duplicates') {
      skipped += 1;
      continue;
    }
    const ref = doc(db, 'stores', storeId, 'supplierPayments', item.id);
    if (exists) {
      wave2.push({
        ref,
        kind: 'update',
        data: buildUpdateWithDeletes({
          date: item.date,
          amount: item.amount,
          paymentMethod: item.paymentMethod,
          supplierName: item.supplierName?.slice(0, 160),
          note: item.note?.slice(0, 300),
        }),
      });
    } else {
      wave2.push({
        ref,
        kind: 'set',
        data: cleanOptionalFields({
          storeId,
          ownerUid,
          kind: 'supplier_payment',
          purchaseId: item.purchaseId,
          supplierId: item.supplierId,
          supplierName: item.supplierName?.slice(0, 160),
          date: item.date,
          amount: item.amount,
          paymentMethod: item.paymentMethod,
          note: item.note?.slice(0, 300),
          createdBy: (item.createdBy || safeActor).slice(0, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      });
    }
    written += 1;
  }

  for (const item of payload.creditEntries) {
    if (!availableCustomerIds.has(item.customerId)) {
      skippedOrphans += 1;
      continue;
    }
    const exists = existingIds.creditEntries.has(item.id);
    if (exists && mode === 'skip_duplicates') {
      skipped += 1;
      continue;
    }
    const ref = doc(db, 'stores', storeId, 'creditEntries', item.id);
    if (exists) {
      // Note: creditEntries rules forbid changing customerId or kind on update
      wave2.push({
        ref,
        kind: 'update',
        data: buildUpdateWithDeletes({
          date: item.date,
          amount: item.amount,
          paymentMethod: item.kind === 'repayment' ? item.paymentMethod ?? 'cash' : undefined,
          note: item.note?.slice(0, 300),
        }),
      });
    } else {
      wave2.push({
        ref,
        kind: 'set',
        data: cleanOptionalFields({
          storeId,
          ownerUid,
          customerId: item.customerId,
          kind: item.kind,
          date: item.date,
          amount: item.amount,
          paymentMethod: item.kind === 'repayment' ? item.paymentMethod ?? 'cash' : undefined,
          note: item.note?.slice(0, 300),
          createdBy: (item.createdBy || safeActor).slice(0, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      });
    }
    written += 1;
  }

  // Stocktakes are immutable in Firestore rules (`allow update: if false`)
  for (const item of payload.stocktakes) {
    if (existingIds.stocktakes.has(item.id)) {
      skipped += 1;
      continue;
    }
    const ref = doc(db, 'stores', storeId, 'stocktakes', item.id);
    wave2.push({
      ref,
      kind: 'set',
      data: cleanOptionalFields({
        storeId,
        ownerUid,
        itemId: item.itemId,
        itemName: item.itemName.slice(0, 140),
        date: item.date,
        previousQty: item.previousQty,
        countedQty: item.countedQty,
        unit: item.unit.slice(0, 40),
        note: item.note?.slice(0, 300),
        createdBy: (item.createdBy || safeActor).slice(0, 120),
        createdAt: serverTimestamp(),
      }),
    });
    written += 1;
  }

  try {
    if (wave1.length > 0) await commitPendingWrites(wave1);
    if (wave2.length > 0) await commitPendingWrites(wave2);

    // Record a single restore summary audit log
    const auditId = generateId('aud');
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'stores', storeId, 'auditLogs', auditId),
      buildAuditDoc(
        storeId,
        ownerUid,
        safeActor,
        'settings',
        storeId,
        'update',
        `Backup restored (${written} written, ${skipped} skipped${skippedOrphans ? `, ${skippedOrphans} orphan skipped` : ''})`,
        undefined,
        `mode=${mode}`
      )
    );
    await batch.commit();

    return { written, skipped, skippedOrphans };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${storeId}#restoreBackup`);
  }
}

/**
 * Bulk-imports validated stock items from CSV scoped strictly to the authenticated owner.
 */
export async function cloudImportStockItems(params: {
  storeId: string;
  ownerUid: string;
  actor: string;
  items: ParsedStockCsvRow[];
}): Promise<{ imported: number }> {
  const { storeId, ownerUid, actor, items } = params;
  if (items.length === 0) return { imported: 0 };
  const safeActor = (actor || 'Owner').slice(0, 120);

  const writes: PendingWrite[] = items.map((item) => {
    const id = generateId('stk');
    return {
      ref: doc(db, 'stores', storeId, 'stockItems', id),
      kind: 'set',
      data: cleanOptionalFields({
        storeId,
        ownerUid,
        name: item.name.slice(0, 140),
        category: item.category.slice(0, 80),
        unit: item.unit.slice(0, 40),
        lastCountedQty: item.lastCountedQty,
        lastCountDate: item.lastCountDate,
        minThreshold: item.minThreshold,
        unitCost: item.unitCost,
        note: item.note?.slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    };
  });

  try {
    await commitPendingWrites(writes);
    const auditId = generateId('aud');
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'stores', storeId, 'auditLogs', auditId),
      buildAuditDoc(
        storeId,
        ownerUid,
        safeActor,
        'stock_item',
        storeId,
        'create',
        `Imported ${items.length} stock item(s) from CSV`
      )
    );
    await batch.commit();
    return { imported: items.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stores/${storeId}/stockItems#csvImport`);
  }
}

export function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = 'code' in err ? String((err as { code?: unknown }).code ?? '') : '';
  if (code === 'permission-denied') return true;
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('permission-denied') ||
    msg.includes('PERMISSION_DENIED')
  );
}

export type AccessCheckStatus =
  | 'owner'
  | 'active'
  | 'suspended'
  | 'revoked'
  | 'not_authorized'
  | 'unverified';

export interface AccessCheckResult {
  allowed: boolean;
  isOwner: boolean;
  email: string;
  status: AccessCheckStatus;
}

/**
 * Checks whether the signed-in Firebase Auth account is authorized to open a Livret workspace.
 * Real security enforcement happens strictly inside Firestore Security Rules.
 */
export async function checkMyAccessStatus(user: User): Promise<AccessCheckResult> {
  const email = normalizeEmailKey(user.email);
  if (!user.emailVerified || !email || !isValidEmailFormat(email)) {
    return { allowed: false, isOwner: false, email, status: 'unverified' };
  }
  if (isOwnerAccount(email, user.emailVerified)) {
    return { allowed: true, isOwner: true, email, status: 'owner' };
  }

  const ref = doc(db, 'authorizedUsers', email);
  try {
    const snap = await getDocFromServer(ref);
    if (!snap.exists()) {
      return { allowed: false, isOwner: false, email, status: 'not_authorized' };
    }
    const status = snap.data().status;
    if (status === 'active') {
      return { allowed: true, isOwner: false, email, status: 'active' };
    }
    if (status === 'suspended') {
      return { allowed: false, isOwner: false, email, status: 'suspended' };
    }
    if (status === 'revoked') {
      return { allowed: false, isOwner: false, email, status: 'revoked' };
    }
    return { allowed: false, isOwner: false, email, status: 'not_authorized' };
  } catch (err) {
    // Allow cached lookup ONLY for offline resilience when the user previously loaded while active
    const errMsg = err instanceof Error ? err.message : String(err);
    if (errMsg.includes('client is offline') || errMsg.includes('unavailable')) {
      try {
        const cached = await getDoc(ref);
        if (cached.exists() && cached.data().status === 'active') {
          return { allowed: true, isOwner: false, email, status: 'active' };
        }
      } catch {
        // Ignore cache failure and rethrow original error
      }
    }
    throw err;
  }
}

export async function listAuthorizedUsers(): Promise<AuthorizedUserRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'authorizedUsers'), orderBy('updatedAt', 'desc'), limit(500))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      const rawStatus = data.status;
      const status: AuthorizedUserStatus =
        rawStatus === 'suspended' || rawStatus === 'revoked' ? rawStatus : 'active';
      return {
        email: typeof data.email === 'string' ? data.email : d.id,
        customerName: typeof data.customerName === 'string' ? data.customerName : undefined,
        note: typeof data.note === 'string' ? data.note : undefined,
        status,
        grantedBy: typeof data.grantedBy === 'string' ? data.grantedBy : '',
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'authorizedUsers');
  }
}

export async function saveAuthorizedUser(params: {
  email: string;
  customerName?: string;
  note?: string;
  status: AuthorizedUserStatus;
  ownerUid: string;
}): Promise<void> {
  const emailKey = normalizeEmailKey(params.email);
  if (!isValidEmailFormat(emailKey)) {
    throw new Error('Invalid email address format.');
  }
  const ref = doc(db, 'authorizedUsers', emailKey);
  const customerName = trimStr(params.customerName, 120);
  const note = trimStr(params.note, 400);
  try {
    await runTransaction(db, async (tx) => {
      const existing = await tx.get(ref);
      if (existing.exists()) {
        const payload: Record<string, unknown> = {
          status: params.status,
          grantedBy: params.ownerUid,
          updatedAt: serverTimestamp(),
        };
        if (customerName !== undefined) {
          payload.customerName = customerName;
        }
        if (note !== undefined) {
          payload.note = note;
        }
        tx.update(ref, payload);
      } else {
        tx.set(
          ref,
          cleanOptionalFields({
            email: emailKey,
            customerName,
            note,
            status: params.status,
            grantedBy: params.ownerUid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `authorizedUsers/${emailKey}`);
  }
}

export async function setAuthorizedUserStatus(params: {
  email: string;
  status: AuthorizedUserStatus;
  ownerUid: string;
}): Promise<void> {
  const emailKey = normalizeEmailKey(params.email);
  const ref = doc(db, 'authorizedUsers', emailKey);
  try {
    await updateDoc(ref, {
      status: params.status,
      grantedBy: params.ownerUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `authorizedUsers/${emailKey}`);
  }
}

export async function deleteAuthorizedUserRecord(email: string): Promise<void> {
  const emailKey = normalizeEmailKey(email);
  try {
    await deleteDoc(doc(db, 'authorizedUsers', emailKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `authorizedUsers/${emailKey}`);
  }
}

export interface SupplierMergeResult {
  updatedPurchases: number;
  updatedPayments: number;
  deletedSupplierDoc: boolean;
}

/**
 * Merges supplier names across ALL historical purchases and supplierPayments in Firestore
 * (not limited to the currently loaded pagination page), preserving payment history and
 * purchaseId references, then removes the optional source supplier directory record.
 */
export async function cloudMergeSupplierPurchases(params: {
  storeId: string;
  ownerUid: string;
  actor: string;
  sourceName: string;
  sourceSupplierId?: string;
  targetName: string;
}): Promise<SupplierMergeResult> {
  const { storeId, ownerUid, actor, sourceName, sourceSupplierId, targetName } = params;
  const safeActor = (actor || 'Owner').slice(0, 120);
  const cleanTarget = targetName.trim().slice(0, 160);
  const normSrc = normalizeContactName(sourceName);
  const normTarget = normalizeContactName(cleanTarget);
  if (!normSrc || !cleanTarget || normSrc === normTarget) {
    return { updatedPurchases: 0, updatedPayments: 0, deletedSupplierDoc: false };
  }

  const scanAndCollect = async (
    colName: 'purchases' | 'supplierPayments',
    fieldName: 'supplier' | 'supplierName'
  ): Promise<PendingWrite[]> => {
    const writes: PendingWrite[] = [];
    let cursor: QueryDocumentSnapshot<DocumentData> | undefined;
    const pageSize = 400;

    while (true) {
      const constraints: QueryConstraint[] = [
        where('ownerUid', '==', ownerUid),
        orderBy(documentId()),
        limit(pageSize),
      ];
      if (cursor) constraints.push(startAfter(cursor));

      const snap = await getDocs(query(collection(db, 'stores', storeId, colName), ...constraints));
      if (snap.empty) break;

      for (const d of snap.docs) {
        const rawName = d.data()[fieldName];
        if (typeof rawName === 'string' && normalizeContactName(rawName) === normSrc) {
          writes.push({
            ref: d.ref,
            kind: 'update',
            data: {
              [fieldName]: cleanTarget,
              updatedAt: serverTimestamp(),
            },
          });
        }
      }

      if (snap.docs.length < pageSize) break;
      cursor = snap.docs[snap.docs.length - 1];
    }

    return writes;
  };

  try {
    const purchaseWrites = await scanAndCollect('purchases', 'supplier');
    const paymentWrites = await scanAndCollect('supplierPayments', 'supplierName');
    const allWrites = [...purchaseWrites, ...paymentWrites];

    if (allWrites.length > 0) {
      await commitPendingWrites(allWrites);
    }

    let deletedSupplierDoc = false;
    if (sourceSupplierId) {
      await deleteDoc(doc(db, 'stores', storeId, 'suppliers', sourceSupplierId));
      deletedSupplierDoc = true;
    }

    const auditId = generateId('aud');
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'stores', storeId, 'auditLogs', auditId),
      buildAuditDoc(
        storeId,
        ownerUid,
        safeActor,
        'supplier',
        sourceSupplierId || storeId,
        'update',
        `Merged supplier "${sourceName.trim()}" → "${cleanTarget}" (${purchaseWrites.length} purchases, ${paymentWrites.length} payments)`,
        sourceName.trim(),
        cleanTarget
      )
    );
    await batch.commit();

    return {
      updatedPurchases: purchaseWrites.length,
      updatedPayments: paymentWrites.length,
      deletedSupplierDoc,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${storeId}#mergeSuppliers`);
  }
}

