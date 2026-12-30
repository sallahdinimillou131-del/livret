import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createEmptyStoreState } from '../data/defaults';
import {
  buildLedgerCsv,
  computeDailySeries,
  computeExpectedCash,
  computeKnownStockValue,
  computePercentDelta,
  computePeriodSummary,
  computeStockAlerts,
  diffMoney,
  roundForCurrency,
  sumMoney,
} from './calculations';

const root = path.resolve(process.cwd());

function testBrandAssets() {
  const requiredFiles = [
    'BRAND_GUIDELINES.md',
    'public/icon.svg',
    'public/brand/livret-symbol.svg',
    'public/brand/livret-symbol-mono.svg',
    'public/brand/livret-logo-light.svg',
    'public/brand/livret-logo-dark.svg',
    'public/pwa-192x192.png',
    'public/pwa-512x512.png',
    'public/pwa-maskable-512x512.png',
    'public/apple-touch-icon.png',
    'src/styles/brandTokens.ts',
    'src/components/brand/LivretLogo.tsx',
  ];

  for (const rel of requiredFiles) {
    const abs = path.join(root, rel);
    assert.ok(fs.existsSync(abs), `Missing brand asset: ${rel}`);
    const stat = fs.statSync(abs);
    assert.ok(stat.size > 50, `Brand asset unexpectedly empty: ${rel}`);
    if (rel.endsWith('.svg')) {
      const content = fs.readFileSync(abs, 'utf8');
      assert.ok(content.includes('<svg') && content.includes('</svg>'), `Invalid SVG: ${rel}`);
    }
    if (rel.endsWith('.png')) {
      const buf = fs.readFileSync(abs);
      assert.equal(buf[0], 0x89, `Invalid PNG header byte 0: ${rel}`);
      assert.equal(buf[1], 0x50, `Invalid PNG header byte 1: ${rel}`);
      assert.equal(buf[2], 0x4e, `Invalid PNG header byte 2: ${rel}`);
      assert.equal(buf[3], 0x47, `Invalid PNG header byte 3: ${rel}`);
    }
  }

  // Ensure zero leftover generic BookOpen icon references across src/
  const walk = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) out.push(full);
    }
    return out;
  };
  for (const file of walk(path.join(root, 'src'))) {
    const text = fs.readFileSync(file, 'utf8');
    assert.ok(!text.includes('BookOpen'), `Generic BookOpen icon still present in ${file}`);
  }
}

function testMultiAccountIsolationAndEmptyState() {
  const storeA = createEmptyStoreState({ locale: 'en', currency: 'EUR' });
  const storeB = createEmptyStoreState({ locale: 'fr', currency: 'XOF' });

  assert.equal(storeA.sales.length, 0);
  assert.equal(storeA.returns.length, 0);
  assert.equal(storeA.purchases.length, 0);
  assert.equal(storeA.expenses.length, 0);
  assert.equal(storeA.cashMovements.length, 0);
  assert.equal(storeA.stockItems.length, 0);
  assert.equal(storeA.stocktakes.length, 0);
  assert.equal(storeA.auditLogs.length, 0);

  // Mutating storeA must never affect storeB
  storeA.sales.push({
    id: 'sale_a',
    storeId: 'store_a',
    kind: 'sale',
    date: '2026-12-26',
    totalAmount: 100,
    hasBreakdown: false,
    breakdown: { cash: 0, card: 0, transfer: 0, credit: 0 },
    createdBy: 'Owner A',
    createdAt: '2026-12-26T10:00:00Z',
    updatedAt: '2026-12-26T10:00:00Z',
  });
  storeA.settings.expenseCategories.push('Custom A');
  assert.equal(storeB.sales.length, 0);
  assert.ok(!storeB.settings.expenseCategories.includes('Custom A'));
}

