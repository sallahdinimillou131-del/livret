import assert from 'node:assert/strict';
import {
  buildLedgerCsv,
  computeExpectedCash,
  computeKnownStockValue,
  computePeriodSummary,
  computePurchaseSettlement,
  diffMoney,
  findPeriodSnapshot,
  findPotentialDuplicateEntry,
  generateId,
  getLocalDateISO,
  periodSnapshotId,
  roundForCurrency,
  sumMoney,
  toMinorUnits,
} from './calculations';
import { createEmptyStoreState } from '../data/defaults';

// 1. Floating-point precision test (0.1 + 0.2 === 0.3 exactly)
assert.equal(sumMoney([0.1, 0.2]), 0.3, '0.1 + 0.2 must equal exactly 0.3');
assert.equal(diffMoney(1.0, 0.9), 0.1, '1.0 - 0.9 must equal exactly 0.1');

// 2. XOF zero-decimal currency test
assert.equal(sumMoney([1250, 750], 0), 2000, 'XOF integer arithmetic');

// 3. Timezone local date formatting
const utcMidnight = new Date('2026-12-27T00:30:00Z');
assert.equal(getLocalDateISO('Europe/Paris', utcMidnight), '2026-12-27');
assert.equal(getLocalDateISO('America/New_York', utcMidnight), '2026-12-26');

// 4. Genuine empty state for new accounts
const emptyState = createEmptyStoreState({ storeId: 's_empty', ownerUid: 'u_empty', currency: 'EUR', locale: 'en' });
assert.equal(emptyState.sales.length, 0);
assert.equal(emptyState.returns.length, 0);
assert.equal(emptyState.purchases.length, 0);
assert.equal(emptyState.expenses.length, 0);
assert.equal(emptyState.cashMovements.length, 0);
assert.equal(emptyState.stockItems.length, 0);
assert.equal(emptyState.stocktakes.length, 0);
assert.equal(emptyState.auditLogs.length, 0);
assert.equal(emptyState.settings.locale, 'en');
assert.equal(emptyState.settings.isDemoMode, false);

const emptySummary = computePeriodSummary(emptyState, '2026-12-26', '2026-12-26', undefined, 'EUR');
assert.equal(emptySummary.netSales, 0);
assert.equal(emptySummary.grossSales, 0);
assert.equal(emptySummary.expensesTotal, 0);
assert.equal(emptySummary.grossProfit.available, false);

// 5. Explicit synthetic unit-test fixture: separation of sales, returns, purchases, expenses
const day = '2026-12-26';
const ts = '2026-12-26T10:00:00Z';
const fixture = createEmptyStoreState({ storeId: 'st1', ownerUid: 'u1', currency: 'EUR' });
fixture.sales = [
  {
    id: 'sale_1',
    storeId: 'st1',
    ownerUid: 'u1',
    kind: 'sale',
    date: day,
    totalAmount: 500,
    hasBreakdown: true,
    breakdown: { cash: 300, card: 200, transfer: 0, credit: 0 },
    note: '=SUM(A1:A2)',
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Test Owner',
  },
  {
    id: 'sale_2',
    storeId: 'st1',
    ownerUid: 'u1',
    kind: 'sale',
    date: day,
    totalAmount: 297,
    hasBreakdown: false,
    breakdown: { cash: 0, card: 0, transfer: 0, credit: 0 },
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Test Owner',
  },
];
fixture.returns = [
  {
    id: 'ret_1',
    storeId: 'st1',
    ownerUid: 'u1',
    kind: 'return',
    date: day,
    amount: 18.5,
    refundMethod: 'cash',
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Test Owner',
  },
];
fixture.expenses = [
  {
    id: 'exp_1',
    storeId: 'st1',
    ownerUid: 'u1',
    kind: 'expense',
    date: day,
    amount: 26,
    category: 'Utilities',
    paymentMethod: 'cash',
    isCash: true,
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Test Owner',
  },
];

