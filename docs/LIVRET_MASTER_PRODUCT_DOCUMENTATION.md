# Livret — Master Product Documentation

**Document Version:** 1.1  
**Inspection Date:** December 29, 2026  
**Product Name:** Livret — Daily Shop Ledger  
**Release Verdict (from Engineering Verification):** `READY FOR STAGING & MANUAL VERIFICATION — EXTERNAL TEST BLOCKERS REMAIN`  
**Supported Languages:** English (`en`, default), French (`fr`), Italian (`it`) — strictly left-to-right (LTR); no Arabic/RTL  
**Commercial Model:** External manual payment only (zero Stripe, checkout, pricing, subscriptions, or billing UI); access controlled by owner-managed `/authorizedUsers/{emailKey}` allowlist enforced in `firestore.rules`  

> **Scope & Accuracy Notice**  
> This documentation describes the **actual inspected Livret codebase**, verified against source files, security rules, automated tests, production server probes, and real browser captures. It does **not** describe an imagined or future roadmap product. Every major feature and claim carries an explicit verification label:
> - **`Verified`** — Confirmed directly in code and exercised via automated tests, static checks, server probes, or live browser capture.
> - **`Partially verified`** — Confirmed in code and unit/contract tests (or desktop unauthenticated UI), but not executed end-to-end against a live signed-in cloud account or Firestore Emulator.
> - **`Not verified`** — Present in code, but live runtime execution was blocked in this environment.
> - **`Not implemented`** — Does not exist in the current application.
> - **`Requires external configuration`** — Implemented in code, but inactive until external credentials, IAM roles, or owner settings are provisioned.

---

## Companion Documents

| Document | Path | Purpose |
|---|---|---|
| Master Product Documentation (this file) | `docs/LIVRET_MASTER_PRODUCT_DOCUMENTATION.md` | Complete product, functional, calculation, security, and verification reference. |
| Customer User Manual | `docs/LIVRET_CUSTOMER_USER_MANUAL.md` | Step-by-step operating guide written for non-technical shop owners. |
| Marketing & Sales Reference | `docs/LIVRET_MARKETING_REFERENCE.md` | Evidence-based positioning, audience fit, comparisons, use cases, FAQs, and copy. |
| Technical Architecture Reference | `docs/LIVRET_TECHNICAL_ARCHITECTURE_REFERENCE.md` | System design, Firestore schema, APIs, security controls, offline sync, build & deployment. |
| Screenshot & Booklet Plan | `docs/LIVRET_SCREENSHOT_AND_BOOKLET_PLAN.md` | Real captured screenshots, manual capture checklist, diagrams, and booklet layout guide. |

---

## 1. Executive Product Overview

### 1.1 In Simple Terms
**Livret** is a digital daily cashbook and management ledger built for **one shop owner running one independent shop**. Instead of writing daily totals into paper notebooks or fragile spreadsheets, the owner opens Livret on a phone, tablet, or computer, enters daily sales summaries, returns, purchases, expenses, cash movements, customer credit notes, supplier payments, and periodic stock counts, and immediately sees:
- How much the shop sold (gross and net of returns).
- How much cash *should* be in the register right now—and whether a physical count matches or differs.
- Which suppliers still have unpaid purchase balances and which regular customers owe credit.
- A summary report for any chosen period, printable to A4/PDF or exportable to CSV and versioned JSON backup (`v2`, 12 data collections; excludes settings and audit history).

New accounts start **completely empty** (`€0.00` or chosen currency equivalent). There is no fake sample data mixed into a real shop's books.

### 1.2 Professional Business & Technical Summary
Livret is a **cloud-backed, single-owner daily financial ledger and cashbook Progressive Web App (PWA)** built with React 19, Vite 8, Tailwind CSS v4, TypeScript (strict), Firebase Authentication (passwordless Email-Link and Google Sign-In), Cloud Firestore (owner-only security rules + manual `/authorizedUsers/{emailKey}` allowlist across 13 store subcollections), an Express 4 server for `/api/health` and static SPA serving, and `vite-plugin-pwa` for installability and static-shell caching. All sales occur externally outside the application.

Livret is **intentionally NOT**:
- A barcode point-of-sale (POS) or receipt-printing checkout register.
- An ERP, warehouse management system, or automatic real-time SKU-deduction inventory engine.
- A restaurant/table-ordering system.
- A multi-employee platform with staff logins, shifts, or role-based access control (RBAC).
- Certified statutory accounting, VAT/GST e-invoicing, payroll, or tax-filing software.