function testFinancialEdgeCases() {
  // Precision: 0.1 + 0.2 === 0.3
  assert.equal(sumMoney([0.1, 0.2], 2), 0.3);
  assert.equal(diffMoney(10.0, 9.7, 2), 0.3);
  assert.equal(roundForCurrency(1500.6, 'XOF'), 1501);
  assert.equal(roundForCurrency(12.345, 'EUR'), 12.35);

  const state = createEmptyStoreState({ locale: 'en', currency: 'EUR' });
  state.sales.push(
    {
      id: 's1',
      storeId: 'st1',
      kind: 'sale',
      date: '2026-12-20',
      totalAmount: 200.5,
      hasBreakdown: true,
      breakdown: { cash: 100.25, card: 50.25, transfer: 0, credit: 50 },
      createdBy: 'Owner',
      createdAt: '2026-12-20T12:00:00Z',
      updatedAt: '2026-12-20T12:00:00Z',
    },
    {
      id: 's2',
      storeId: 'st1',
      kind: 'sale',
      date: '2026-12-20',
      totalAmount: 99.5,
      hasBreakdown: false,
      breakdown: { cash: 0, card: 0, transfer: 0, credit: 0 },
      createdBy: 'Owner',
      createdAt: '2026-12-20T18:00:00Z',
      updatedAt: '2026-12-20T18:00:00Z',
    }
  );
  state.returns.push({
    id: 'r1',
    storeId: 'st1',
    kind: 'return',
    date: '2026-12-20',
    amount: 20,
    refundMethod: 'cash',
    createdBy: 'Owner',
    createdAt: '2026-12-20T15:00:00Z',
    updatedAt: '2026-12-20T15:00:00Z',
  });
  state.purchases.push({
    id: 'p1',
    storeId: 'st1',
    kind: 'purchase',
    date: '2026-12-20',
    totalAmount: 150,
    paidAmount: 60,
    paymentMethod: 'cash',
    supplier: '  =cmd|calc',
    createdBy: 'Owner',
    createdAt: '2026-12-20T09:00:00Z',
    updatedAt: '2026-12-20T09:00:00Z',
  });
  state.expenses.push(
    {
      id: 'e1',
      storeId: 'st1',
      kind: 'expense',
      date: '2026-12-20',
      amount: 15.25,
      category: 'Utilities',
      paymentMethod: 'cash',
      isCash: true,
      description: '+1+1',
      createdBy: 'Owner',
      createdAt: '2026-12-20T11:00:00Z',
      updatedAt: '2026-12-20T11:00:00Z',
    },
    {
      id: 'e2',
      storeId: 'st1',
      kind: 'expense',
      date: '2026-12-20',
      amount: 50,
      category: 'Rent',
      paymentMethod: 'transfer',
      isCash: false,
      createdBy: 'Owner',
      createdAt: '2026-12-20T11:05:00Z',
      updatedAt: '2026-12-20T11:05:00Z',
    }
  );
  state.cashMovements.push({
    id: 'c1',
    storeId: 'st1',
    kind: 'cash',
    movementType: 'opening',
    date: '2026-12-20',
    amount: 50,
    createdBy: 'Owner',
    createdAt: '2026-12-20T08:00:00Z',
    updatedAt: '2026-12-20T08:00:00Z',
  });

  const summary = computePeriodSummary(state, '2026-12-20', '2026-12-20', undefined, 'EUR');
  assert.equal(summary.grossSales, 300);
  assert.equal(summary.returnsTotal, 20);
  assert.equal(summary.netSales, 280);
  assert.equal(summary.purchasesTotal, 150);
  assert.equal(summary.purchasesPaid, 60);
  assert.equal(summary.purchasesDue, 90);
  assert.equal(summary.expensesTotal, 65.25);
  assert.equal(summary.expensesCash, 15.25);
  assert.equal(summary.expensesNonCash, 50);
  assert.equal(summary.unallocatedSales, 99.5);
  assert.equal(summary.grossProfit.available, false);
  assert.equal(summary.estimatedOperatingResult.available, false);

  // Incomplete stock estimation (missing closing) must stay unavailable
  const partialEst = computePeriodSummary(
    state,
    '2026-12-20',
    '2026-12-20',
    { enabled: true, openingStockValue: 500, closingStockValue: null },
    'EUR'
  );
  assert.equal(partialEst.grossProfit.available, false);

  // Complete stock estimation computes COGS = open + purchases - close = 500 + 150 - 550 = 100
  const fullEst = computePeriodSummary(
    state,
    '2026-12-20',
    '2026-12-20',
    { enabled: true, openingStockValue: 500, closingStockValue: 550 },
    'EUR'
  );
  assert.equal(fullEst.grossProfit.available, true);
  assert.equal(fullEst.grossProfit.cogs, 100);
  assert.equal(fullEst.grossProfit.value, 180);
  assert.equal(fullEst.estimatedOperatingResult.value, 114.75);

  // Expected cash = opening(50) + cashSales(100.25) - cashReturn(20) - cashPurchasePaid(60) - cashExpense(15.25) = 55
  // Credit sale (50), unallocated sale (99.5), and non-cash transfer expense (50) MUST be excluded!
  const cash = computeExpectedCash(
    state.sales,
    state.returns,
    state.purchases,
    state.expenses,
    state.cashMovements,
    undefined,
    'EUR'
  );
  assert.equal(cash.expected, 55);
  assert.equal(cash.unbrokenSalesWithoutBreakdown, 1);

  // Percent delta zero baseline returns null when current > 0
  assert.equal(computePercentDelta(100, 0), null);
  assert.equal(computePercentDelta(0, 0), 0);
  assert.equal(computePercentDelta(150, 100), 50);

  // Daily series includes exact day values
  const series = computeDailySeries(state, '2026-12-20', '2026-12-20', 'EUR');
  assert.equal(series.length, 1);
  assert.equal(series[0].netSales, 280);
  assert.equal(series[0].expenses, 65.25);

  // Stock alerts & valuation (ignore uncosted items)
  state.stockItems.push(
    {
      id: 'i1',
      storeId: 'st1',
      name: 'Coffee Beans',
      category: 'Food',
      unit: 'kg',
      lastCountedQty: 2,
      lastCountDate: '2026-12-20',
      minThreshold: 2,
      unitCost: 12.5,
      updatedAt: '2026-12-20T09:00:00Z',
    },
    {
      id: 'i2',
      storeId: 'st1',
      name: 'Bags',
      category: 'Supplies',
      unit: 'pcs',
      lastCountedQty: 100,
      lastCountDate: '2026-12-20',
      minThreshold: 10,
      updatedAt: '2026-12-20T09:00:00Z',
    }
  );
  assert.equal(computeStockAlerts(state.stockItems).length, 1);
  assert.deepEqual(computeKnownStockValue(state.stockItems, 'EUR'), { value: 25, costedCount: 1 });

  // CSV formula injection neutralized (even with leading spaces) & localized headers (en/fr/it)
  const csvEn = buildLedgerCsv(state);
  assert.ok(csvEn.includes(`"Category / Method"`), 'English CSV must use English headers');
  assert.ok(csvEn.includes(`"Sale (summary)"`), 'English CSV must use English sale label');
  assert.ok(csvEn.includes(`"'  =cmd|calc"`), 'Leading-space formula in supplier must be neutralized');
  assert.ok(csvEn.includes(`"'+1+1"`), 'Leading + formula in expense description must be neutralized');

  state.settings.locale = 'fr';
  const csvFr = buildLedgerCsv(state);
  assert.ok(csvFr.includes(`"Catégorie / Mode"`), 'French CSV must use French headers');
  assert.ok(csvFr.includes(`"Vente (résumé)"`), 'French CSV must use French sale label');

  state.settings.locale = 'it';
  const csvIt = buildLedgerCsv(state);
  assert.ok(csvIt.includes(`"Categoria / Metodo"`), 'Italian CSV must use Italian headers');
  assert.ok(csvIt.includes(`"Vendita (riepilogo)"`), 'Italian CSV must use Italian sale label');
  state.settings.locale = 'en';

  // Backdated cash_count logged later MUST NOT overwrite a newer-dated physical count
  const cashWithCounts = computeExpectedCash(
    [],
    [],
    [],
    [],
    [
      {
        id: 'cnt_today',
        storeId: 'st1',
        kind: 'cash',
        movementType: 'cash_count',
        date: '2026-12-25',
        amount: 420,
        createdBy: 'Owner',
        createdAt: '2026-12-25T18:00:00Z',
        updatedAt: '2026-12-25T18:00:00Z',
      },
      {
        id: 'cnt_backdated',
        storeId: 'st1',
        kind: 'cash',
        movementType: 'cash_count',
        date: '2026-12-24',
        amount: 310,
        createdBy: 'Owner',
        createdAt: '2026-12-26T09:00:00Z',
        updatedAt: '2026-12-26T09:00:00Z',
      },
    ],
    undefined,
    'EUR'
  );
  assert.equal(cashWithCounts.latestCount?.id, 'cnt_today', 'Newer count date must win over later createdAt');
}

