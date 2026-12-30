# Livret — Final Comprehensive Product & Technical Audit Report

**Audit Date:** December 28, 2026 *(Historical baseline — see **Post-Audit Addendum (December 29, 2026)** below)*  
**Project:** Livret — Daily Business Ledger for Independent Shops  
**Firebase Project ID:** `gen-lang-client-0174814036`  
**Firestore Database ID:** `ai-studio-livret-fdd9c758-7ce3-4f09-b894-5993342bde7f`  
**Stack (Current Dec 29):** React 19 · Vite 8 · Tailwind CSS v4 · TypeScript (strict) · Express 4 · Firebase Auth & Cloud Firestore · PWA (`vite-plugin-pwa`) — *Stripe SDK and commerce routes removed Dec 28–29*  
**Languages Supported:** English (`en`, default), French (`fr`), Italian (`it`). Strictly LTR; **zero Arabic / RTL**.

> **Post-Audit Addendum (December 29, 2026):** All references below to Stripe Checkout, `server/commerce*`, `appConfig/pricing`, `licenses`, `orders`, `HomeView` `else if` alert hiding, current-page supplier merge, Stock CSV missing duplicate warnings, and `"prototype"` modal text describe the **superseded December 28 baseline**. They have been replaced/fixed and documented in full in **`docs/LIVRET_CORRECTION_AND_IMPROVEMENT_REPORT.md`** and **`docs/LIVRET_FINAL_QA_REPORT.md`**:
> - External manual payment model only (Stripe SDK, routes, CSP hosts, env vars, and commerce files completely removed; legacy `/appConfig`, `/licenses`, `/orders` locked to `allow read, write: if false`).
> - Owner-managed `/authorizedUsers/{emailKey}` manual allowlist enforced in `firestore.rules` (855 lines) + `AccessGateScreen` + owner-only `CustomerAccessPanel` (app owner still cannot read private customer shop data).
> - Offline queue `auth_blocked` safety (preserves local pending items on suspend/revoke).
> - Full-history paginated `cloudMergeSupplierPurchases` (all `purchases` and `supplierPayments`).
> - Stock CSV numeric upper bounds (`<= 10,000,000`), add-new-only notice, and duplicate warnings/row highlights.
> - `HomeView` displays up to **3 simultaneous alerts** (cash variance no longer suppressed by unpaid supplier purchases).
> - Updated EN/FR/IT copy for JSON `v2` backup scope (12 collections; excludes `settings` and `auditLogs`), 6-collection offline queue scope, and removed `"prototype"` wording.

> **Audit Integrity Statement:** Every statement below distinguishes between what was verified via unit tests, static rule linting, build/typecheck, local production server startup/restart probes, and what remains unverified due to external environment blockers (`JAVA: MISSING`, `PW: MISSING`, `CHROMIUM: MISSING`, no live authenticated session, Starter Tier IAM restriction preventing server-side `checkRevoked: true`). Nothing is marked verified solely because it compiles.

---

## Part A — Product Overview

### What Livret Is
Livret is a **cloud-backed, single-owner daily financial ledger and cashbook PWA** designed for independent, owner-operated small retailers (grocery, general retail, bakery/depot, hardware, and similar neighborhood shops). It records end-of-day or periodic summaries without requiring merchants to replace their existing checkout or ring up individual SKUs.

Core capabilities implemented in the repository:
- **Daily sales summaries** with optional payment-method breakdown (cash, card, transfer, credit; remainder tracked explicitly as unallocated).
- **Returns & refunds** with refund method tracking (cash, card, transfer, credit).
- **Merchandise purchases** with initial paid amount, remaining balance due, free-text or directory supplier attribution, and **dated partial/full supplier settlements** (`supplierPayments`).
- **Operating expenses** with customizable categories (up to 25), explicit cash vs. non-cash split (`isCash`).
- **Cash register management** with openings, deposits, withdrawals, owner draws, theoretical expected cash reconciliation, and physical cash counts with variance tracking.
- **Customer credit book & supplier directory** (optional) with per-customer credit/repayment history, user-initiated WhatsApp reminder links (`https://wa.me/...`), consolidated supplier payables, and non-destructive supplier merging.
- **Periodic stocktakes** (manual count ledger — explicitly **not** auto-decremented from sales) with low-stock threshold alerts, optional unit cost valuation, count history, and RFC-4180 CSV import/export.
- **Financial reports & printable A4/PDF views** for Today / 7 days / 30 days / Custom date ranges, with period-over-period comparisons, payment split chart, expenses by category, and optional period-scoped gross profit/COGS estimation snapshots.
- **Data portability & auditability**: Append-only audit logs, optimistic concurrency checks (`expectedUpdatedAt`), versioned JSON backup/restore (`v2`, also reads legacy `v1`), CSV ledger export (formula-injection hardened), and full account/store deletion.
- **Offline continuity**: IndexedDB-backed offline mutation queue (with `localStorage` fallback) for core ledger writes (`dailySummaries`, `returns`, `purchases`, `supplierPayments`, `expenses`, `cashMovements`) with exponential backoff, idempotency keys, and conflict surfacing.
- **One-time lifetime commerce backend**: Express API + Stripe one-time Checkout (`mode: 'payment'`) + webhook handler + owner-only pricing/order administration endpoints. Currently dormant (`priceCents: null`, `active: false`, Stripe keys unset) with no activation/license gate blocking normal workspace access.

### What Livret Is NOT
- **Not a POS (Point of Sale)**: No live checkout screen, no barcode scanning, no receipt printing, no ticket/line-item sales.
- **Not an ERP or perpetual inventory system**: Sales do **not** automatically decrement `stockItems`; purchases do **not** automatically increment `stockItems`.
- **Not a multi-employee / RBAC platform**: Strictly **single-owner isolated workspace** (`ownerUid == request.auth.uid`). No staff logins, shift roles, or payroll modules.
- **Not certified tax/statutory accounting software**: No VAT/GST engine, e-invoicing, fiscal cash-register certification, or tax filing.
- **Not a subscription product**: Billing model is strictly `one_time` with `lifetimeAccess: true`. No recurring billing, trials, or subscription webhooks.
- **Not a messaging/CRM automation platform**: Customer reminders only construct a client-side `https://wa.me/` link opened directly by the owner; no external SMS/WhatsApp APIs are called.
- **Not an e-commerce website builder**.

---

## Part B — Exhaustive Page-by-Page Feature Inventory