---

## 2. Discrepancies Found Against Earlier Documentation

During inspection of the actual code versus earlier audit/UI text, the following concrete discrepancies were identified and are accurately corrected across this documentation package:

1. **Home Dashboard Sales Chart Window (`HomeView.tsx` vs. earlier audit doc):**
   - Earlier `docs/LIVRET_FINAL_PRODUCT_AND_TECHNICAL_AUDIT.md` (line 55) described the Home dashboard chart as a *"7-day sales bar chart"*.
   - **Actual implementation** (`src/components/views/HomeView.tsx` and `src/i18n/translations.ts`): It renders a **`Last 14 days`** (`daily14`) daily net sales bar chart (`chartStart = shiftDaysISO(today, -13)`).
2. **Privacy Modal Disclaimer Wording (`src/components/PrivacySummaryModal.tsx`):**
   - **Resolved (Dec 28–29, 2026):** Removed `"prototype"` wording and Stripe references across EN/FR/IT; updated copy to reflect external manual purchase, manual access activation, owner isolation, and exact 12-collection JSON backup scope.
3. **Home Alerts & Recent Activity (`HomeView.tsx`):**
   - **Alerts resolved (Dec 28–29, 2026):** Changed `else if` to `if` so cash count variance is no longer hidden when `totalPurchasesDue > 0` (displays up to **3 simultaneous alerts**).
   - The Home `Recent records` list (top 5 by `createdAt`) merges `sales`, `returns`, `purchases`, `expenses`, and `cashMovements` only—it omits `supplierPayments` and `creditEntries`. Both remain visible in their respective sections (`Ledger`, `Cash register`, and `Credit & Suppliers`).
4. **Captured Public Privacy Modal Screenshot:**
   - `docs/screenshots/04-privacy-modal-desktop.png` (captured Dec 28, 2026) predates the latest `PrivacySummaryModal` update and should be recaptured once a browser with Playwright/Chromium is available.

---

## 3. Navigation & Application Structure

| Surface | Exact Labels in Code | Access / Layout | Verification Status |
|---|---|---|---|
| **Welcome / Landing & Sign-In** | Top nav: `Overview`, `How it works`, `Security`, language selector (`EN` / `FR` / `IT`), `Sign in`. Footer opens `Privacy & data summary`. | Unauthenticated desktop & mobile landing page (`WelcomeScreen.tsx`). | `Verified` (real desktop hero, full page, mobile, and privacy modal captured) |
| **Desktop Sidebar** | 7 views: `Home`, `Ledger`, `Credit & Suppliers`, `Cash register`, `Periodic stock`, `Reports`, `Settings` | Fixed left navigation rail on desktop viewports. | `Partially verified` (code + build verified; live signed-in render not executed) |
| **Mobile Top Bar** | Icon buttons: `Contacts` (`Credit & Suppliers`), `Cash` (`Cash register`), `Settings` | Compact header on narrow mobile viewports. | `Partially verified` (code verified) |
| **Mobile Bottom Bar** | `Home`, `Ledger`, centered `+` **Quick Entry** button, `Stock`, `Reports` | Fixed bottom navigation bar with safe-area padding (`pb-safe`). | `Partially verified` (code verified) |

---

## 4. Complete Page-by-Page & Feature Inventory

Every feature below lists its **exact purpose, entry point, inputs, behavior, outputs, storage/persistence, dependencies, user limitations, technical notes, and verification status**.

### 4.1 Welcome Screen, Sign-In & Onboarding

| Attribute | Detail |
|---|---|
| **Feature** | Unauthenticated landing page, pre-sign-in language/currency selection, passwordless Email-Link Sign-In, Google Sign-In, and cross-device Email-Link confirmation. |
| **Screen / Location** | Root `/` when signed out (`src/components/WelcomeScreen.tsx`). |
| **Inputs & Controls** | Language selector (`English`, `Français`, `Italiano`), currency selector (`EUR`, `USD`, `GBP`, `CHF`, `CAD`, `MAD`, `XOF`), email address input + send sign-in link button, `Continue with Google` button, cross-device email confirmation form (when opening an email link on a different device/browser), `Privacy & data summary` footer trigger. |
| **Business Logic** | Validates email format before calling Firebase Auth. Maps Firebase Auth error codes (`auth/invalid-email`, `auth/operation-not-allowed`, `auth/unauthorized-domain`, `auth/too-many-requests`, `auth/expired-action-code`, `auth/invalid-action-code`, `auth/popup-closed-by-user`, `auth/cancelled-popup-request`) to localized EN/FR/IT messages. Cross-device links prompt the user to re-enter the email address to prevent link hijack. |
| **External Services** | Firebase Authentication (Email-Link & Google OAuth popup). Requires Firebase Console authorized domains and sign-in providers to be enabled. |
| **Outputs** | Authenticated Firebase session bound to one verified UID; creates empty workspace (`stores/store_{uid}` and `users/{uid}`) on first sign-in. |
| **Limitations** | Does not support phone/SMS sign-in or password-based accounts in the UI (`phoneLinked` field exists in defaults as `false`). No staff accounts or multi-user invites. |
| **Verification Status** | Landing UI & Privacy modal: **`Verified`** (real screenshots). Live Google OAuth / Email-Link round-trip: **`Not verified`** (requires interactive session credentials). |

