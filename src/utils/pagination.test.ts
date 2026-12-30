import assert from 'node:assert/strict';
import {
  computeMonthlyRollups,
  mergeUniqueById,
  paginateByCursor,
  type DeterministicKey,
  type PageResult,
} from './pagination';
import { computeExpectedCash, computePeriodSummary, sumMoney } from './calculations';
import { createEmptyStoreState } from '../data/defaults';
import type { SaleSummary } from '../types/store';

function makeSale(idx: number, date: string, createdAt: string, totalAmount = 10.25): SaleSummary {
  return {
    id: `sale_${String(idx).padStart(4, '0')}`,
    storeId: 'store_p3',
    ownerUid: 'owner_p3',
    kind: 'sale',
    date,
    totalAmount,
    hasBreakdown: true,
    breakdown: { cash: totalAmount, card: 0, transfer: 0, credit: 0 },
    createdAt,
    updatedAt: createdAt,
    createdBy: 'Owner',
  };
}

// 1. Exact boundary check: 500 items with pageSize 500 => hasMore MUST be false
const exact500 = Array.from({ length: 500 }, (_, i) => {
  const day = String((i % 28) + 1).padStart(2, '0');
  const month = String((i % 12) + 1).padStart(2, '0');
  return makeSale(i, `2026-${month}-${day}`, `2026-${month}-${day}T12:00:00Z`);
});
const exactPage = paginateByCursor(exact500, 500, null);
assert.equal(exactPage.items.length, 500);
assert.equal(exactPage.hasMore, false, 'Exactly 500 items must not report hasMore=true');
assert.equal(exactPage.nextCursor, null);

// 2. >500 and >1,000 multi-year records paginated completely with zero loss or duplication
const dataset1250 = Array.from({ length: 1250 }, (_, i) => {
  const year = 2024 + (i % 3); // 2024, 2025, 2026
  const month = String((Math.floor(i / 3) % 12) + 1).padStart(2, '0');
  const day = String((Math.floor(i / 36) % 28) + 1).padStart(2, '0');
  const hour = String(i % 24).padStart(2, '0');
  return makeSale(i, `${year}-${month}-${day}`, `${year}-${month}-${day}T${hour}:00:00Z`, 1.15);
});
let collected: SaleSummary[] = [];
let cursor: DeterministicKey | null = null;
let pages = 0;
while (true) {
  const page: PageResult<SaleSummary> = paginateByCursor(dataset1250, 200, cursor);
  collected = mergeUniqueById(collected, page.items);
  pages += 1;
  if (!page.hasMore) break;
  cursor = page.nextCursor;
}
assert.equal(pages, 7, '1,250 items in pages of 200 must take 7 pages');
assert.equal(collected.length, 1250, 'All 1,250 multi-year records must be collected');
assert.equal(new Set(collected.map((s) => s.id)).size, 1250, 'Zero duplicate IDs across pages');

// 3. Shared identical timestamps broken deterministically by ID
const sameTs = '2026-12-27T09:00:00.000Z';
const tiedRecords = Array.from({ length: 15 }, (_, i) =>
  makeSale(i, '2026-12-27', sameTs, 5)
);
let tiedCollected: SaleSummary[] = [];
let tiedCursor: DeterministicKey | null = null;
while (true) {
  const p: PageResult<SaleSummary> = paginateByCursor(tiedRecords, 4, tiedCursor);
  tiedCollected = mergeUniqueById(tiedCollected, p.items);
  if (!p.hasMore) break;
  tiedCursor = p.nextCursor;
}
assert.equal(tiedCollected.length, 15, 'All tied-timestamp records must load without skipping');
assert.equal(new Set(tiedCollected.map((r) => r.id)).size, 15);
assert.equal(tiedCollected[0].id, 'sale_0014', 'Highest ID comes first under DESC tie-breaker');
assert.equal(tiedCollected[14].id, 'sale_0000', 'Lowest ID comes last under DESC tie-breaker');

// 4. Concurrent addition + deletion between cursor page reads
const mutable = [...dataset1250];
const firstBatch = paginateByCursor(mutable, 300, null);
let mergedLive = mergeUniqueById([], firstBatch.items);
// Add a brand-new future record & delete one older record from already-loaded batch
mutable.push(makeSale(9999, '2027-01-01', '2027-01-01T10:00:00Z', 99));
const deletedId = firstBatch.items[10].id;
const withoutDeleted = mutable.filter((r) => r.id !== deletedId);
// Delete an unseen older record before fetching next page
const unseenIdx = withoutDeleted.findIndex((r) => r.date.startsWith('2024-'));
const unseenDeletedId = withoutDeleted[unseenIdx].id;
const afterDeletes = withoutDeleted.filter((_, idx) => idx !== unseenIdx);
let liveCursor = firstBatch.nextCursor;
while (liveCursor) {
  const next = paginateByCursor(afterDeletes, 300, liveCursor);
  mergedLive = mergeUniqueById(mergedLive, next.items);
  liveCursor = next.nextCursor;
}
assert.ok(
  !mergedLive.some((r) => r.id === unseenDeletedId),
  'Deleted unseen record must not appear in later pages'
);
assert.equal(
  new Set(mergedLive.map((r) => r.id)).size,
  mergedLive.length,
  'Concurrent edits must never introduce duplicate IDs'
);