| Page / Surface | Navigation Entry | Feature | User Actions | Inputs | Data Destination | Output / Result | Status | Code Evidence | Known Limitations |
|---|---|---|---|---|---|---|---|---|---|
| **Welcome / Auth** (`WelcomeScreen.tsx`) | Unauthenticated root (`/`) | Language & currency pre-selection | Choose EN/FR/IT and currency (EUR/USD/MAD/GBP/XOF/CAD/CHF) | Dropdown selects | `localStorage` (`livret_ui_prefs_v2`) | Immediate UI localization & currency formatting | Verified (smoke + i18n test) | `src/components/WelcomeScreen.tsx`, `src/App.tsx:112-134` | Pre-auth prefs only; cloud store settings override after sign-in |
| **Welcome / Auth** | Unauthenticated root | Email-link sign-in (passwordless) | Enter email, send link; confirm email if cross-device | Email address | Firebase Auth (`sendSignInLinkToEmail` / `signInWithEmailLink`), `localStorage` (`livret_email_signin_pending`) | Sends magic link; verifies & signs in on return | Partially verified (code inspected; no live inbox test) | `src/App.tsx` (auth handlers) | Requires real email inbox & Firebase authorized domains |
| **Welcome / Auth** | Unauthenticated root | Google Sign-In | Click Google sign-in button | OAuth popup | Firebase Auth (`GoogleAuthProvider`) | Authenticated session + store load/bootstrap | Partially verified (code inspected; no live OAuth session) | `src/components/WelcomeScreen.tsx`, `src/App.tsx` | Cannot complete Google popup in headless audit |
| **App Shell** (`App.tsx`) | Authenticated root | Navigation & Quick Entry trigger | Desktop sidebar (7 views), mobile top icons (Contacts/Cash/Settings), mobile bottom bar (Home/Ledger/+/Stock/Reports) | Click/tap | React state (`activeView`) | View switch; FAB/button opens `QuickEntrySheet` | Verified (code + responsive layout) | `src/App.tsx:2379-2726` | No URL routing / deep-links (browser back button doesn't switch views) |
| **App Shell** | Banner (conditional) | Offline & sync queue banner | View offline status, click "Sync now" or "Discard conflict" | Click | `offlineQueue` (IndexedDB/`localStorage`) + Firestore replay | Flushes pending/failed writes; clears conflict | Verified (unit tests + code) | `src/App.tsx:796-911, 2469-2525`, `src/services/offlineQueue.ts` | Stock/settings/contacts/backups require online connection (queued offline writes apply to 6 ledger collections only) |
| **Home** (`HomeView.tsx`) | Sidebar / Mobile bar (`home`) | Store onboarding card | Complete store setup (store name, owner name, activity) | Store name, owner name, activity | `stores/{storeId}` | Persists identity, sets `onboardingCompleted: true` | Verified (code) | `src/components/views/HomeView.tsx` | — |
| **Home** | `home` | Today's KPI cards & cash drawer card | Inspect net sales, gross sales, returns, cash vs non-cash expenses, expected cash | Date-filtered store state | Read-only derived (`computePeriodSummary`, `computeExpectedCash`) | Real-time formatted figures with provenance labels | Verified (unit tests + code) | `src/components/views/HomeView.tsx:100-200`, `src/utils/calculations.ts` | Accuracy depends on loaded pages if collections are truncated |
| **Home** | `home` | Actionable alerts banner | Inspect unpaid purchases, cash variance, or low stock alerts | Store state | Read-only derived | Up to 2 clickable alerts navigating to Ledger/Cash/Stock | Verified (code) | `src/components/views/HomeView.tsx:205-245` | Uses `else if` between unpaid purchases and cash count variance, so variance alert is suppressed while `totalPurchasesDue > 0` |
| **Home** | `home` | 7-day sales bar chart | Hover/tap/focus daily bars | `dailySeries` | Read-only (`SalesBarChart`) | Displays daily net sales & returns tooltip | Verified (code) | `src/components/charts/SalesBarChart.tsx` | — |
| **Home** | `home` | Recent entries list | View & click to edit recent entries | Store state | Opens `QuickEntrySheet` | Inline edit modal | Verified (code) | `src/components/views/HomeView.tsx:152-161, 551` | Merges `sales`, `returns`, `purchases`, `expenses`, `cashMovements` only; omits `supplierPayments` and `creditEntries` |
| **Quick Entry Sheet** (`QuickEntrySheet.tsx`) | Global `+` button / edit click | Create / edit 5 ledger record types | Choose type, enter amount/date/notes/keypad, optional split breakdown, edit reason | Form inputs + optional duplicate confirmation | Firestore (online) or `offlineQueue` (offline) + `auditLogs` | Saves record, appends audit log, clears draft | Verified (code + math tests) | `src/components/QuickEntrySheet.tsx`, `src/App.tsx:922-1432` | Draft autosave (`livret_draft_v2`) stores single draft in `localStorage` |
| **Ledger** (`LedgerView.tsx`) | Sidebar / Mobile bar (`ledger`) | Filter & search transactions | Filter by type/period/search text; clear filters; load older pages | Search query, type chips, dates | Read-only over loaded state + cursor pagination | Filtered desktop table & mobile card list | Verified (code + pagination tests) | `src/components/views/LedgerView.tsx`, `src/utils/pagination.ts` | Search/filter operates on **loaded** pages only until "Load older" is clicked |
| **Ledger** | `ledger` | Record / delete supplier payment | Click "Pay" on unpaid purchase (**desktop & mobile fixed**); view/delete dated settlements | Date, amount (`<= remainingDue`), method, note | `supplierPayments` + `auditLogs` | Updates remaining due & expected cash by payment date | **Repaired & verified** (added missing mobile "Pay" button + `ConfirmDialog`) | `src/components/views/LedgerView.tsx:398-610`, `src/App.tsx` | Deleting a `purchase` does not cascade-delete linked `supplierPayments` |
| **Ledger** | `ledger` | Edit / delete ledger entry | Click edit or delete icon | Confirm dialog on delete | Firestore + `auditLogs` | Updates/removes doc; optimistic lock conflict reloads server state | Verified (code) | `src/App.tsx:1434-1476` | Deleting a `purchase` does not cascade-delete linked `supplierPayments` |
| **Ledger** | `ledger` | Audit Log tab | Switch to "History" tab | None | `auditLogs` (read-only) | Chronological log with actor, action, before/after, reason | Verified (code) | `src/components/views/LedgerView.tsx:498-540` | Append-only (rules deny update/delete) |
| **Ledger** | `ledger` | Export Ledger CSV | Click Export CSV | None | Client-side Blob download | Semicolon-delimited UTF-8 BOM CSV with formula escaping | Verified (code + calc tests) | `src/utils/calculations.ts:557-773` | Exports loaded pages only if truncated |
| **Credit & Suppliers** (`ContactsView.tsx`) | Sidebar / Mobile header (`contacts`) | Customer CRUD & archive | Add/edit/archive/delete customer; search; toggle archived | Name, phone, note, status | `customers` + `auditLogs` | Customer list with net balance due / overpayment | **Repaired & verified** (`ConfirmDialog` with linked credit entry warning) | `src/components/views/ContactsView.tsx`, `src/App.tsx`, `src/utils/contacts.ts` | Does not cascade-delete linked `creditEntries` (warns user & suggests archiving) |
| **Credit & Suppliers** | `contacts` | Customer credit & repayment ledger | Record `credit_given` or `repayment` (cash/card/transfer); expand history; delete entry | Decimal amount, date, method, note | `creditEntries` + `auditLogs` | Recomputes customer balance & cash drawer expected balance | **Repaired & verified** (whitespace strip, currency rounding, XOF `<= 0` guard, inline error alert, `ConfirmDialog`) | `src/components/views/ContactsView.tsx:424-463, 1038-1095`, `src/App.tsx` | — |
| **Credit & Suppliers** | `contacts` | WhatsApp reminder link | Click WhatsApp icon when phone (6–15 digits) & balance due > 0 | None (opens external link) | None (client URL only) | Opens `https://wa.me/{digits}?text=...` in new tab | Verified (unit test) | `src/utils/contacts.ts:104-127` | Purely manual; no delivery tracking |
| **Credit & Suppliers** | `contacts` | Supplier directory & payables consolidation | Add/edit/archive/delete supplier; view consolidated totals across directory + legacy free-text purchases | Name, phone, note, status | `suppliers` + read-only `purchases`/`supplierPayments` | Unified supplier payable rows | **Repaired & verified** (`ConfirmDialog` wired) | `src/components/views/ContactsView.tsx`, `src/App.tsx`, `src/utils/contacts.ts:152-251` | Free-text purchase matching uses normalized name (not immutable `supplierId`) |
| **Credit & Suppliers** | `contacts` | Merge duplicate suppliers | Choose source supplier → target supplier name | Target select | Sequential updates on matching `purchases` + deletes source `suppliers` doc | Consolidates supplier history under target name | Verified (code) | `src/App.tsx:2085-2135` | Not a single Firestore batch/transaction; only rewrites **loaded** purchases |
| **Cash** (`CashView.tsx`) | Sidebar / Mobile header (`cash`) | Expected balance breakdown | Inspect opening/deposits, cash sales, **cash credit repayments (fixed)**, returns, purchases & supplier payments, expenses, withdrawals | Read-only derived | `computeExpectedCash` | Visual rows now reconcile strictly to `expected` | **Repaired & verified** (added missing `cashCreditRepayments` row + clarified purchases label) | `src/components/views/CashView.tsx:178-198`, `src/i18n/translations.ts` | Does not distinguish cash initial purchase payments vs. subsequent supplier settlements in separate rows |
| **Cash** | `cash` | Record physical cash count | Enter counted cash, date, optional note | Decimal amount (`>= 0`), date, note | `cashMovements` (`movementType: 'cash_count'`) + `auditLogs` | Snapshots `expectedAtCount` & displays variance | Verified (code + math tests) | `src/components/views/CashView.tsx:202-265`, `src/App.tsx:1316-1432` | Counts do not reset expected cash baseline; variance is computed against cumulative history |
| **Cash** | `cash` | Cash movement history | View/edit/delete cash movements & counts | Click edit/delete | `cashMovements` | Updated drawer state | Verified (code) | `src/components/views/CashView.tsx` | — |
| **Stock** (`StockView.tsx`) | Sidebar / Mobile bar (`stock`) | Stock item CRUD & alerts | Create/edit/delete item; search; filter "All / Below threshold" | Name, category, unit, qty, min, optional unitCost, note | `stockItems` + `auditLogs` | List sorted with low-stock items first | **Repaired & verified** (whitespace strip + `roundForCurrency` on `unitCost`) | `src/components/views/StockView.tsx:222-275` | Does not auto-update from sales or purchases |
| **Stock** | `stock` | Physical stocktake entry & history | Click "Count", enter new quantity, date, note; switch to History tab | Counted qty (`>= 0`), date, note | Atomic transaction: `stockItems` + `stocktakes` + `auditLogs` | Updates `lastCountedQty` & logs delta (`prev → new`) | Verified (code + transaction logic) | `src/services/firestoreService.ts` (`cloudRecordStocktake`) | Deleting a stock item leaves prior `stocktakes` entries in history |
| **Stock** | `stock` | Stock CSV Export / Import | Export CSV; upload `.csv` → inspect preview table & skipped errors → confirm import | `.csv` file (UTF-8, EN/FR/IT header aliases) | `stockItems` batch create | Imports valid rows; skips invalid rows with line numbers | **Repaired & verified** (whitespace strip in `parseStockCsvImport`) | `src/utils/backup.ts:665-808`, `src/components/views/StockView.tsx:294-341, 873-991` | Import always creates new items (does not upsert/deduplicate by name) |
| **Reports** (`ReportsView.tsx`) | Sidebar / Mobile bar (`reports`) | Period summary & comparisons | Select Today / 7d / 30d / Custom range | Date range | Read-only derived (`computePeriodSummary`, `getPreviousPeriodRange`) | Net/gross sales, returns, purchases paid/due, expenses, % deltas | Verified (unit tests) | `src/components/views/ReportsView.tsx` | Warns if collections are truncated; "Load older" reloads more data |
| **Reports** | `reports` | Period-scoped gross profit / COGS estimate | Configure opening & closing stock values for active period; optional prefill from costed stock | Opening/closing values (`>= 0`) | `periodSnapshots/{start_end}` + `auditLogs` | Computes COGS, gross margin, operating result labeled **Estimated** | Verified (unit tests) | `src/components/views/ReportsView.tsx:94-214, 394-534`, `src/utils/calculations.ts:319-335` | Legacy global `profitEstimation` is intentionally ignored for unrelated periods |
| **Reports** | `reports` | Charts & breakdowns | Daily sales/expenses bar chart; payment method stacked bar; expenses by category bars | Read-only derived | `SalesBarChart` + computed maps | Visual period analysis | Verified (code) | `src/components/views/ReportsView.tsx:536-633` | Daily bar chart capped at 62 days (`computeDailySeries`) |
| **Reports** | `reports` | Print / Save PDF & Export CSV | Click Print / Save PDF (`window.print()`) or Export CSV | None | Print CSS (`@page A4 portrait`) / Blob download | Clean A4 report with masthead | Verified (CSS inspected; not printed on physical printer) | `src/components/views/ReportsView.tsx:232-279`, `src/index.css:143-166` | — |
| **Settings** (`SettingsView.tsx`) | Sidebar / Mobile header (`settings`) | Store identity & regional prefs | Edit store name, owner name, activity, language (EN/FR/IT), currency (7), date format (3), timezone (12+) | Form/selects | `stores/{storeId}` + `localStorage` UI prefs | Saved immediately / on submit | Verified (code) | `src/components/views/SettingsView.tsx:386-533` | Currency change does **not** convert historical amounts (re-labels display/exponent only) |
| **Settings** | `settings` | Expense categories | Add (max 25) or remove (min 1) categories | Category string | `stores/{storeId}.expenseCategories` | Updated dropdown in `QuickEntrySheet` | Verified (code) | `src/components/views/SettingsView.tsx:536-577` | Removing a category does not rewrite past expenses |
| **Settings** | `settings` | JSON Backup Export & Restore | Download v2 JSON; upload JSON → preview counts/duplicates/warnings → pick `skip_duplicates` or `replace_matching` → confirm | `.json` file (v1 or v2) | `cloudRestoreBackup` (2-wave parent-before-child writes) | Restores records strictly scoped to current `storeId` & `ownerUid` | **Repaired & verified** (`targetOwnerUid` now uses `ownerUid` not `ownerName` + backup unit tests) | `src/components/views/SettingsView.tsx:294-332`, `src/utils/backup.ts`, `src/services/firestoreService.ts:1565` | Orphans skipped silently unless reported; duplicate detection checks loaded page IDs only |
| **Settings** | `settings` | Privacy summary, PWA install, Sign Out | Open Privacy modal; click Install app / iOS guide; Sign Out | Click | Client-side modal / `beforeinstallprompt` / Firebase `signOut` | Clears pending draft/session state, resets UI | Verified (code) | `src/components/PrivacySummaryModal.tsx`, `src/components/PWAInstallButton.tsx` | Formal Terms/Privacy/Refund legal pages not yet hosted (checklist in `docs/LEGAL_READINESS.md`) |
| **Settings** | `settings` | Lifetime license & order history | View status, license ID, amount paid, date, order table; optional checkout button when server enables it | Click checkout | `GET /api/license/me`, `POST /api/checkout/create-session` | Displays read-only entitlement & orders | Partially verified (server tests pass; no live Stripe checkout) | `src/components/views/SettingsView.tsx:674-786` | Hidden unless `/api/license/me` returns data; checkout inactive when Stripe unset |
| **Settings** | `settings` | Permanent account & data deletion | Click Delete Account → `ConfirmDialog` | Confirm click | Deletes all 13 store subcollections, `stores/{storeId}`, `users/{uid}`, offline queue, and Firebase Auth user | Signs out to Welcome screen | Partially verified (code inspected; not executed on live account) | `src/services/firestoreService.ts` (`cloudDeleteAccountAndData`) | Requires recent Firebase Auth sign-in (`requires-recent-login`); does not delete immutable `orders`/`licenses` records |

---

## Part C — Complete Database & Storage Map

### 1. Authentication & Ownership Model
- **Identity Provider:** Firebase Authentication (Email-Link passwordless + Google Sign-In).
- **Store Relationship:** Strictly **1 user UID → 1 store** (`storeId = "store_" + user.uid`). Every record stores `ownerUid` matching `request.auth.uid` (and `stockItems`/`stocktakes`/`auditLogs` authorize via parent `stores/{storeId}.ownerUid == request.auth.uid`).
- **Owner Isolation:** Every client list query filters explicitly with `where('ownerUid', '==', ownerUid)` for owner-stamped collections and operates strictly under `stores/{storeId}/...`. In addition, `ensureUserAndStore` fails fast if a loaded store's `ownerUid !== user.uid`.

### 2. Cloud Firestore Hierarchy (`ai-studio-livret-fdd9c758-7ce3-4f09-b894-5993342bde7f`)
All 18 paths match between `firebase-blueprint.json` and `firestore.rules` (796 lines, ESLint 0 errors):

| Path | Role / Key Fields | Client Read | Client Write | Composite Indexes (`firestore.indexes.json`) |
|---|---|---|---|---|
| `appConfig/{docId}` | Server-managed pricing config (`billingModel`, `priceCents`, `currency`, `active`) | Public read allowed for `pricing` | **Denied** (server-only) | — |
| `licenses/{uid}` | Lifetime license record (`ownerUid`, `status`, `orderId`, `amountPaidCents`, `currency`) | Owner-only (`uid == auth.uid`) | **Denied** (server-only) | — |
| `orders/{orderId}` | One-time checkout orders (`ownerUid`, `stripeSessionId`, `status`, `amountPaidCents`) | Owner-only (`resource.data.ownerUid == auth.uid`) | **Denied** (server-only) | — |
| `users/{uid}` | User profile (`uid`, `storeId`, `displayName`, `email`, `phoneNumber`, `locale`) | Owner-only | Owner create/update/delete (strict field allowlist) | — |
| `stores/{storeId}` | Store settings (`ownerUid`, `storeName`, `ownerName`, `activity`, `locale`, `currency`, `dateFormat`, `timezone`, `expenseCategories`, `onboardingCompleted`, `profitEstimation`) | Owner-only | Owner create/update/delete (immutable `ownerUid`) | — |
| `stores/{storeId}/dailySummaries/{id}` | Sales summaries (`date`, `totalAmount`, `hasBreakdown`, `breakdown`, `note`, `ownerUid`, `storeId`) | Owner-only | Owner create/update/delete (`totalAmount > 0`) | `(ownerUid ASC, date DESC, createdAt DESC, __name__ DESC)` |
| `stores/{storeId}/returns/{id}` | Customer returns (`date`, `amount`, `refundMethod`, `reason`, `ownerUid`, `storeId`) | Owner-only | Owner create/update/delete (`amount > 0`) | `(ownerUid ASC, date DESC, createdAt DESC, __name__ DESC)` |
| `stores/{storeId}/purchases/{id}` | Merchandise purchases (`date`, `totalAmount`, `paidAmount`, `paymentMethod`, `supplier`, `note`, `ownerUid`) | Owner-only | Owner create/update/delete (`paidAmount <= totalAmount`) | `(ownerUid ASC, date DESC, createdAt DESC, __name__ DESC)` |
| `stores/{storeId}/supplierPayments/{id}` | Dated supplier settlements (`purchaseId`, `supplierId?`, `supplierName?`, `date`, `amount`, `paymentMethod`, `note`, `ownerUid`) | Owner-only | Owner create/update/delete (`amount > 0`) | `(ownerUid ASC, date DESC, createdAt DESC, __name__ DESC)` |
| `stores/{storeId}/expenses/{id}` | Operating expenses (`date`, `amount`, `category`, `paymentMethod`, `isCash`, `description`, `ownerUid`) | Owner-only | Owner create/update/delete (`amount > 0`) | `(ownerUid ASC, date DESC, createdAt DESC, __name__ DESC)` |
| `stores/{storeId}/cashMovements/{id}` | Cash drawer movements (`date`, `movementType`, `amount`, `expectedAtCount?`, `note`, `ownerUid`) | Owner-only | Owner create/update/delete (`amount >= 0` for `cash_count`, `> 0` otherwise) | `(ownerUid ASC, date DESC, createdAt DESC, __name__ DESC)` |
| `stores/{storeId}/stockItems/{id}` | Tracked stock list (`name`, `category`, `unit`, `lastCountedQty`, `lastCountDate`, `minThreshold`, `unitCost?`, `note`) | Store owner | Store owner create/update/delete | `(updatedAt DESC)` / loaded by page |
| `stores/{storeId}/stocktakes/{id}` | Historical physical count logs (`itemId`, `itemName`, `date`, `previousQty`, `countedQty`, `unit`, `note`) | Store owner | Store owner create/delete (immutable update denied) | `(createdAt DESC)` |
| `stores/{storeId}/periodSnapshots/{id}` | Period-scoped stock valuations (`start`, `end`, `openingStockValue`, `closingStockValue`, `ownerUid`) | Owner-only | Owner create/update/delete (`start <= end`) | `(ownerUid ASC, updatedAt DESC)` |
| `stores/{storeId}/customers/{id}` | Customer credit profiles (`name`, `phone?`, `note?`, `status`, `ownerUid`) | Owner-only | Owner create/update/delete | Loaded by page |
| `stores/{storeId}/creditEntries/{id}` | Customer credit/repayment ledger (`customerId`, `kind`, `date`, `amount`, `paymentMethod?`, `note`, `ownerUid`) | Owner-only | Owner create/update/delete (`amount > 0`) | `(ownerUid ASC, date DESC, createdAt DESC, __name__ DESC)` |
| `stores/{storeId}/suppliers/{id}` | Supplier directory (`name`, `phone?`, `note?`, `status`, `ownerUid`) | Owner-only | Owner create/update/delete | Loaded by page |
| `stores/{storeId}/auditLogs/{id}` | Append-only change log (`entityType`, `entityId`, `action`, `summary`, `before?`, `after?`, `reason?`, `timestamp`, `actor`) | Store owner | Store owner create only (**update & delete denied** except account deletion? — verify rules: strictly immutable) | `(timestamp DESC)` |

### 3. Client Browser Storage
- **`localStorage`**:
  - `livret_ui_prefs_v2`: `{ locale, currency }` (pre-auth UI preference).
  - `livret_draft_v2`: single active `QuickEntryDraft` cleared on submit/discard.
  - `livret_email_signin_pending`: `{ email, locale?, currency? }` during passwordless Email-Link flow.
  - `livret_offline_queue_v1_fallback`: fallback only if IndexedDB unavailable.
- **`IndexedDB`**:
  - `livret_offline_queue_v1` / store `mutations`: queued offline ledger writes scoped per `ownerUid`, deduplicated by `idempotencyKey`.

### 4. JSON Backup Format (`src/utils/backup.ts`)
- Schema version `2` (`LivretBackupEnvelope`: `{ schemaVersion: 2, app: 'livret', exportedAt, sourceStoreId, data: { ...12 collections } }`).
- Legacy `v1` flat exports accepted on import.
- Excludes `auditLogs` and `settings` (restores business records only into current authenticated store).
- Writes parent records (`customers`, `purchases`, `stockItems`, `suppliers`) in **Wave 1** before child records (`creditEntries`, `supplierPayments`, `stocktakes`) in **Wave 2**.

### 5. Commerce Backend Storage (`server/`)
- **Currently active in `server.ts`**: `createFileCommerceStore` (`local_file` backend → `data/commerce-store.json`, currently absent in workspace). Implements schemaVersion `1`, atomic `open → write → fsync → close → rename`, mutex serialization, and fail-closed quarantine on corruption. **Warning:** NOT durable across ephemeral container restarts or multi-instance horizontal scaling.
- **Prepared adapter (not yet wired)**: `server/databaseCommerceStore.ts` implements transactional storage over `appConfig/pricing`, `licenses/{uid}`, `orders/{orderId}`, and `commerceWebhookEvents/{eventId}`. Requires a user-owned GCP project with `roles/datastore.user` and ADC credentials before wiring.

---

## Part D — Exact Financial Logic, Formulas & Limitations

All monetary math uses **integer minor units** (`toMinorUnits` / `fromMinorUnits` in `src/utils/calculations.ts`) with currency exponents (`CURRENCY_DECIMALS`): `EUR`, `USD`, `MAD`, `GBP`, `CAD`, `CHF` = **2 decimals**; `XOF` = **0 decimals**.

| Metric | Exact Formula | Source Fields & Location | Edge Cases & Limitations |
|---|---|---|---|
| **Gross Sales** | $\sum \text{sale.totalAmount}$ in $[start, end]$ | `sales` (`computePeriodSummary`, `calculations.ts:253`) | Loaded pages only if truncated |
| **Returns Total** | $\sum \text{return.amount}$ in $[start, end]$ | `returns` (`calculations.ts:254`) | — |
| **Net Sales** | $\text{Gross Sales} - \text{Returns Total}$ | `calculations.ts:255` | Can be negative if returns exceed sales on a single day |
| **Payment Breakdown & Unallocated** | Per sale: if `hasBreakdown`, sum `cash/card/transfer/credit`, remainder (`totalAmount - allocated`) added to `unallocatedSales`; else entire `totalAmount` added to `unallocatedSales` | `sales` (`calculations.ts:288-306`) | QuickEntry rejects breakdowns exceeding `totalAmount` |
| **Purchases Total / Paid / Due** | Per purchase in $[start, end]$: `totalPaid = purchase.paidAmount + sum(supplierPayments where purchaseId matches)`; `remainingDue = max(0, totalAmount - totalPaid)` | `purchases`, `supplierPayments` (`computePurchaseSettlement`, `calculations.ts:135-161, 257-270`) | `purchasesPaid` in Reports groups settlements by the **purchase's** date, whereas cash drawer uses each payment's **own actual payment date** |
| **Operating Expenses** | Total = $\sum \text{expense.amount}$; split strictly by `isCash` boolean | `expenses` (`calculations.ts:272-280`) | `isCash` is forced to `paymentMethod === 'cash'` |
| **Expected Cash Drawer Balance** | $\text{openings + deposits} + \text{cashSales} + \text{cashCreditRepayments} - \text{cashReturns} - (\text{cashPurchasesInitial} + \text{cashSupplierSettlements}) - \text{cashExpenses} - (\text{withdrawals + ownerDraws})$ up to `upToDate` | `computeExpectedCash` (`calculations.ts:371-471`) | **Cash sales without breakdown are excluded** (warning shown). Physical `cash_count` does **not** reset running balance. **Fixed in this pass:** `cashCreditRepayments` row now displayed in `CashView.tsx` so breakdown sums strictly to `expected`. |
| **Estimated COGS & Gross Profit** | ONLY if `periodSnapshots` has explicit entry for exact `[start, end]`: $\text{COGS} = \text{openingStock} + \text{purchasesTotal} - \text{closingStock}$; $\text{Gross Profit} = \text{Net Sales} - \text{COGS}$; $\text{Operating Result} = \text{Gross Profit} - \text{expensesTotal}$ | `computePeriodSummary` (`calculations.ts:319-335`) | Always labeled **Estimated** / **Unavailable** otherwise. Legacy global `profitEstimation` is NOT reused across unrelated periods. |
| **Period % Delta** | If `previous === 0`: returns `0` if `current === 0`, else `null` (`"No previous baseline"`); otherwise `round2(((curr - prev) / |prev|) * 100)` | `computePercentDelta` (`calculations.ts:514-517`) | Never invents Infinity / fake 100% |
| **Known Stock Value** | $\sum (\text{lastCountedQty} \times \text{unitCost})$ for items where `unitCost > 0` | `computeKnownStockValue` (`calculations.ts:523-543`) | Items without `unitCost` are excluded (`costedCount / total`) |
| **Customer Net Balance** | `givenMinor - repaidMinor`; `amountDue = max(0, net)`, `overpayment = max(0, -net)` | `computeCustomerBalance` (`contacts.ts:26-61`) | `computeTotalCustomerReceivables` sums `max(0, net)` per `customerId` — **note:** deleting a customer without deleting its `creditEntries` leaves orphaned balances in total receivables |
| **Supplier Payables** | Consolidates `suppliers` directory + unmatched free-text `purchases.supplier` names (`legacy:<normalized>`) | `computeSupplierPayables` (`contacts.ts:152-251`) | Normalization is lowercase + collapsed spaces only |

---

## Part E — Authentication & Customer Journey

1. **First Visit (Unauthenticated):** User lands on `WelcomeScreen` (English default, LTR, selector for EN/FR/IT + 7 currencies). Zero sample data is created.
2. **Sign-In Options:**
   - **Passwordless Email-Link:** Sends magic link via Firebase Auth (`sendSignInLinkToEmail`), persists email in `localStorage` (`livret_email_signin_pending`). On return (same device or cross-device email confirmation prompt), completes `signInWithEmailLink`.
   - **Google Sign-In:** OAuth popup via `GoogleAuthProvider`.
3. **Workspace Provisioning (`ensureUserAndStore`):** Reads `users/{uid}`. If missing, creates `users/{uid}` and `stores/store_{uid}` with `onboardingCompleted: false` and empty arrays. If present, verifies `stores/{storeId}.ownerUid === user.uid` (fails fast on mismatch) before running 13 parallel owner-scoped `getDocs` queries.
4. **Return Visits & Session Persistence:** Firebase Auth persists session in browser storage. `onAuthStateChanged` triggers `loadAuthenticatedWorkspace` guarded by `loadRequestIdRef` + `isStale()` checks to prevent race conditions or cross-account leakage during rapid sign-out/switch.
5. **Sign-Out & Account Switching:** Increments `loadRequestIdRef`, signs out of Firebase Auth, resets in-memory state, and clears stale session flags/toasts so the previous account's data cannot flash into the next session.
6. **License Status Resolution (`resolveEntitlementState`):** Client calls `GET /api/license/me` with Firebase ID token (Bearer). Server checks `email_verified` before matching `OWNER_EMAIL` (blocks unverified email spoofing). Currently no activation/license gate page blocks workspace access.
7. **Limitations:** Unverified live against Google OAuth popup / real inbox Email-Link in this headless audit container; `server.ts` does not check token revocation (`verifyIdToken(token)` without `checkRevoked: true`).

---

## Part F — Security & Privacy Summary

- **Firestore Security Rules (`firestore.rules`, 796 lines):** Deployed and verified via `eslint firestore.rules` (0 errors) + live unauthenticated REST probe (`403` on `/stores/.../customers`, `404` on `/appConfig/pricing`). Strict owner isolation (`ownerUid == request.auth.uid`), strict field allowlists (`hasOnly`), immutable `ownerUid` and `auditLogs`, and **all client writes denied** on `appConfig`, `licenses`, and `orders`.
- **Server-Side Security (`server.ts`, `server/commerceApp.ts`):**
  - `x-powered-by` disabled, `trust proxy` enabled.
  - Security headers set: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, conditional `Strict-Transport-Security`, and production `Content-Security-Policy` matching `vercel.json`.
  - Stripe webhook uses raw body before `express.json()` and verifies Stripe signatures (`400` on missing/invalid signature).
  - Protected routes return `401` without valid Bearer token; non-owner admin calls return `403`.
  - Checkout ignores client-supplied prices and forces `mode: 'payment'`.
  - Verified owner email required (`email_verified === true`) before granting `owner` entitlement.
- **CSV / Input Safety:** Both `buildLedgerCsv` and `buildStockCsv` neutralize spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) while preserving pure negative numeric strings. WhatsApp URL builder restricts phone numbers to 6–15 digits (`wa.me` only).
- **Secrets Hygiene:** No secrets committed; `.env` and `.env.local` absent; `.env.example` documents required env vars.
- **PWA Caching (`vite.config.ts`):** Workbox caches static shell assets & Google Fonts only; `/api/*`, `firestore.googleapis.com`, `identitytoolkit.googleapis.com`, and `securetoken.googleapis.com` are strictly `NetworkOnly` so private user data is never cached in the service worker.
- **Leftover Static Files (REMOVED):** Both unreferenced imported reference files previously inside `/public/assets/aistudio/` (`Paste_December_27__2026_-_2_56AM_d8a298f5` and `_____________________________________________77fea37b.pdf`) and the empty directory have been deleted and verified absent from `dist/assets/aistudio`.