### 4.2 Home Dashboard (`HomeView.tsx`)

| Attribute | Detail |
|---|---|
| **Feature** | Daily shop overview, lightweight onboarding setup card, getting-started checklist, alerts, 14-day sales chart, and recent entries feed. |
| **Screen / Location** | Sidebar/bottom tab `Home`. |
| **Sub-features & Exact Controls** | 1. **`Personalize your shop` card**: Shown while store name or owner name is generic (`'my shop'`, `'ma boutique'`, `'il mio negozio'`, `'owner'`, `'propriétaire'`, `'titolare'`, or empty). Edits store name, owner name, and activity (`grocery`, `general_retail`, `bakery_depot`, `hardware`, `other`). Dismissible via `localStorage`.<br>2. **`Getting started checklist`**: 4 steps — *Name your shop*, *Record your opening cash*, *Log your first daily sale summary*, *Optional: add a stock item to count*. Auto-hides once 3+ items are complete or dismissed.<br>3. **KPI Summary Cards**: Today's / period Net Sales, Cash Expected, Expenses, Supplier Balance Due, Customer Receivables.<br>4. **Alerts Panel** (up to **3** shown simultaneously): Unpaid supplier balance warning, cash count variance warning, and low-stock alert (`lastCountedQty <= minThreshold`).<br>5. **14-Day Sales Bar Chart**: Daily net sales bars covering `[today - 13 days, today]` (`daily14`).<br>6. **Recent Records**: Latest 5 records ordered by `createdAt` across `sales`, `returns`, `purchases`, `expenses`, and `cashMovements`. |
| **Persistence** | Reads live store state from Firestore; onboarding card/checklist dismissal flags stored in browser `localStorage`. |
| **Known Limitations** | `Recent records` omits `supplierPayments` and `creditEntries`. If older pages are not loaded, KPIs reflect loaded records only (banner notes truncation when applicable). |
| **Verification Status** | **`Partially verified`** (code verified; math helpers unit-tested; live signed-in render not executed). |

### 4.3 Quick Entry Sheet (`QuickEntrySheet.tsx`)

