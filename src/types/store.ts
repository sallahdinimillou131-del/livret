export type Locale = 'en' | 'fr' | 'it' | 'ar';

export type CurrencyCode = 'EUR' | 'USD' | 'MAD' | 'GBP' | 'XOF' | 'CAD' | 'CHF';

export type DateFormatOption = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

export type StoreActivity =
  | 'grocery'
  | 'general_retail'
  | 'bakery_depot'
  | 'hardware'
  | 'other';

export type PaymentMethod = 'cash' | 'card' | 'transfer' | 'credit';

export type Provenance = 'recorded' | 'calculated' | 'estimated' | 'unavailable';

export interface BaseDocument {
  id: string;
  storeId: string;
  ownerUid?: string;
  date: string; // YYYY-MM-DD (shop local date)
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  createdBy: string;
}

export interface PaymentBreakdown {
  cash: number;
  card: number;
  transfer: number;
  credit: number;
}

export interface SaleSummary extends BaseDocument {
  kind: 'sale';
  totalAmount: number;
  hasBreakdown: boolean;
  breakdown: PaymentBreakdown;
  note?: string;
}

export interface ReturnRecord extends BaseDocument {
  kind: 'return';
  amount: number;
  refundMethod: PaymentMethod;
  reason?: string;
}

export interface PurchaseRecord extends BaseDocument {
  kind: 'purchase';
  totalAmount: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  supplier?: string;
  note?: string;
}

export interface ExpenseRecord extends BaseDocument {
  kind: 'expense';
  amount: number;
  category: string;
  paymentMethod: PaymentMethod;
  isCash: boolean; // Explicit separation between cash and non-cash expenses
  description?: string;
}

export type CashMovementType = 'opening' | 'deposit' | 'withdrawal' | 'owner_draw' | 'cash_count';

export interface CashMovement extends BaseDocument {
  kind: 'cash';
  movementType: CashMovementType;
  amount: number; // For cash_count, represents physically counted cash
  expectedAtCount?: number; // Snapshot of theoretical balance at count time
  note?: string;
}

export interface StockItem {
  id: string;
  storeId: string;
  name: string;
  category: string;
  unit: string;
  lastCountedQty: number;
  lastCountDate: string; // YYYY-MM-DD
  minThreshold: number;
  unitCost?: number; // Optional purchase unit cost for estimation
  note?: string;
  updatedAt: string;
}

export interface StocktakeEntry {
  id: string;
  storeId: string;
  itemId: string;
  itemName: string;
  date: string; // YYYY-MM-DD
  previousQty: number;
  countedQty: number;
  unit: string;
  note?: string;
  createdAt: string;
  createdBy: string;
}

export interface SupplierPayment extends BaseDocument {
  kind: 'supplier_payment';
  purchaseId: string;
  supplierId?: string;
  supplierName?: string;
  amount: number;
  paymentMethod: PaymentMethod;
  note?: string;
}

export interface PeriodEstimationSnapshot {
  id: string; // e.g. `${start}_${end}`
  storeId: string;
  ownerUid?: string;
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
  openingStockValue: number;
  closingStockValue: number;
  updatedAt: string; // ISO string
}

export interface Customer {
  id: string;
  storeId: string;
  ownerUid?: string;
  name: string;
  phone?: string;
  note?: string;
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface CreditEntry extends BaseDocument {
  kind: 'credit_given' | 'repayment';
  customerId: string;
  amount: number;
  paymentMethod?: 'cash' | 'card' | 'transfer'; // Required when kind === 'repayment'
  note?: string;
}

export interface Supplier {
  id: string;
  storeId: string;
  ownerUid?: string;
  name: string;
  phone?: string;
  note?: string;
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export type AuditEntityType =
  | 'sale'
  | 'return'
  | 'purchase'
  | 'supplier_payment'
  | 'expense'
  | 'cash'
  | 'stock_item'
  | 'stocktake'
  | 'period_snapshot'
  | 'customer'
  | 'credit_entry'
  | 'supplier'
  | 'settings';

export type AuditAction = 'create' | 'update' | 'delete';

export interface AuditLog {
  id: string;
  storeId: string;
  entityType: AuditEntityType;
  entityId: string;
  action: AuditAction;
  summary: string;
  before?: string;
  after?: string;
  reason?: string;
  timestamp: string; // ISO string
  actor: string;
}

export interface ProfitEstimationConfig {
  enabled: boolean;
  openingStockValue: number | null;
  closingStockValue: number | null;
}

export interface StoreSettings {
  storeId: string;
  ownerUid?: string;
  storeName: string;
  ownerName: string;
  activity: StoreActivity;
  locale: Locale;
  currency: CurrencyCode;
  dateFormat: DateFormatOption;
  timezone?: string;
  expenseCategories: string[];
  onboardingCompleted: boolean;
  isDemoMode: boolean;
  phoneLinked: boolean;
  profitEstimation: ProfitEstimationConfig;
  lastLocalSaveAt: string;
}

export type QuickEntryType = 'sale' | 'return' | 'purchase' | 'expense' | 'cash';

export interface QuickEntryDraft {
  type: QuickEntryType;
  savedAt: string;
  date: string;
  amount: string;
  hasBreakdown?: boolean;
  breakdown?: { cash: string; card: string; transfer: string; credit: string };
  paymentMethod?: PaymentMethod;
  paidAmount?: string;
  supplier?: string;
  category?: string;
  movementType?: CashMovementType;
  note?: string;
}

export interface StoreState {
  settings: StoreSettings;
  sales: SaleSummary[];
  returns: ReturnRecord[];
  purchases: PurchaseRecord[];
  supplierPayments?: SupplierPayment[];
  expenses: ExpenseRecord[];
  cashMovements: CashMovement[];
  stockItems: StockItem[];
  stocktakes: StocktakeEntry[];
  periodSnapshots?: PeriodEstimationSnapshot[];
  customers?: Customer[];
  creditEntries?: CreditEntry[];
  suppliers?: Supplier[];
  auditLogs: AuditLog[];
}

export type AppView = 'home' | 'ledger' | 'contacts' | 'stock' | 'reports' | 'cash' | 'settings';

export type LedgerFilter = 'all' | 'sale' | 'return' | 'purchase' | 'expense' | 'cash';

export type ReportPeriod = 'today' | 'week' | 'month' | 'custom';

export type AuthorizedUserStatus = 'active' | 'suspended' | 'revoked';

export interface AuthorizedUserRecord {
  email: string; // normalized lowercase doc ID
  customerName?: string;
  note?: string;
  status: AuthorizedUserStatus;
  grantedBy: string;
  createdAt: string;
  updatedAt: string;
}