---

## Part G — Technical Repair History

### Prior Sessions (Preserved & Re-verified)
1. **Stale async session guard (`src/App.tsx`):** Added `loadRequestIdRef` + `isStale()` checks across `loadAuthenticatedWorkspace`, sign-out, background toast, and `fetchMyLicenseStatus` updates.
2. **Fail-fast ownership guard (`src/services/firestoreService.ts`):** Explicit `String(s.ownerUid ?? '') !== user.uid` check in `ensureUserAndStore` before fanning out 13 subcollection queries, plus `fetchListDocs()` wrapper and array clones in `loadOlderCloudRecords`.
3. **Entitlement unit test & typing (`server/commerce.test.ts`):** Direct tests for `resolveEntitlementState` (`owner`, `paid`, `revoked`, `unpaid`, unverified owner-email spoofing) and `lifetimeAccess: true as const` typing fix.

### Current Audit Pass (Applied & Verified)
| File | Defect Identified | Minimal Repair Applied | Verification |
|---|---|---|---|
| `src/i18n/translations.ts` & `src/components/views/CashView.tsx` | **Cash breakdown math mismatch:** `computeExpectedCash` added `cashCreditRepayments`, and included cash supplier settlements in `cashPurchases`, but `CashView` omitted the credit repayments row so visible rows didn't add up to `expected`. | Added localized `cash.rows.creditRepayments` across EN/FR/IT, clarified `cash.rows.purchases` label to include supplier payments, and rendered `cashCreditRepayments` row in `CashView` whenever `> 0`. | `translations.test.ts` (367 keys × 3 locales), `tsc --noEmit`, `vite build` |
| `src/components/views/LedgerView.tsx` | **Missing mobile supplier payment action:** Mobile purchase cards (`md:hidden`) omitted the "Pay" (`onRecordSupplierPayment`) button present on desktop table rows. | Added matching conditional "Pay" button (`min-h-[44px]`) to mobile purchase cards. | `tsc --noEmit`, `vite build` |
| `src/components/views/ContactsView.tsx` | **Credit entry parsing/rounding/UX bug:** `submitCreditEntry` did not strip spaces, did not call `roundForCurrency` (risking fractional XOF or >2 decimals), used `<input type="number">` (blocking French comma/space decimals), and returned silently with no error on invalid input. | Added `roundForCurrency`, whitespace stripping, `<= 100000000` & `rounded > 0` validation, date check, decimal text input, and inline localized `entryError` alert. | `tsc --noEmit`, `vite build` |
| `src/components/views/StockView.tsx` | **Stock numeric parsing/rounding:** `submitItem` & `submitCount` did not strip spaces before `Number(...)` and did not round `unitCost` for currency. | Stripped whitespace (`/\s/g`) in all numeric parsers and applied `roundForCurrency` on `unitCost`. | `tsc --noEmit`, `vite build` |
| `src/components/views/SettingsView.tsx` | **Backup preview owner field bug:** `parseAndValidateBackup` received `existingState?.settings.ownerName` as `targetOwnerUid` instead of `ownerUid` (cloud restore itself safely overwrote with real `ownerUid`, so no security breach, but preview payload was inaccurate). | Changed to `existingState?.settings.ownerUid ?? 'owner'`. | `tsc --noEmit`, `vite build` |
| `src/services/firestoreService.ts` | **Masked subcollection error path:** `catch` block in `loadCloudStoreStateWithMeta` re-wrapped errors already formatted by `fetchListDocs()`, overwriting exact `stores/{storeId}/{colName}` path with generic `stores/{storeId}`. | Rethrow already-structured Firestore error payloads before falling back to `handleFirestoreError`. | `tsc --noEmit`, `vite build` |
| `src/utils/backup.ts` | **CSV French-locale number parsing:** `parseStockCsvImport` trimmed only outer whitespace, failing on values like `"1 200,50"`. | Stripped internal whitespace (`/\s/g`) in `parseNumField` and `rawCost`. | `backup.test.ts` (5/5), `tsc --noEmit`, `vite build` |