const summary = computePeriodSummary(
  fixture,
  day,
  day,
  { enabled: false, openingStockValue: null, closingStockValue: null },
  'EUR'
);
assert.equal(summary.grossSales, 797, 'Multiple daily entries must sum properly');
assert.equal(summary.returnsTotal, 18.5, 'Returns must remain separate');
assert.equal(summary.netSales, 778.5, 'Net sales = gross - returns');
assert.equal(summary.expensesTotal, 26, 'Expenses counted separately');
assert.equal(summary.grossProfit.available, false, 'Gross profit must be unavailable without stock values');
assert.equal(summary.estimatedOperatingResult.available, false);

// 6. Estimated gross profit only when opening + closing stock values provided
const estSummary = computePeriodSummary(
  fixture,
  day,
  day,
  { enabled: true, openingStockValue: 1000, closingStockValue: 800 },
  'EUR'
);
assert.equal(estSummary.grossProfit.available, true);
assert.equal(estSummary.grossProfit.cogs, 200);
assert.equal(estSummary.grossProfit.value, 578.5);
assert.equal(estSummary.estimatedOperatingResult.value, 552.5);

// 7. Cash balance formula strictly uses cash-only movements
const cashInfo = computeExpectedCash(
  [
    {
      id: 's1',
      storeId: 'st1',
      kind: 'sale',
      date: day,
      totalAmount: 100,
      hasBreakdown: true,
      breakdown: { cash: 60, card: 40, transfer: 0, credit: 0 },
      createdAt: ts,
      updatedAt: ts,
      createdBy: 'Test Owner',
    },
  ],
  [
    {
      id: 'r1',
      storeId: 'st1',
      kind: 'return',
      date: day,
      amount: 10,
      refundMethod: 'cash',
      createdAt: ts,
      updatedAt: ts,
      createdBy: 'Test Owner',
    },
  ],
  [
    {
      id: 'p1',
      storeId: 'st1',
      kind: 'purchase',
      date: day,
      totalAmount: 50,
      paidAmount: 20,
      paymentMethod: 'cash',
      createdAt: ts,
      updatedAt: ts,
      createdBy: 'Test Owner',
    },
  ],
  [
    {
      id: 'e1',
      storeId: 'st1',
      kind: 'expense',
      date: day,
      amount: 15,
      category: 'Test',
      paymentMethod: 'cash',
      isCash: true,
      createdAt: ts,
      updatedAt: ts,
      createdBy: 'Test Owner',
    },
    {
      id: 'e2',
      storeId: 'st1',
      kind: 'expense',
      date: day,
      amount: 100,
      category: 'Rent',
      paymentMethod: 'transfer',
      isCash: false,
      createdAt: ts,
      updatedAt: ts,
      createdBy: 'Test Owner',
    },
  ],
  [
    {
      id: 'c1',
      storeId: 'st1',
      kind: 'cash',
      movementType: 'opening',
      date: day,
      amount: 200,
      createdAt: ts,
      updatedAt: ts,
      createdBy: 'Test Owner',
    },
  ],
  undefined,
  'EUR'
);
assert.equal(cashInfo.expected, 215, 'Non-cash expenses must not affect expected cash balance');

// 8. CSV formula injection sanitization + numeric negative preservation
const csv = buildLedgerCsv(fixture);
assert.ok(csv.includes('"\'=SUM(A1:A2)"'), 'CSV must escape formula injection prefixes');
assert.ok(csv.includes('"-18.50"'), 'CSV must preserve pure negative numeric amounts for spreadsheets');

// 9. Rounding edge cases (sign-safe, banker-free half-up away from zero)
assert.equal(toMinorUnits(1.005, 2), 101, '1.005 must round to 101 minor units');
assert.equal(toMinorUnits(-1.005, 2), -101, '-1.005 must round to -101 minor units');
assert.equal(toMinorUnits(35.855, 2), 3586, '35.855 must round to 3586 minor units');
assert.equal(roundForCurrency(100.005, 'EUR'), 100.01, '100.005 EUR must round to 100.01');
assert.equal(toMinorUnits(Number.NaN, 2), 0, 'NaN must safely convert to 0');
assert.equal(Object.is(toMinorUnits(-0, 2), 0), true, '-0 must normalize to +0');

// 10. CSPRNG generateId uniqueness & format
const id1 = generateId('sale');
const id2 = generateId('sale');
assert.ok(id1.startsWith('sale_') && id1 !== id2 && id1.length >= 16, 'generateId must produce unique prefixed IDs');

