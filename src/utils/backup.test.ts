import assert from 'node:assert/strict';
import {
  BACKUP_SCHEMA_VERSION,
  MAX_STOCK_QTY,
  analyzeStockCsvDuplicates,
  buildStockCsv,
  buildVersionedBackupJson,
  mergeBackupIntoPayload,
  parseAndValidateBackup,
  parseStockCsvImport,
} from './backup';
import { createEmptyStoreState } from '../data/defaults';

const ts = '2026-12-27T10:00:00Z';

// 1. Roundtrip v2 backup export -> validate -> owner re-scoping
const sourceState = createEmptyStoreState({ storeId: 'store_old', ownerUid: 'uid_old', currency: 'EUR' });
sourceState.sales = [
  {
    id: 'sale_1',
    storeId: 'store_old',
    ownerUid: 'uid_old',
    kind: 'sale',
    date: '2026-12-20',
    totalAmount: 250,
    hasBreakdown: true,
    breakdown: { cash: 150, card: 100, transfer: 0, credit: 0 },
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'OldOwner',
  },
];
sourceState.customers = [
  {
    id: 'cust_1',
    storeId: 'store_old',
    ownerUid: 'uid_old',
    name: 'Samira',
    phone: '+33612345678',
    status: 'active',
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'OldOwner',
  },
];
sourceState.creditEntries = [
  {
    id: 'crd_1',
    storeId: 'store_old',
    ownerUid: 'uid_old',
    customerId: 'cust_1',
    kind: 'credit_given',
    date: '2026-12-21',
    amount: 35,
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'OldOwner',
  },
];

const json = buildVersionedBackupJson(sourceState);
const parsed = JSON.parse(json) as { schemaVersion: number; app: string };
assert.equal(parsed.schemaVersion, BACKUP_SCHEMA_VERSION);
assert.equal(parsed.app, 'livret');

const validated = parseAndValidateBackup({
  rawJson: json,
  targetStoreId: 'store_new',
  targetOwnerUid: 'uid_new',
  targetActor: 'NewOwner',
});
assert.equal(validated.ok, true);
if (validated.ok) {
  assert.equal(validated.counts.sales, 1);
  assert.equal(validated.counts.customers, 1);
  assert.equal(validated.counts.creditEntries, 1);
  assert.equal(validated.data.sales[0].storeId, 'store_new', 'Must re-scope storeId to authenticated owner');
  assert.equal(validated.data.sales[0].ownerUid, 'uid_new', 'Must re-scope ownerUid to authenticated owner');
  assert.ok(validated.warnings.length > 0, 'Should warn when restoring from a different storeId');
}

// 2. Unsupported schemaVersion rejected cleanly
const future = parseAndValidateBackup({
  rawJson: JSON.stringify({ schemaVersion: 99, app: 'livret', data: {} }),
  targetStoreId: 's',
  targetOwnerUid: 'u',
  targetActor: 'Owner',
});
assert.equal(future.ok, false);

// 3. Invalid negative sale amount & malformed JSON rejected
assert.equal(
  parseAndValidateBackup({
    rawJson: '{bad json',
    targetStoreId: 's',
    targetOwnerUid: 'u',
    targetActor: 'Owner',
  }).ok,
  false
);
assert.equal(
  parseAndValidateBackup({
    rawJson: JSON.stringify({
      schemaVersion: 2,
      app: 'livret',
      data: { sales: [{ id: 's1', date: '2026-12-20', totalAmount: -10 }] },
    }),
    targetStoreId: 's',
    targetOwnerUid: 'u',
    targetActor: 'Owner',
  }).ok,
  false
);

// 4. Legacy v1 flat export compatibility & duplicate prevention
const legacyV1 = parseAndValidateBackup({
  rawJson: JSON.stringify({
    sales: [{ id: 'sale_1', date: '2026-12-20', totalAmount: 999 }],
    expenses: [],
  }),
  targetStoreId: 'store_old',
  targetOwnerUid: 'uid_old',
  targetActor: 'Owner',
  existingState: sourceState,
});
assert.equal(legacyV1.ok, true);
if (legacyV1.ok) {
  assert.equal(legacyV1.schemaVersion, 1);
  assert.equal(legacyV1.duplicateCount, 1);
  const skipped = mergeBackupIntoPayload(sourceState, legacyV1.data, 'skip_duplicates');
  assert.equal(skipped.sales[0].totalAmount, 250, 'skip_duplicates must preserve existing record');
  const replaced = mergeBackupIntoPayload(sourceState, legacyV1.data, 'replace_matching');
  assert.equal(replaced.sales[0].totalAmount, 999, 'replace_matching must update matching ID');
}