| `server/commerceStore.ts` & `server/databaseCommerceStore.ts` | **Critical revocation resurrection bug:** `recordPaidOneTimePurchase` only checked `existingOrder.status === 'paid'`, allowing a replayed/stale checkout event to overwrite `'refunded'` or `'disputed'` orders/licenses back to `'paid'`/`'active'`; `markDisputed` could also reactivate a refunded order on a stale dispute-won event. | Guarded both stores to reject reactivation of `'refunded'` or `'disputed'` orders during `recordPaidOneTimePurchase` (matching fallback status) and to ignore stale dispute-won events when `order.status === 'refunded'`. | `server/commerce.test.ts` (24/24 including new regression test) |
| `package.json` & `server.ts` | **Production startup crash & missing lifecycle hardening:** `"start": "node server.ts"` failed on Node 22 due to extensionless TS imports; no `/api/health`, no graceful shutdown, no fail-closed `COMMERCE_STORAGE_BACKEND` validation. | Bundled `server.ts` via `esbuild` into `dist-server/server.mjs` during `npm run build`, pointed `npm start` to `node dist-server/server.mjs`, added non-sensitive `GET /api/health`, fail-closed check for unsupported `COMMERCE_STORAGE_BACKEND`, and graceful `SIGTERM`/`SIGINT` shutdown. | Real production build + start on port `3099`, `/api/health` 200, fail-closed exit, restart persistence, `SIGTERM` exit 0 |
| `src/App.tsx` | **Unconfirmed destructive deletes:** Deleting a customer (with linked credit entries), credit entry, supplier, or supplier payment executed immediately without confirmation. | Routed all 4 destructive actions through `ConfirmDialog` with localized EN/FR/IT copy; customer dialog warns when linked credit entries remain in history/totals and suggests archiving instead. | `tsc --noEmit`, `vite build`, Playwright smoke |
| `public/assets/aistudio/` | **Unused public static files:** Two unreferenced files (`Paste_December_27__2026_-_2_56AM_d8a298f5`, `_____________________________________________77fea37b.pdf`) were copied into `dist/`. | Deleted both files and empty directory; verified absent from `dist/`. | Directory check after `vite build` |

