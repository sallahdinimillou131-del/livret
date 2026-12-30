import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SUPPORTED_LOCALES, TRANSLATIONS, LOCALE_META, formatMoney } from './translations';
import { createEmptyStoreState, getDefaultExpenseCategories } from '../data/defaults';

// 1. Supported locales include English (default), French, Italian, and Arabic (RTL)
assert.deepEqual(SUPPORTED_LOCALES, ['en', 'fr', 'it', 'ar']);
assert.equal(LOCALE_META.en.dir, 'ltr');
assert.equal(LOCALE_META.fr.dir, 'ltr');
assert.equal(LOCALE_META.it.dir, 'ltr');
assert.equal(LOCALE_META.ar.dir, 'rtl');
assert.equal(LOCALE_META.ar.native, 'العربية');

// 2. Recursive key parity across en, fr, it, ar + non-empty string values
function collectLeafKeys(obj: unknown, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  if (typeof obj === 'string') {
    out.set(prefix, obj);
  } else if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      const sub = collectLeafKeys(item, `${prefix}[${idx}]`);
      sub.forEach((v, k) => out.set(k, v));
    });
  } else if (obj && typeof obj === 'object') {
    Object.entries(obj as Record<string, unknown>).forEach(([k, v]) => {
      const next = prefix ? `${prefix}.${k}` : k;
      const sub = collectLeafKeys(v, next);
      sub.forEach((val, key) => out.set(key, val));
    });
  }
  return out;
}

const enLeaves = collectLeafKeys(TRANSLATIONS.en);
const arabicRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
for (const loc of ['fr', 'it', 'ar'] as const) {
  const locLeaves = collectLeafKeys(TRANSLATIONS[loc]);
  assert.equal(locLeaves.size, enLeaves.size, `${loc} dictionary leaf count must match en`);
  for (const [k] of enLeaves) {
    assert.ok(locLeaves.has(k), `Missing translation key "${k}" in ${loc}`);
    assert.ok((locLeaves.get(k) ?? '').trim().length > 0, `Empty translation value "${k}" in ${loc}`);
  }
}

// Verify Arabic dictionary actually contains Arabic script (excluding brand name "Livret" and numeric indices)
const arLeaves = collectLeafKeys(TRANSLATIONS.ar);
let arabicLeafCount = 0;
for (const [k, v] of arLeaves) {
  if (arabicRegex.test(v)) {
    arabicLeafCount += 1;
  } else {
    const allowedNonArabic =
      k === 'appName' ||
      k === 'welcome.emailPlaceholder' ||
      /\.index$/.test(k);
    assert.ok(allowedNonArabic, `Expected Arabic text for key "${k}", got "${v}"`);
  }
}
assert.ok(arabicLeafCount >= enLeaves.size - 10, `Expected almost all Arabic leaves to contain Arabic script (got ${arabicLeafCount}/${enLeaves.size})`);

// 3. Default expense categories exist for all 4 locales
for (const loc of SUPPORTED_LOCALES) {
  assert.ok(getDefaultExpenseCategories(loc).length >= 5, `Expense categories missing for ${loc}`);
}

// 4. Currency formatting sanity (including 0-decimal XOF and Western numerals in Arabic)
assert.ok(formatMoney(1250, 'XOF', 'en').includes('1,250'));
assert.ok(formatMoney(125.5, 'EUR', 'fr').includes('125,50'));
assert.ok(formatMoney(125.5, 'EUR', 'it').includes('125,50'));
assert.ok(/1.*250/.test(formatMoney(1250, 'MAD', 'ar')), 'Arabic MAD formatting should use clear Western digits');

// 5. Static scan: zero fake names/demo leftovers in src + configs
const forbiddenPatterns = [
  /Saint-Martin/i,
  /Claire Moreau/i,
  /Val de Loire/i,
  /demoData/,
  /DEMO_STORAGE_KEY/,
  /handleExploreDemo/,
  /resetDemo/,
];

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (/\.(ts|tsx|html|json|rules)$/.test(entry.name) && !entry.name.endsWith('translations.test.ts')) {
      results.push(full);
    }
  }
  return results;
}

const root = process.cwd();
const filesToScan = [
  ...walkFiles(path.join(root, 'src')),
  path.join(root, 'index.html'),
  path.join(root, 'firestore.rules'),
  path.join(root, 'firebase-blueprint.json'),
  path.join(root, 'vite.config.ts'),
];

for (const filePath of filesToScan) {
  if (!fs.existsSync(filePath)) continue;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const pat of forbiddenPatterns) {
    assert.ok(!pat.test(content), `Forbidden pattern ${pat} found in ${filePath}`);
  }
}

// 6. Default empty state uses English and zero records
const empty = createEmptyStoreState();
assert.equal(empty.settings.locale, 'en');
assert.equal(empty.sales.length + empty.expenses.length + empty.purchases.length + empty.stockItems.length, 0);

console.log(`ALL 4-LOCALE I18N (EN/FR/IT/AR + RTL) & CLEAN-DATA TESTS PASSED (${enLeaves.size} keys x 4 locales, ${arabicLeafCount} Arabic leaves, ${filesToScan.length} files scanned)`);