// 5. Stock CSV export formula sanitization + RFC-4180 import with row error preview
const stockCsv = buildStockCsv([
  {
    id: 'stk_1',
    storeId: 's',
    name: '=cmd|calc',
    category: 'Beverages, Cold',
    unit: 'bottle',
    lastCountedQty: 12,
    lastCountDate: '2026-12-27',
    minThreshold: 4,
    unitCost: 1.5,
    note: 'Check expiry',
    updatedAt: ts,
  },
]);
assert.ok(stockCsv.includes('"\'=cmd|calc"'), 'Stock CSV export must neutralize formula injection');

const csvInput = [
  'name,category,unit,qty,min,unitCost,note',
  '"Olive Oil, 1L",Grocery,bottle,8,3,6.50,"Extra virgin"',
  ',Grocery,pack,5,1,2.00,"Missing name row"',
  'Flour,Baking,kg,-4,2,1.20,"Negative qty row"',
  'Sugar,Baking,kg,15,5,1.10,"Ok"',
].join('\n');
const preview = parseStockCsvImport(csvInput, 'EUR', '2026-12-27');
assert.equal(preview.rows.length, 2, 'Only 2 valid rows should pass preview');
assert.equal(preview.rows[0].name, 'Olive Oil, 1L', 'Quoted comma must parse cleanly');
assert.equal(preview.errors.length, 2, 'Invalid rows must be reported with line numbers');

console.log('ALL BACKUP RESTORE & CSV PORTABILITY TESTS PASSED (5/5)');

// 6. Stock CSV numeric upper bounds & special characters

const edgeCsv = [
  'name,category,unit,qty,min,unitCost,note',
  '   ,Grocery,pack,1,0,1,"Whitespace name rejected"',
  `TooHuge,Grocery,pack,${MAX_STOCK_QTY + 1},0,1,"Exceeds Firestore bound"`,
  `HugeCost,Grocery,pack,1,0,${MAX_STOCK_QTY + 5},"Cost exceeds bound"`,
  '"Café & Thé (Bio) — 250g",Drinks,box,10,2,4.50,"Accents & symbols"',
  '',
  '   ,   ,   ,   ,   ,   ,   ',
  'olive oil 1l,Grocery,bottle,5,1,6.00,"Matches existing case-insensitively"',
  'Rice Basmati,Dry,kg,20,5,2.20,"First dup"',
  '  RICE   BASMATI  ,Dry,kg,12,5,2.20,"Second dup inside CSV"',
].join('\n');
const edgePreview = parseStockCsvImport(edgeCsv, 'EUR', '2026-12-27');
assert.equal(edgePreview.rows.length, 4, 'Empty/whitespace rows ignored; 3 invalid rows rejected; 4 valid rows accepted');
assert.equal(edgePreview.errors.length, 3, 'Whitespace name, huge qty, and huge cost must be flagged');
assert.equal(edgePreview.rows[0].name, 'Café & Thé (Bio) — 250g');

// 7. Stock CSV duplicate warning detection (existing items + intra-CSV duplicates)
const dupCheck = analyzeStockCsvDuplicates(edgePreview.rows, [
  { name: 'Olive Oil 1L' },
  { name: 'Salt' },
]);
assert.deepEqual(dupCheck.existingMatches, ['olive oil 1l']);
assert.equal(dupCheck.csvDuplicateNames.length, 2, 'Both casings of Rice Basmati flagged as in-CSV duplicates');
assert.equal(dupCheck.rowFlags[1].matchesExisting, true);
assert.equal(dupCheck.rowFlags[2].duplicateInCsv, true);
assert.equal(dupCheck.rowFlags[3].duplicateInCsv, true);

console.log('ALL STOCK CSV EDGE-CASE & DUPLICATE TESTS PASSED (7/7)');