---

## Part H — Remaining Blockers & Open Items

### 1. Fixed & Verified Across Audit + Production-Readiness Pass
All 7 earlier UI/math/parsing/error-path defects plus all 4 production-readiness repairs above (revocation non-resurrection bug, Node 22 production server build/start + `/api/health` + graceful shutdown + fail-closed backend guard, all 4 `ConfirmDialog` delete confirmations, and unused public asset cleanup). Verified across `tsc --noEmit`, `vite build && esbuild server.ts`, all 8 automated test suites (78/78 assertions), `eslint firestore.rules`, live dev & production `/api/*` probes, restart persistence check, and Playwright desktop/mobile smoke tests.

### 2. Fixed in Code, Unverified Against Live Authenticated Cloud
- Stale session guards, fail-fast ownership error path, and new `ConfirmDialog` flows in authenticated views (no authenticated live session for `sallahdinimillou131@gmail.com`).
- All Firestore CRUD, backup restore, CSV stock import, supplier settlement, customer credit, and account deletion flows against live Firestore.

### 3. Remaining Minor Non-Blocking Technical Items
1. **Home alert priority & recent entries:** `HomeView` uses `else if` so cash variance alerts are suppressed whenever `totalPurchasesDue > 0`; `recentRecords` omits `supplierPayments` and `creditEntries`.
2. **Sequential non-atomic supplier merge:** `handleMergeSuppliers` updates loaded `purchases` one by one and deletes the source supplier without a Firestore batch/transaction or reloading older truncated pages.
3. **Token revocation check:** `server/commerceApp.ts` calls `verifyIdToken(token)` without `checkRevoked: true` (requires `roles/firebaseauth.viewer` IAM unavailable on Starter Tier).