// 5. Monthly rollups match computePeriodSummary & computeExpectedCash across years
const state = createEmptyStoreState({ storeId: 's_roll', ownerUid: 'u_roll', currency: 'EUR' });
state.sales = dataset1250;
state.returns = [
  {
    id: 'ret_2025',
    storeId: 's_roll',
    ownerUid: 'u_roll',
    kind: 'return',
    date: '2025-06-15',
    amount: 42.3,
    refundMethod: 'cash',
    createdAt: '2025-06-15T14:00:00Z',
    updatedAt: '2025-06-15T14:00:00Z',
    createdBy: 'Owner',
  },
];
state.purchases = [
  {
    id: 'pur_2024',
    storeId: 's_roll',
    ownerUid: 'u_roll',
    kind: 'purchase',
    date: '2024-12-20',
    totalAmount: 200,
    paidAmount: 50,
    paymentMethod: 'cash',
    createdAt: '2024-12-20T10:00:00Z',
    updatedAt: '2024-12-20T10:00:00Z',
    createdBy: 'Owner',
  },
];
state.supplierPayments = [
  {
    id: 'sp_2025',
    storeId: 's_roll',
    ownerUid: 'u_roll',
    kind: 'supplier_payment',
    purchaseId: 'pur_2024',
    date: '2025-01-10',
    amount: 75.5,
    paymentMethod: 'cash',
    createdAt: '2025-01-10T10:00:00Z',
    updatedAt: '2025-01-10T10:00:00Z',
    createdBy: 'Owner',
  },
];
state.expenses = [
  {
    id: 'exp_2026',
    storeId: 's_roll',
    ownerUid: 'u_roll',
    kind: 'expense',
    date: '2026-03-04',
    amount: 18.75,
    category: 'Utilities',
    paymentMethod: 'cash',
    isCash: true,
    createdAt: '2026-03-04T09:00:00Z',
    updatedAt: '2026-03-04T09:00:00Z',
    createdBy: 'Owner',
  },
];
const rollups = computeMonthlyRollups(state, 'EUR');
const totalSummary = computePeriodSummary(state, '2024-01-01', '2026-12-31', undefined, 'EUR');
const expectedCashAll = computeExpectedCash(
  state.sales,
  state.returns,
  state.purchases,
  state.expenses,
  state.cashMovements,
  undefined,
  'EUR',
  state.supplierPayments
);
assert.equal(sumMoney(rollups.map((r) => r.grossSales), 2), totalSummary.grossSales);
assert.equal(sumMoney(rollups.map((r) => r.returnsTotal), 2), totalSummary.returnsTotal);
assert.equal(sumMoney(rollups.map((r) => r.netSales), 2), totalSummary.netSales);
assert.equal(sumMoney(rollups.map((r) => r.expensesTotal), 2), totalSummary.expensesTotal);
assert.equal(sumMoney(rollups.map((r) => r.netCashFlow), 2), expectedCashAll.expected);

// 6. Zero-decimal currency (XOF) rollup parity
const xofState = createEmptyStoreState({ storeId: 's_xof', ownerUid: 'u_xof', currency: 'XOF' });
xofState.sales = [makeSale(1, '2026-05-01', '2026-05-01T10:00:00Z', 12500)];
xofState.expenses = [
  {
    id: 'ex_xof',
    storeId: 's_xof',
    ownerUid: 'u_xof',
    kind: 'expense',
    date: '2026-05-02',
    amount: 3000,
    category: 'Transport',
    paymentMethod: 'cash',
    isCash: true,
    createdAt: '2026-05-02T10:00:00Z',
    updatedAt: '2026-05-02T10:00:00Z',
    createdBy: 'Owner',
  },
];
const xofRoll = computeMonthlyRollups(xofState, 'XOF');
assert.equal(xofRoll.length, 1);
assert.equal(xofRoll[0].netCashFlow, 9500);

console.log('ALL PAGINATION & MONTHLY ROLLUP TESTS PASSED (6/6)');