// 11. computeKnownStockValue ignores invalid/negative quantities or costs
const safeStock = computeKnownStockValue(
  [
    {
      id: 'ok',
      storeId: 's',
      name: 'Ok',
      category: 'Cat',
      unit: 'u',
      lastCountedQty: 4,
      lastCountDate: day,
      minThreshold: 1,
      unitCost: 2.5,
      updatedAt: ts,
    },
    {
      id: 'bad_neg',
      storeId: 's',
      name: 'BadNeg',
      category: 'Cat',
      unit: 'u',
      lastCountedQty: -5,
      lastCountDate: day,
      minThreshold: 1,
      unitCost: 10,
      updatedAt: ts,
    },
    {
      id: 'bad_nan',
      storeId: 's',
      name: 'BadNaN',
      category: 'Cat',
      unit: 'u',
      lastCountedQty: 5,
      lastCountDate: day,
      minThreshold: 1,
      unitCost: Number.NaN,
      updatedAt: ts,
    },
  ],
  'EUR'
);
assert.deepEqual(safeStock, { value: 10, costedCount: 1 });

// 12. Dated supplier settlement ledger (multiple partial payments, no over-negative due)
const purchaseDay = '2026-12-01';
const payDay1 = '2026-12-05';
const payDay2 = '2026-12-12';
const p2State = createEmptyStoreState({ storeId: 'st2', ownerUid: 'u2', currency: 'EUR', locale: 'en' });
p2State.purchases = [
  {
    id: 'pur_1',
    storeId: 'st2',
    ownerUid: 'u2',
    kind: 'purchase',
    date: purchaseDay,
    supplier: 'Fresh Mill',
    totalAmount: 100.3,
    paidAmount: 20.1,
    paymentMethod: 'cash',
    createdAt: '2026-12-01T09:00:00Z',
    updatedAt: '2026-12-01T09:00:00Z',
    createdBy: 'Owner',
  },
];
p2State.supplierPayments = [
  {
    id: 'sp_1',
    storeId: 'st2',
    ownerUid: 'u2',
    kind: 'supplier_payment',
    purchaseId: 'pur_1',
    supplierName: 'Fresh Mill',
    date: payDay1,
    amount: 30.2,
    paymentMethod: 'cash',
    createdAt: '2026-12-05T10:00:00Z',
    updatedAt: '2026-12-05T10:00:00Z',
    createdBy: 'Owner',
  },
  {
    id: 'sp_2',
    storeId: 'st2',
    ownerUid: 'u2',
    kind: 'supplier_payment',
    purchaseId: 'pur_1',
    supplierName: 'Fresh Mill',
    date: payDay2,
    amount: 25,
    paymentMethod: 'transfer',
    createdAt: '2026-12-12T10:00:00Z',
    updatedAt: '2026-12-12T10:00:00Z',
    createdBy: 'Owner',
  },
];
const settlement = computePurchaseSettlement(p2State.purchases[0], p2State.supplierPayments, 'EUR');
assert.equal(settlement.initialPaid, 20.1);
assert.equal(settlement.subsequentPaid, 55.2);
assert.equal(settlement.totalPaid, 75.3);
assert.equal(settlement.remainingDue, 25);

const p2Summary = computePeriodSummary(p2State, '2026-12-01', '2026-12-31', undefined, 'EUR');
assert.equal(p2Summary.purchasesTotal, 100.3);
assert.equal(p2Summary.purchasesPaid, 75.3);
assert.equal(p2Summary.purchasesDue, 25);