function testPrivacyAndHonestyGuards() {
  const reportsSrc = fs.readFileSync(path.join(root, 'src/components/views/ReportsView.tsx'), 'utf8');
  assert.ok(
    !reportsSrc.includes('knownStock.value * 0.9'),
    'ReportsView must never fabricate opening stock as 90% of closing stock'
  );

  const firebaseSrc = fs.readFileSync(path.join(root, 'src/lib/firebase.ts'), 'utf8');
  assert.ok(!firebaseSrc.includes('providerInfo'), 'handleFirestoreError must not log providerInfo PII');
  assert.ok(!firebaseSrc.includes('auth.currentUser?.email,'), 'handleFirestoreError must not log raw email PII');
  assert.ok(!firebaseSrc.includes('auth.currentUser?.uid'), 'handleFirestoreError must not log raw uid PII');

  assert.ok(
    fs.existsSync(path.join(root, 'src/components/PrivacySummaryModal.tsx')),
    'PrivacySummaryModal.tsx must exist'
  );
  const welcomeSrc = fs.readFileSync(path.join(root, 'src/components/WelcomeScreen.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  const settingsSrc = fs.readFileSync(path.join(root, 'src/components/views/SettingsView.tsx'), 'utf8');

  // Permanent removal regression guards
  assert.ok(
    !fs.existsSync(path.join(root, 'src/components/LifetimeLicenseGate.tsx')),
    'LifetimeLicenseGate.tsx must remain permanently removed'
  );
  assert.ok(
    !fs.existsSync(path.join(root, 'src/components/OwnerCommercePanel.tsx')),
    'OwnerCommercePanel.tsx must remain permanently removed'
  );
  assert.ok(!appSrc.includes('LifetimeLicenseGate'), 'App.tsx must not reference LifetimeLicenseGate');
  assert.ok(!appSrc.includes('license_gate'), 'App.tsx must not contain license_gate mode');
  assert.ok(
    !settingsSrc.includes('OwnerCommercePanel'),
    'SettingsView must not reference OwnerCommercePanel'
  );

  // Privacy & honesty guards
  assert.ok(welcomeSrc.includes('PrivacySummaryModal'), 'WelcomeScreen must link to PrivacySummaryModal');
  assert.ok(welcomeSrc.includes('LegalDocumentModal'), 'WelcomeScreen must link to LegalDocumentModal');
  assert.ok(!welcomeSrc.includes('STRIPE_SECRET_KEY'), 'WelcomeScreen must never expose secret env names');
  assert.ok(settingsSrc.includes('PrivacySummaryModal'), 'SettingsView must link to PrivacySummaryModal');
  assert.ok(settingsSrc.includes('LegalDocumentModal'), 'SettingsView must link to LegalDocumentModal');

  for (const docFile of [
    'docs/legal/TERMS_OF_SERVICE.md',
    'docs/legal/PRIVACY_POLICY.md',
    'docs/legal/REFUND_AND_SUPPORT_POLICY.md',
    'docs/legal/ACCOUNTING_DISCLAIMER.md',
    'docs/LIVRET_LIVE_E2E_CHECKLIST.md',
    'e2e/playwright.config.mjs',
    'e2e/livret.spec.mjs',
  ]) {
    assert.ok(fs.existsSync(path.join(root, docFile)), `${docFile} must exist`);
  }

  const ciSrc = fs.readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8');
  assert.ok(!ciSrc.includes('test:commerce'), 'ci.yml must not reference deleted test:commerce script');
  assert.ok(ciSrc.includes('bun install --frozen-lockfile'), 'ci.yml must use bun.lock');
  assert.ok(ciSrc.includes('src/config/access.test.ts'), 'ci.yml must run all 8 test suites');
}

function testFirestoreRulesStaticContract() {
  const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
  assert.ok(rules.includes('allow read, write: if false;'), 'Global default-deny required');
  assert.ok(rules.includes('function isVerifiedUser()'), 'Verified user gate required');
  assert.ok(rules.includes("data.locale in ['en', 'fr', 'it']"), 'Locale allowlist must be en/fr/it only');
  const forbiddenLocaleRe = new RegExp(`['"]a` + `r['"]`);
  assert.ok(!forbiddenLocaleRe.test(rules), 'Arabic locale must be absent from firestore.rules');
  assert.ok(rules.includes('incoming().ownerUid == existing().ownerUid'), 'Immutable ownerUid required');
  assert.ok(rules.includes('incoming().storeId == existing().storeId'), 'Immutable storeId required');
  assert.ok(rules.includes('incoming().createdAt == existing().createdAt'), 'Immutable createdAt required');
  assert.ok(rules.includes('match /auditLogs/{logId}'), 'auditLogs rules required');
  assert.ok(rules.includes('match /stocktakes/{stocktakeId}'), 'stocktakes rules required');
}

testBrandAssets();
testMultiAccountIsolationAndEmptyState();
testFinancialEdgeCases();
testPrivacyAndHonestyGuards();
testFirestoreRulesStaticContract();

console.log('ALL QA AUDIT, BRAND ASSET, ISOLATION, PRIVACY & RULES-CONTRACT TESTS PASSED (5/5)');