| Attribute | Detail |
|---|---|
| **Feature** | Unified modal/bottom sheet for creating or editing daily ledger entries from anywhere in the app. |
| **Entry Types (5)** | 1. **`Daily sales`**: Total amount, date, optional payment split (`cash`, `card`, `transfer`, `credit` — remainder tracked as `Unallocated`), optional note.<br>2. **`Customer return`**: Amount, date, refund method (`cash`, `card`, `transfer`, `credit`), optional reason.<br>3. **`Merchandise purchase`**: Total amount, date, initial amount paid (`0` to `totalAmount`), payment method, optional supplier name (typed or picked from directory), optional note.<br>4. **`Expense`**: Amount, date, category (from shop's custom list, default 7 categories), payment method (`isCash` forced to `paymentMethod === 'cash'`), optional description.<br>5. **`Cash movement`**: Type (`opening`, `deposit`, `withdrawal`, `owner_draw`), amount, date, optional note. *(Note: `cash_count` is recorded inside `Cash register`, not inside Quick Entry.)* |
| **Smart Helpers** | Optional on-screen **`NumericKeypad`** for touch entry. **Draft autosave** (`livret_draft_v2` in `localStorage`) with `"Unsaved draft restored."` banner. **Duplicate warning** (`findPotentialDuplicateEntry` checks same date, amount, and context before saving). Optional **`Reason for edit`** saved into append-only `auditLogs` when modifying an existing entry. |
| **Offline Behavior** | When offline, saves into the browser's IndexedDB offline queue (`livret_offline_queue_v1`) with `localStorage` fallback and replays automatically upon reconnection. |
| **Verification Status** | **`Partially verified`** (code, validation, calculations, and offline queue unit-tested; live modal click-through not executed). |

### 4.4 Ledger & Audit History (`LedgerView.tsx`)

| Attribute | Detail |
|---|---|
| **Feature** | Chronological list of all financial transactions with filtering, search, inline editing, deletion confirmation, supplier settlement shortcut, pagination, and append-only audit trail viewer. |
| **Controls** | Type filter tabs (`All`, `Sales`, `Returns`, `Purchases`, `Expenses`, `Cash`, supplier payments), date range filters, text search, edit action, delete action (triggers `ConfirmDialog`), **`Pay`** button on unpaid purchases (both desktop table rows and mobile purchase cards), **`Load older records`** pagination trigger, and **`Audit history`** drawer/tab. |
| **Data Rules** | Each page loads `500` docs (with `pageSize + 1` lookahead to detect whether more exist); `auditLogs` and `stocktakes` load `250` docs per page. Edits create an immutable `auditLogs` entry recording `action`, `summary`, optional `before`/`after` snapshots, optional `reason`, `actor`, and server timestamp. |
| **Limitations** | Deleting a purchase with linked `supplierPayments` does not automatically cascade-delete those payment records in Firestore (handled conservatively to avoid silent history loss). |
| **Verification Status** | **`Partially verified`** (pagination and math unit-tested; live Firestore pagination not executed). |

### 4.5 Credit & Suppliers (`ContactsView.tsx`)

| Attribute | Detail |
|---|---|
| **Feature** | Lightweight directory for regular **Customers (credit book)** and **Suppliers**, tracking who owes the shop and who the shop owes. |
| **Customer Credit Book** | Create/edit/archive/delete customer profiles (name, optional phone, optional note, status `active` / `archived`). Record **`credit_given`** and **`repayment`** (`cash`, `card`, `transfer` only — repayments cannot be `credit`). Computes per-customer net balance (`credit_given - repayment`), `amountDue`, and `overpayment`. Manual **WhatsApp reminder** button (`wa.me` link with pre-filled message — user reviews and sends manually; **no automated SMS/WhatsApp API**). |
| **Suppliers Directory** | Create/edit/archive/delete supplier profiles (name, optional phone, optional note, status `active` / `archived`). Surfaces **legacy free-text supplier names** found on older purchases so owners can **promote** them into formal directory entries or **merge duplicate supplier names** across their **entire purchase & supplier-payment history** (`cloudMergeSupplierPurchases`). Links purchases & remaining due amounts. |
| **Data Safety** | Deleting a customer triggers a localized **`ConfirmDialog`** warning that linked `creditEntries` remain in history/totals and recommending **Archive** instead. Credit entry, supplier, and supplier payment deletes also require `ConfirmDialog` confirmation. |
| **Validation** | Whitespace stripping, `roundForCurrency` rounding (0 decimals for `XOF`, 2 decimals otherwise), post-rounding `<= 0` rejection (e.g., rejects `0.4` in `XOF`), decimal text input support, and inline error feedback. |
| **Known Limitations** | Deleting a customer does not cascade-delete linked `creditEntries`. Full-history supplier merge scans paginated batches and deletes the source supplier only after all matching `purchases` and `supplierPayments` updates succeed. |
| **Verification Status** | **`Partially verified`** (contacts math, rounding, and XOF edge cases unit-tested; live Firestore CRUD not executed). |

### 4.6 Cash Register (`CashView.tsx`)

| Attribute | Detail |
|---|---|
| **Feature** | Tracks expected cash-in-drawer balance across all cash-affecting entries, lets the owner record physical cash counts, and displays cash variance. |
| **Visible Breakdown Lines** | Opening float + Deposits, Cash sales (with breakdown only), Cash credit repayments, minus Cash returns, minus Cash purchases (initial paid) & cash supplier settlements, minus Cash expenses, minus Withdrawals & Owner draws = **Expected cash**. |
| **Physical Cash Count** | Dedicated form inside `Cash register` saves a `cash_count` document storing `amount` (counted physical cash) and `expectedAtCount` (snapshot at count time). Variance = `counted - expectedAtCount`. **Does NOT reset** the running `Expected cash` baseline. |
| **Important Warning Banner** | If any daily sale summary was entered **without a payment breakdown** (`hasBreakdown: false`), CashView displays a warning banner explaining that those unbroken sales are **excluded from Expected cash** until a breakdown is entered. |
| **Verification Status** | **`Partially verified`** (all cash formula lines incl. `cashCreditRepayments` verified in code and `calculations.test.ts`). |

### 4.7 Periodic Stock (`StockView.tsx`)

| Attribute | Detail |
|---|---|
| **Feature** | Lightweight periodic inventory list and count log. **Not** an automated POS stock-deduction engine. |
| **Capabilities** | Add/edit/delete stock items (`name`, `category`, `unit`, `lastCountedQty`, `lastCountDate`, `minThreshold`, optional `unitCost`, optional `note`). Record physical **stock counts** (updates item's `lastCountedQty`/`lastCountDate` and appends an immutable `stocktakes` history entry). View low-stock items (`lastCountedQty <= minThreshold`, strictly inclusive). View **Known stock value** (sum of `lastCountedQty × unitCost` only for items with `unitCost > 0`). **Export Stock CSV** (UTF-8 BOM, formula-injection sanitized) and **Import Stock CSV** (preview before confirming). |
| **Known Limitations** | Sales and purchases do **not** automatically subtract or add item quantities—quantities change only when the owner logs a count or edits an item. **Stock CSV import always adds new items only** (no update/upsert); the preview displays an explicit add-new-only notice, amber duplicate warnings/row highlights (matching existing items or intra-CSV duplicates), and enforces numeric upper bounds (`<= 10,000,000` for qty and unit cost). Internal whitespace numbers like `"1 200,50"` are supported and rounded to currency decimals. |
| **Verification Status** | **`Partially verified`** (parsing, rounding, CSV sanitization verified in unit tests; live Firestore stocktake batch not executed). |

### 4.8 Reports & Printable A4/PDF (`ReportsView.tsx`)

| Attribute | Detail |
|---|---|
| **Feature** | Period-based financial summary, comparison deltas, payment mix, expense breakdown, period-scoped gross margin/operating result estimate, and print/PDF export. |
| **Period Selector** | Choose custom or preset date ranges. Compares against the previous period of equal length. When previous period is `0` and current `> 0`, delta returns `null` and displays `"No baseline in previous period"` instead of `Infinity%` or fake `100%`. |
| **Charts & Breakdowns** | Daily chart series (capped at `62` days: `Math.min(daysBetween, 62)`), sales by payment method (`cash`, `card`, `transfer`, `credit`, `unallocated`), expenses by category, purchases & paid amounts. |
| **Date-Basis Distinction** | In **Reports**, `PurchasesPaid` groups settlements by the **purchase's** date. In **Cash register**, settlements affect cash on the **actual payment date**. |
| **COGS & Margin Estimate** | Formula: `COGS = Opening stock + Purchases - Closing stock`. Displayed **only** when an exact `periodSnapshots` document matches `[start, end]`. Legacy global `profitEstimation` settings are **never** silently reused across unrelated date ranges. Always labeled **`Estimated`** or **`Unavailable`**. |
| **Print / Save PDF** | Dedicated `@page { size: A4 portrait; margin: 14mm 12mm; }` and `@media print` CSS hides navigation chrome (`print:hidden`) and prevents awkward mid-section breaks (`break-inside: avoid`). Uses browser native Print → Save as PDF. |
| **Verification Status** | **`Partially verified`** (formulas and delta edge cases unit-tested; physical print/PDF visual output not captured in this environment). |

### 4.9 Settings, Backup/Restore, PWA & Account Deletion (`SettingsView.tsx`)

| Attribute | Detail |
|---|---|
| **Feature** | Store profile, localization, currency, expense categories, JSON backup/restore, CSV ledger export, PWA installation prompt, privacy summary, and permanent account deletion. |
| **Store Configuration** | Store name, owner name, activity type, language (`en`, `fr`, `it`), currency (`EUR`, `USD`, `GBP`, `CHF`, `CAD`, `MAD`, `XOF` — **warning: changing currency does NOT convert historical figures!**), date format (`YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY`), timezone (12 built-in zones + current browser timezone if outside list), custom expense categories (`min 1`, `max 25`). |
| **Data Portability** | **Ledger CSV export** (UTF-8 BOM, RFC-4180 escaped, formula-injection sanitized). **JSON Backup `v2` export** (accepts legacy `v1` on import; excludes `settings` and `auditLogs`). **JSON Restore** previews counts and validates schema before applying in **2 waves** (parents: `customers`, `purchases`, `stockItems`, `suppliers` before children: `creditEntries`, `supplierPayments`, `stocktakes`). Modes: `skip_duplicates` (default) or `replace_matching`. Duplicate check compares loaded pages only. |
| **Cloud Backup Note** | Settings accurately notes that automated scheduled cloud backups require a Firebase Blaze plan (`Not implemented` in app). |
| **PWA Install** | `PWAInstallButton.tsx` offers native install prompt (`beforeinstallprompt`) on supported Chromium browsers and localized manual instructions modal for iOS Safari (*Share → Add to Home Screen*). |
| **Permanent Account Deletion** | `cloudDeleteAccountAndData` deletes store subcollections, store document, user profile, local offline queue, and Firebase Auth account. Requires recent authentication (`MAX_SAFE_REAUTH_AGE_MS = 4.5 min`). |
| **Verification Status** | Backup/restore & CSV: **`Verified`** (unit tests). Privacy modal: **`Verified`** (real screenshot). Live account deletion & real-device iOS/Android PWA install: **`Not verified`**. |

### 4.10 Offline Mode & Sync Queue (`offlineQueue.ts`)

| Attribute | Detail |
|---|---|
| **What Works Offline** | Viewing the cached app shell and previously loaded in-memory records; creating/saving entries in **6 collections only**: `dailySummaries`, `returns`, `purchases`, `supplierPayments`, `expenses`, and `cashMovements`. |
| **What Requires Online** | Stock items & stocktakes, settings changes, customer & supplier directory changes, credit entries, period snapshots, JSON restore, and deletions. |
| **Queue Mechanics** | Stored locally (`livret_offline_queue_v1`). Auto-flushes when back online with exponential backoff (`2s` base, `60s` max). Surfaces conflicts instead of silently overwriting newer cloud edits. On `auth_blocked` (`permission-denied` from suspension/revocation), stops flushing immediately and preserves pending items without burning retry backoff. |
| **Verification Status** | **`Partially verified`** (`9/9` unit tests passing incl. `auth_blocked` test; live airplane-mode browser test not executed). |

---

## 5. How Modules Connect (Manual vs. Automatic vs. Unlinked)

| Action / Entry | Manual Input | Automatically Calculated | Saved / Synced | Requires Confirmation | NOT Automatically Linked |
|---|---|---|---|---|---|
| Daily sale summary (with breakdown) | Total, date, payment split | Unallocated remainder, net sales, 14-day chart, expected cash (`cash` part) | Firestore (+ offline queue) | Duplicate warning if matching entry exists | Does **not** deduct stock items; does **not** create customer credit entries |
| Daily sale summary (no breakdown) | Total, date | Net sales, 14-day chart | Firestore (+ offline queue) | Warning banner in Cash register | **Excluded from Expected cash** until split is entered |
| Customer return | Amount, date, refund method | Net sales reduced; Expected cash reduced if `cash` | Firestore (+ offline queue) | Duplicate warning | Does **not** add back stock quantities |
| Merchandise purchase | Total, initial paid, method, supplier | Remaining due, supplier balance, period COGS (if snapshot exists) | Firestore (+ offline queue) | Duplicate warning | Does **not** add stock item quantities |
| Supplier payment | Purchase link, amount, date, method | Purchase remaining due reduced; Cash reduced on *payment date*; Reports `PurchasesPaid` grouped by *purchase date* | Firestore (+ offline queue) | Delete uses `ConfirmDialog` | Deleting purchase does **not** auto-delete payments |
| Expense | Amount, date, category, method | `isCash` forced to `method === 'cash'`; Expected cash & operating result | Firestore (+ offline queue) | Duplicate warning | — |
| Cash movement / Physical count | Type/amount or counted cash | Expected cash balance & count variance | Firestore (movements offline-capable) | — | Physical count does **not** reset Expected cash baseline |
| Customer credit given / repayment | Customer, amount, date, method (repayment) | Customer net balance, `amountDue`, `overpayment`; cash repayment adds to Expected cash | Firestore (online) | Delete uses `ConfirmDialog` | Does **not** auto-create a daily sale summary |
| Stock item / Stocktake | Item details, counted qty, unit cost | Low-stock alert (`qty <= minThreshold`), Known stock value (`unitCost > 0`), immutable stocktake log | Firestore (online) | — | Does **not** update automatically from sales/purchases |

---

## 6. Financial Formulas & Worked Numerical Examples

All monetary arithmetic uses integer minor units (`toMinorUnits` / `roundForCurrency`) so floating-point rounding drift (e.g., `0.1 + 0.2 = 0.30000000000000004`) cannot corrupt balances.

- **Currencies with 2 decimals:** `EUR`, `USD`, `GBP`, `CHF`, `CAD`, `MAD` (1 unit = 100 minor units).
- **Currency with 0 decimals:** `XOF` (West African CFA franc; 1 unit = 1 minor unit; sub-unit values like `0.4` round to `0` and are rejected).

### Example 1: Daily Sale With Split vs. Unallocated Remainder
- Shop records a daily sale summary of **`€500.00`**.
- Breakdown entered: Cash `€300.00`, Card `€120.00`, Transfer `€0.00`, Credit `€50.00`.
- `Unallocated = €500.00 - (€300.00 + €120.00 + €0.00 + €50.00) = €30.00`.
- **Effect:** Gross sales = `€500.00`; Cash added to Expected cash = **`€300.00`** (only the cash portion). If **no** breakdown were entered (`hasBreakdown: false`), Gross sales would still be `€500.00`, but Cash added to Expected cash would be **`€0.00`** with a warning banner in Cash register.

### Example 2: Purchase + Later Supplier Settlement (Cash Date vs. Report Date)
- **Dec 10:** Purchase of `€400.00` (`initialPaid = €150.00` in cash). Remaining due = `€400.00 - €150.00 = €250.00`.
- **Dec 15:** Owner logs a supplier payment of `€100.00` in cash linked to the Dec 10 purchase.
- New remaining due = `max(0, €400.00 - (€150.00 + €100.00)) = €150.00`.
- **Important distinction:**
  - **Cash register** reduces cash by `€150.00` on **Dec 10** and by `€100.00` on **Dec 15** (actual payment dates).
  - **Reports (`PurchasesPaid`)** groups the full `€250.00` paid under the **Dec 10** purchase date.

### Example 3: Expected Cash & Physical Count Variance
```
Expected cash = (Opening float + Deposits)
              + Cash sales (breakdown only)
              + Cash credit repayments
              - Cash returns
              - Cash purchases (initial paid)
              - Cash supplier settlements
              - Cash expenses
              - (Withdrawals + Owner draws)
```
- Suppose: Opening float `€200.00` + Cash sales `€300.00` + Cash credit repayment `€40.00` − Cash return `€20.00` − Cash purchase initial `€150.00` − Cash supplier payment `€100.00` − Cash expense `€30.00` − Owner draw `€50.00` = **`€190.00` Expected cash**.
- Owner counts physical drawer and enters **`€185.00`**.
- Variance recorded = `€185.00 - €190.00 = -€5.00` (short by `€5.00`).
- **Expected cash stays `€190.00`** (physical count is a snapshot log, not a reset).

### Example 4: Period-Scoped COGS & Estimated Operating Result
- Exact period snapshot saved for `[2026-12-01, 2026-12-31]`: Opening stock `€1,000.00`, Closing stock `€800.00`.
- Period purchases: `€1,200.00`. Period net sales: `€2,500.00`. Period recorded expenses: `€600.00`.
- `COGS = €1,000.00 + €1,200.00 - €800.00 = €1,400.00`
- `Estimated gross margin = €2,500.00 - €1,400.00 = €1,100.00`
- `Estimated operating result = €1,100.00 - €600.00 = €500.00`
- If the owner switches to `[2026-12-01, 2026-12-15]` without saving a snapshot for those exact dates, margin displays **`Unavailable`** rather than reusing December's full-month snapshot.

### Example 5: Customer Credit Balance
- Customer *Example Client*: `credit_given` `€80.00`, then `repayment` `€30.00` (cash), then `repayment` `€60.00` (card).
- Net balance = `€80.00 - (€30.00 + €60.00) = -€10.00`.
- `amountDue = max(0, -€10.00) = €0.00`; `overpayment = max(0, +€10.00) = €10.00`.
- Total receivables across the shop sums only positive `amountDue` per `customerId`.

### Example 6: Zero-Decimal Currency (`XOF`)
- An entry of `1500.4` in `XOF` rounds to `1500` CFA.
- An entry of `0.4` in `XOF` rounds to `0` and is **rejected** because positive amounts must remain `> 0` after currency rounding.

---

## 7. Security, Data Isolation & Commercial Readiness

| Area | Status | Evidence / Detail |
|---|---|---|
| **Owner-Only Firestore Isolation & Manual Allowlist** | `Partially verified` | `firestore.rules` (855 lines) passes `npx eslint firestore.rules` (0 errors) and was deployed Dec 28, 2026. Enforces `isAuthorizedAccount()` on `/users`, `/stores`, and all 13 subcollections; app owner cannot read customer shops. Firestore Emulator (`npm run test:rules`, 22 scenarios) is blocked in this container because Java is missing. |
| **External Commercial Model (No In-App Billing)** | `Verified` | All Stripe routes, SDK dependency, commerce files, and payment UI removed. Legacy `/appConfig`, `/licenses`, and `/orders` are strictly locked down (`allow read, write: if false`). Server probe confirmed `/api/pricing`, `/api/checkout/create-session`, and `/api/webhooks/stripe` return `404`. |
| **Privacy & Legal Pages** | `Requires external configuration` | Updated `Privacy & data summary` modal exists (`Verified` in code/i18n; screenshot recapture pending). Formal hosted Terms, Privacy Policy, Refund Policy, and Accounting Disclaimer are **not yet published** (checklist in `docs/LEGAL_READINESS.md`). |
| **HTTP Security Headers** | `Verified` | Production Express server sends `Content-Security-Policy` (no Stripe hosts), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security` (when HTTPS). |
| **App Store / Static Hygiene** | `Verified` | Two previously unreferenced files in `public/assets/aistudio/` were removed and verified absent from `dist/`. |

---

## 8. What Livret Does — and What It Does Not Do

### What Livret Does
- Records daily sales summaries (with optional cash/card/transfer/credit split), customer returns, merchandise purchases, dated supplier payments, operating expenses, and cash movements.
- Calculates Net Sales, Expected Cash balance, cash count variance, remaining supplier dues, customer credit balances/overpayments, and optional period-scoped gross margin/operating result estimates.
- Tracks periodic physical stock counts, low-stock alerts (`<= minThreshold`), and known stock value (for items with `unitCost > 0`).
- Provides an append-only audit log of edits/deletes with optional edit reasons.
- Supports English, French, and Italian (LTR), 7 currencies (including 0-decimal `XOF`), 3 date formats, and configurable timezones.
- Works as an installable PWA with an offline entry queue for core daily transactions (6 collections).
- Exports formula-sanitized CSVs (Ledger & Stock), versioned JSON backups (`v2`), and A4-formatted printable/PDF reports.
- Isolates each owner's data strictly by authenticated Firebase UID and allows full account + data deletion.

### What Livret Does Not Do
- Does **not** scan barcodes, print fiscal receipts, or operate as a checkout POS terminal.
- Does **not** automatically deduct stock quantities when sales are recorded or add them on purchases.
- Does **not** support multiple staff logins, cashier permissions, shifts, or team collaboration.
- Does **not** send automated WhatsApp/SMS payment reminders or emails to customers.
- Does **not** file taxes, compute VAT/GST returns, run payroll, or replace a certified accountant.
- Does **not** convert historical transaction figures when changing the store's currency setting.
- Does **not** run automated scheduled cloud backups inside the app (requires external Firebase Blaze plan configuration).
- Does **not** include online checkout, payment forms, pricing pages, or recurring subscriptions (sales occur externally; access is activated manually after confirmation).

---

## 9. Verified Marketing Positioning Summary

- **Core Audience:** Independent, owner-operated small retail shops (neighborhood shops, kiosks, small groceries, market traders, bakeries/food depots, hardware shops) that currently rely on paper notebooks or spreadsheets.
- **Core Value:** Know your shop's daily numbers—sales, cash in the drawer, supplier balances, customer credit, and expenses—in under a minute, without buying a complex POS system.
- **Commercial Rule:** Never advertise unconfirmed prices, fake discounts, free-trial timers, online checkout, or subscription tiers. Purchases are arranged and paid externally outside Livret.

---

## 10. Real Screenshots Reference

Four real live screenshots captured from the running app on December 28, 2026 are saved in `docs/screenshots/`:
- `docs/screenshots/01-welcome-desktop-hero.png` — Desktop (`1440×900`) welcome hero & sign-in card.
- `docs/screenshots/02-welcome-desktop-full.png` — Full-page desktop welcome landing view.
- `docs/screenshots/03-welcome-mobile.png` — Mobile (`390×844`) responsive welcome screen.
- `docs/screenshots/04-privacy-modal-desktop.png` — Older capture of desktop `Privacy & data summary` modal (**outdated**: predates removal of `"prototype"` and Stripe copy).

Fresh browser screenshots could not be captured on December 29, 2026 because Playwright/Chromium are absent in this container; a complete manual capture checklist is provided in `docs/LIVRET_SCREENSHOT_AND_BOOKLET_PLAN.md`.