// 13. Cash reconciliation charges cash supplier settlements on their true settlement date (and ignores transfers)
p2State.cashMovements = [
  {
    id: 'op_1',
    storeId: 'st2',
    ownerUid: 'u2',
    kind: 'cash',
    movementType: 'opening',
    date: purchaseDay,
    amount: 200,
    createdAt: '2026-12-01T08:00:00Z',
    updatedAt: '2026-12-01T08:00:00Z',
    createdBy: 'Owner',
  },
];
const cashOnPurchaseDate = computeExpectedCash(
  p2State.sales,
  p2State.returns,
  p2State.purchases,
  p2State.expenses,
  p2State.cashMovements,
  purchaseDay,
  'EUR',
  p2State.supplierPayments
);
assert.equal(cashOnPurchaseDate.expected, 179.9, 'On Dec 1 only initial cash payment (20.10) leaves drawer');
const cashOnSettlementDate = computeExpectedCash(
  p2State.sales,
  p2State.returns,
  p2State.purchases,
  p2State.expenses,
  p2State.cashMovements,
  payDay1,
  'EUR',
  p2State.supplierPayments
);
assert.equal(cashOnSettlementDate.expected, 149.7, 'On Dec 5 the 30.20 cash settlement reduces drawer');
const cashAfterTransfer = computeExpectedCash(
  p2State.sales,
  p2State.returns,
  p2State.purchases,
  p2State.expenses,
  p2State.cashMovements,
  payDay2,
  'EUR',
  p2State.supplierPayments
);
assert.equal(cashAfterTransfer.expected, 149.7, 'Transfer settlement on Dec 12 must not affect physical cash');

// 14. Missing sales allocations are tracked explicitly without guessing cash
const unallocCash = computeExpectedCash(
  [
    {
      id: 'su_1',
      storeId: 'st2',
      kind: 'sale',
      date: payDay1,
      totalAmount: 500,
      hasBreakdown: false,
      breakdown: { cash: 0, card: 0, transfer: 0, credit: 0 },
      createdAt: ts,
      updatedAt: ts,
      createdBy: 'Owner',
    },
  ],
  [],
  [],
  [],
  [],
  payDay1,
  'EUR',
  []
);
assert.equal(unallocCash.cashSales, 0, 'Unallocated sale must not invent cash');
assert.equal(unallocCash.unbrokenSalesWithoutBreakdown, 1, 'Unallocated sale count must be reported');

// 15. Period-scoped estimation snapshots stay strictly isolated per date range
p2State.periodSnapshots = [
  {
    id: periodSnapshotId('2026-11-01', '2026-11-30'),
    storeId: 'st2',
    ownerUid: 'u2',
    start: '2026-11-01',
    end: '2026-11-30',
    openingStockValue: 1000,
    closingStockValue: 900,
    updatedAt: ts,
  },
];
assert.ok(findPeriodSnapshot(p2State.periodSnapshots, '2026-11-01', '2026-11-30'));
assert.equal(
  findPeriodSnapshot(p2State.periodSnapshots, '2026-12-01', '2026-12-31'),
  null,
  'November snapshot must never bleed into December report'
);

// 16. Duplicate entry detection matches same type/date/amount and respects excludeId
const dup = findPotentialDuplicateEntry(
  fixture,
  { type: 'sale', date: day, amount: 500, note: '=SUM(A1:A2)' },
  'EUR'
);
assert.ok(dup && dup.id === 'sale_1', 'Duplicate sale on same date & amount must be flagged');
const selfEdit = findPotentialDuplicateEntry(
  fixture,
  { type: 'sale', date: day, amount: 500, note: '=SUM(A1:A2)' },
  'EUR',
  'sale_1'
);
assert.equal(selfEdit, null, 'Editing the same record must not flag itself as duplicate');
const diffAmount = findPotentialDuplicateEntry(
  fixture,
  { type: 'sale', date: day, amount: 501 },
  'EUR'
);
assert.equal(diffAmount, null, 'Different amount must not be flagged as duplicate');

// 17. CSV export includes supplier settlement rows and accurate remaining due
const p2Csv = buildLedgerCsv(p2State);
assert.ok(p2Csv.includes('Supplier settlement'), 'CSV must export supplier settlement rows');
assert.ok(p2Csv.includes('"-30.20"'), 'CSV must show cash supplier settlement outflow as negative amount');
const purLine = p2Csv.split('\n').find((l) => l.includes('"pur_1"')) ?? '';
assert.ok(purLine.includes('"25.00"'), 'CSV purchase row must show settlement-adjusted remaining due');