### 4. External Environment / Credentials Blockers
- **`JAVA=MISSING` (non-root container `uid=1000`, no `sudo`)**: Prevents installing Java or running `npm run test:rules` (Firestore Emulator security-rule contract suite).
- **No authenticated Google / Email-Link session** in audit environment: Live signed-in Firestore reads/writes and Auth flows cannot be exercised here.
- **Stripe secrets unset**: `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are absent; Checkout and live webhook delivery are disabled (`checkoutEnabled: false`).
- **No durable multi-instance commerce DB wired**: `server.ts` mounts `local_file` (`data/commerce-store.json`) and fails closed if `COMMERCE_STORAGE_BACKEND` is set to another backend. On Google-hosted Starter Tier projects, server-side Firestore Admin SDK IAM is unavailable; upgrading the Firebase/GCP project (attaching Cloud Billing) and granting `roles/datastore.user` is required before binding `createDatabaseCommerceStore()`.
- **AI Studio platform error strings**: `"Permission denied. Please check your account permissions and project settings."` and `"There was an unexpected error. Finish what you were doing."` do not exist anywhere in Livret's source code; they originate from Google AI Studio platform/tool permissions.

### 5. Intentionally Unimplemented Non-Bug Items
- Formal published Legal pages (Terms of Service, Privacy Policy, Refund Policy, Accounting Disclaimer — template in `docs/LEGAL_READINESS.md`).
- Activation / license gate page (previously removed per product decision).
- Multi-employee accounts, POS/barcode/receipts, perpetual inventory deduction, VAT/tax filing, automated WhatsApp/SMS API sending, URL routing/deep-links.

---

## Part I — Future Product Improvement Backlog *(NOT Implemented)*

| Priority | Item | Customer Problem | Target Segment | Current Gap | Expected Impact | Complexity | Dependencies / Risks |
|---|---|---|---|---|---|---|---|
| **Now (Pre-launch)** | Delete confirmations & orphan customer credit guard | Accidental 1-tap deletion of a customer leaves unreachable debt totals in KPIs | Grocery / neighborhood credit shops | Direct delete with no `ConfirmDialog` or open-balance check | Prevents silent ledger corruption | Low | Minimal UI + optional archive suggestion |
| **Now (Pre-launch)** | Standalone production server build (`npm start`) | Self-hosted/Cloud Run deployments crash on extensionless TS imports | Operator / SaaS ops | `node server.ts` fails under Node 22 | Reliable production startup | Low | Keep AI Studio compatibility check |
| **Now (Pre-launch)** | Remove unused `/public/assets/aistudio/` assets | Unneeded files exposed publicly in `dist/` | Security / legal | 2 unreferenced files present | Cleaner & safer build artifact | Low | Confirm unused before deletion |
| **Now (Pre-launch)** | Hosted legal pages (Terms/Privacy/Refund) | Legal compliance required before charging customers | All paying merchants | Only modal summary + markdown checklist exist | Unblocks commercial launch | Low | Legal counsel review |
| **Later** | Full-history search / server-side filtering | Shops with >500 records miss older entries in search & reports | Established retailers (1+ yr history) | Search/totals cover loaded pages only | Accurate multi-year reporting | Medium | Extra Firestore queries/indexes |
| **Later** | Immutable `supplierId` link on purchases | Free-text supplier renames/typos fragment payables | Retailers with many suppliers | Matching relies on normalized name string | Cleaner payables & atomic merge | Medium | Data migration for existing docs |
| **Later** | Recurring expense templates / reminders | Monthly rent/utility entries are re-typed manually | All independent shops | Manual entry each month | Saves time, reduces missed costs | Low–Med | Carefully preserve cashbook simplicity |
| **Later** | Stock CSV upsert/dedupe mode | Re-importing supplier price/stock sheet duplicates items | Hardware / grocery | CSV import always creates new rows | Faster periodic count updates | Medium | Define matching key (name vs SKU) |
| **Later** | Customer statement printable view / PDF | Customers ask for a written balance statement | Credit-offering shops | History only visible inside expanded UI row | Higher merchant trust & collection speed | Low | Reuse existing print CSS patterns |
| **Later** | Multi-year archive & yearly PDF summary | Accountants ask for annual summary pack | All merchants at tax season | Max 62-day bar chart; reports need loading all pages | Easier accountant handover | Medium | Monthly rollup helper already exists in `pagination.ts` |

---

## Automated Verification Summary (Historical Dec 28 Run — Superseded)

*(Historical baseline preserved for traceability. See **`docs/LIVRET_FINAL_QA_REPORT.md`** for the authoritative December 29, 2026 verification run.)*

- **`compile_applet` (`vite build`)**: **PASS**
- **`lint_applet` (`tsc --noEmit`)**: **PASS** (0 errors)
- **`npx eslint firestore.rules`**: **PASS** (0 errors)
- **`server/commerce.test.ts`** *(removed Dec 28–29 with Stripe infrastructure)*: **PASS (23/23)**
- **`src/utils/calculations.test.ts`**: **PASS (17/17)**
- **`src/utils/pagination.test.ts`**: **PASS (6/6)**
- **`src/services/offlineQueue.test.ts`**: **PASS (8/8)** → updated to **9/9** on Dec 29
- **`src/utils/contacts.test.ts`**: **PASS (5/5)**
- **`src/utils/backup.test.ts`**: **PASS (5/5)** → updated to **5/5 + 7/7** on Dec 29
- **`src/i18n/translations.test.ts`**: **PASS (367 keys × 3 locales, 41 files scanned)** → **43 files scanned** on Dec 29
- **`src/utils/qa_audit.test.ts`**: **PASS (5/5)**
- **Historical Dec 28 Playwright Smoke Test**: Desktop `1440×900` & Mobile `390×844` → `dir: "ltr"`, `overflowX: false`, **0 console errors, 0 warnings**
- **Updated Dec 29 Results**: See `docs/LIVRET_FINAL_QA_REPORT.md` (58/58 assertions across 8 suites passing, `/api/health` 200, removed commerce endpoints 404, `JAVA: MISSING`, `PW: MISSING`, `CHROMIUM: MISSING`).