// 18. Large dataset aggregation (1,200 sales entries across multiple days and same-day clusters)
const largeState = createEmptyStoreState({ storeId: 'st_big', ownerUid: 'u_big', currency: 'EUR', locale: 'en' });
largeState.sales = Array.from({ length: 1200 }, (_, i) => ({
  id: `big_${i}`,
  storeId: 'st_big',
  ownerUid: 'u_big',
  kind: 'sale' as const,
  date: i % 3 === 0 ? '2025-12-31' : i % 3 === 1 ? '2026-01-01' : '2026-01-02',
  totalAmount: 10.1,
  hasBreakdown: false,
  breakdown: { cash: 0, card: 0, transfer: 0, credit: 0 },
  createdAt: ts,
  updatedAt: ts,
  createdBy: 'Owner',
}));
const dec31 = computePeriodSummary(largeState, '2025-12-31', '2025-12-31', undefined, 'EUR');
const jan1 = computePeriodSummary(largeState, '2026-01-01', '2026-01-01', undefined, 'EUR');
const crossYear = computePeriodSummary(largeState, '2025-12-31', '2026-01-02', undefined, 'EUR');
assert.equal(dec31.grossSales, 4040, '400 * 10.10 on 2025-12-31 must equal exactly 4040');
assert.equal(jan1.grossSales, 4040, '400 * 10.10 on 2026-01-01 must equal exactly 4040');
assert.equal(crossYear.grossSales, 12120, '1200 * 10.10 across year boundary must equal exactly 12120');

// 19. Edit and delete recalculation consistency
const mutatedFixture = structuredClone(fixture);
mutatedFixture.sales[0].totalAmount = 600;
mutatedFixture.expenses = [];
const afterEditDelete = computePeriodSummary(mutatedFixture, day, day, undefined, 'EUR');
assert.equal(afterEditDelete.grossSales, 897, 'Editing a sale must immediately update gross sales');
assert.equal(afterEditDelete.netSales, 878.5, 'Net sales must stay gross minus returns after edit');
assert.equal(afterEditDelete.expensesTotal, 0, 'Deleting an expense must immediately reduce total to 0');

// 20. Zero-decimal XOF currency period summary precision
const xofState = createEmptyStoreState({ storeId: 'st_xof', ownerUid: 'u_xof', currency: 'XOF', locale: 'fr' });
xofState.sales = [
  {
    id: 'x1',
    storeId: 'st_xof',
    ownerUid: 'u_xof',
    kind: 'sale',
    date: '2026-12-15',
    totalAmount: 15500,
    hasBreakdown: true,
    breakdown: { cash: 10500, card: 5000, transfer: 0, credit: 0 },
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Owner',
  },
];
xofState.returns = [
  {
    id: 'xr1',
    storeId: 'st_xof',
    ownerUid: 'u_xof',
    kind: 'return',
    date: '2026-12-15',
    amount: 2500,
    refundMethod: 'cash',
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Owner',
  },
];
const xofSummary = computePeriodSummary(xofState, '2026-12-01', '2026-12-31', undefined, 'XOF');
assert.equal(xofSummary.grossSales, 15500);
assert.equal(xofSummary.netSales, 13000);

// 21. Supplier settlement clamps remainingDue at 0 when payments exceed purchase total
const overpaidSettlement = computePurchaseSettlement(
  {
    id: 'pur_over',
    storeId: 'st2',
    ownerUid: 'u2',
    kind: 'purchase',
    date: purchaseDay,
    totalAmount: 100,
    paidAmount: 60,
    paymentMethod: 'cash',
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Owner',
  },
  [
    {
      id: 'sp_over',
      storeId: 'st2',
      ownerUid: 'u2',
      kind: 'supplier_payment',
      purchaseId: 'pur_over',
      supplierName: 'Fresh Mill',
      date: payDay1,
      amount: 55,
      paymentMethod: 'cash',
      createdAt: ts,
      updatedAt: ts,
      createdBy: 'Owner',
    },
  ],
  'EUR'
);
assert.equal(overpaidSettlement.totalPaid, 115);
assert.equal(overpaidSettlement.remainingDue, 0, 'Overpayment must clamp remainingDue to 0, never negative');

console.log('ALL FINANCIAL ACCURACY & EMPTY-STATE UNIT TESTS PASSED (21/21)');
