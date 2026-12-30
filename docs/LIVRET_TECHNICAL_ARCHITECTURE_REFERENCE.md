# Livret — Technical Architecture Reference

**Inspection Date:** December 29, 2026  
**Runtime Stack:** Node.js `v22.24.0` · React 19 · Vite 8 · Tailwind CSS v4 · TypeScript (strict) · Express 4 · `esbuild 0.25` · Firebase Auth & Firestore · `vite-plugin-pwa`  
**Firebase Project ID:** `gen-lang-client-0174814036`  
**Firestore Database ID:** `ai-studio-livret-fdd9c758-7ce3-4f09-b894-5993342bde7f`  
**Commercial & Access Model:** External manual payment only; owner-managed `/authorizedUsers/{emailKey}` allowlist enforced in `firestore.rules` (zero Stripe, checkout, pricing, subscriptions, or billing routes)  
**Current Release Verdict:** `READY FOR STAGING & MANUAL VERIFICATION — EXTERNAL TEST BLOCKERS REMAIN`

> **Security Hygiene Note:** This document contains **zero** secrets, API keys, private tokens, or personal credentials. Environment variable *names* are documented strictly for deployment reference.

---

## 1. High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Browser / Installed PWA                      │
│  React 19 + Vite 8 + Tailwind v4 + TypeScript (strict)          │
│  • 7 Views + WelcomeScreen + AccessGateScreen + QuickEntrySheet │
│  • Owner-only CustomerAccessPanel inside SettingsView           │
│  • Calculation Engine (integer minor units)                     │
│  • Workbox SW (static shell & fonts only; NetworkOnly on APIs)  │
│  • Offline Queue (localStorage-backed, 6 collections only)      │
└──────────┬───────────────────────────┬──────────────────────────┘
           │ Firebase Client SDK       │ HTTPS
           ▼                           ▼
┌──────────────────────────┐  ┌───────────────────────────────────┐
│ Firebase Auth &          │  │ Express 4 Server (server.ts)      │
│ Cloud Firestore          │  │ • Bundled via esbuild to          │
│ • Passwordless Email-Link│  │   dist-server/server.mjs          │
│ • Google Sign-In         │  │ • GET /api/health (200)           │
│ • firestore.rules (855L) │  │ • All other /api/* → 404          │
│ • /authorizedUsers/*     │  │ • Security headers + prod CSP     │
│ • 13 store subcollections│  │ • Serves dist/ SPA in production  │
└──────────────────────────┘  └───────────────────────────────────┘
```

---

## 2. Major Components & Responsibilities

| Component / File | What It Does | Why It Exists | Failure / Edge Behavior | Verification Status |
|---|---|---|---|---|
| `src/App.tsx` | Top-level session orchestration, pre-workspace `checkMyAccessStatus` gate, stale-session guard (`loadRequestIdRef`), navigation shell, `QuickEntrySheet`, `ConfirmDialog`, offline sync loop. | Coordinates auth, manual allowlist gating, Firestore state, offline sync, and all 7 views without cross-account leakage. | Renders `AccessGateScreen` for `not_authorized`, `suspended`, `revoked`, `unverified`; stops offline queue flush on `auth_blocked` without losing local items. | `Partially verified` (build, lint, unit tests pass; live signed-in session not run) |
| `src/config/access.ts` | `OWNER_EMAIL`, `normalizeEmailKey`, `isValidEmailFormat`, `isOwnerAccount`. | Normalizes email doc keys and controls owner UI visibility. | UI helper only — real enforcement lives in `firestore.rules`. | `Verified` (`4/4` tests pass) |
| `src/components/AccessGateScreen.tsx` | Localized EN/FR/IT gate screen for `not_authorized`, `suspended`, `revoked`, `unverified`. | Explains access status clearly with Copy email, `Check access again`, `Sign out`, and data-preservation notice. | Preserves existing customer records on suspend/revoke. | `Partially verified` (code/build/i18n pass; auth screenshot pending) |
| `src/components/CustomerAccessPanel.tsx` | Owner-only management UI inside `SettingsView` for `/authorizedUsers/{emailKey}`. | Lets verified owner authorize emails, search/filter (`All` / `Active` / `Suspended` / `Revoked`), and suspend/revoke/reactivate with `ConfirmDialog`. | Hidden for non-owners and denied by Firestore rules for anyone except verified owner. | `Partially verified` (code/build/i18n pass; auth screenshot pending) |
| `src/components/WelcomeScreen.tsx` | Unauthenticated landing page, pre-sign-in locale/currency selection, Email-Link & Google Sign-In, cross-device email confirmation, `PrivacySummaryModal` trigger. | Provides clear entry & maps Firebase Auth errors to localized EN/FR/IT messages. | Rejects invalid/expired/mismatched email links with explicit localized messages. | `Verified` (existing Dec 28 screenshots; `PrivacySummaryModal` updated Dec 28–29) |
| `src/components/views/*` | 7 core workspace views: `HomeView`, `LedgerView`, `ContactsView`, `CashView`, `StockView`, `ReportsView`, `SettingsView`. | Modular screens matching owner workflows. | `HomeView` displays up to **3 simultaneous alerts** (cash variance no longer hidden behind unpaid purchases); `StockView` shows add-new-only CSV notice + duplicate warnings/highlights. | `Partially verified` |
| `src/services/firestoreService.ts` | All Firestore CRUD, allowlist methods (`checkMyAccessStatus`, `listAuthorizedUsers`, `saveAuthorizedUser`, `setAuthorizedUserStatus`, `deleteAuthorizedUserRecord`), `cloudMergeSupplierPurchases` (paginated full-history merge), pagination (`500` / `250`), batch stocktakes, 2-wave restore, and `cloudDeleteAccountAndData`. | Centralizes owner-scoped queries, audit logging, and concurrency checks. | `isPermissionDeniedError` detects permission denials cleanly; `cloudMergeSupplierPurchases` updates all matching historical `purchases` and `supplierPayments` before deleting source supplier. | `Partially verified` (live unauth REST probe `403`; live auth CRUD not run) |
| `src/services/offlineQueue.ts` | Queues offline writes (`livret_offline_queue_v1`) with auto-flush & exponential backoff (`2s` base, `60s` max). | Keeps core counter work running when shop Wi-Fi drops. | Covers **6 collections only** (`dailySummaries`, `returns`, `purchases`, `supplierPayments`, `expenses`, `cashMovements`); `auth_blocked` stops flushing immediately while preserving pending local items without burning retry backoff. | `Verified` (`9/9` unit tests pass) |
| `src/utils/calculations.ts` | Integer minor-unit monetary math (`0` decimals for `XOF`, `2` for others), net sales, expected cash, supplier dues, daily series (capped at `62` days), percent deltas, period-scoped COGS/margin. | Eliminates floating-point drift and enforces strict financial definitions. | Returns `null` percent delta when previous period is `0` and current `> 0`; returns `Unavailable` margin without exact `[start, end]` snapshot. | `Verified` (`17/17` tests pass) |
| `src/utils/contacts.ts` | Customer credit balances (`amountDue`, `overpayment`), legacy supplier detection, duplicate grouping, WhatsApp `wa.me` link builder. | Separates contact math & normalization from React components. | Strips whitespace, rounds per currency, rejects post-rounding `<= 0` amounts. | `Verified` (`5/5` tests pass) |
| `src/utils/pagination.ts` | Cursor pagination state helpers & rollup metadata. | Prevents silent miscalculation when stores exceed 500 docs per collection. | Exposes truncation state cleanly to UI banners. | `Verified` (`6/6` tests pass) |
| `src/utils/backup.ts` | Versioned JSON backup (`v2`, accepts legacy `v1`), CSV export (UTF-8 BOM, formula-injection sanitized), Stock CSV import parser (`MAX_STOCK_QTY = 10_000_000`, `MAX_STOCK_UNIT_COST = 10_000_000`), `analyzeStockCsvDuplicates`. | Enables safe data portability and duplicate-aware CSV preview. | Excludes `settings` and `auditLogs` from JSON backup (exports 12 data collections). | `Verified` (`5/5 + 7/7` tests pass) |
| `src/i18n/translations.ts` | Complete EN/FR/IT dictionary (`367` keys × 3 locales), strictly LTR, zero Arabic/RTL. | Keeps all visible UI text synchronized across supported locales. | Automated parity test scans `43` files to prevent missing keys or Arabic regression. | `Verified` (`translations.test.ts` passes) |
| `server.ts` | Express 4 entry point, security headers & prod CSP (no Stripe hosts), `GET /api/health`, `app.all('/api/*', 404)`, static SPA serving with cache headers, graceful `SIGTERM`/`SIGINT` shutdown. | Runs cleanly under Node 22 (`dist-server/server.mjs`) and dev (`tsx server.ts`). | Returns `404` for all removed commerce/payment endpoints. | `Verified` (live production probe on port `3099`) |

---

## 3. Cloud Firestore Schema & Security Rules (`firestore.rules`, 855 lines)

Global catch-all rule at line 6: **`match /{document=**} { allow read, write: if false; }`**.

### Access-Control Helpers
- `callerEmail()` — lowercased `request.auth.token.get('email', '')`.
- `isOwner()` — `isSignedIn() && email_verified == true && callerEmail() == 'sallahdinimillou131@gmail.com'`.
- `isAuthorizedAccount()` — `isOwner()` OR verified user with an existing `/authorizedUsers/{callerEmail()}` document having `status == 'active'`.
- `isStoreOwnerByParent(storeId)` — requires `isAuthorizedAccount()` AND parent store `ownerUid == request.auth.uid`.

### Top-Level Collections (6 matched paths)
| Path | Client Read | Client Write | Purpose / Constraint |
|---|---|---|---|
| `/authorizedUsers/{emailKey}` | `get`: verified owner OR verified self (`emailKey == callerEmail()`); `list`: verified owner only | Verified owner only | Manual allowlist (`email`, `customerName?`, `note?`, `status`, `grantedBy`, `createdAt`, `updatedAt`). |
| `/users/{userId}` | `get` owner only + `isAuthorizedAccount()` (`list` denied) | Owner only + `isAuthorizedAccount()` | User profile (`uid`, `storeId`, `displayName`, `email`, `phoneNumber`, `locale`). Immutable `uid`/`storeId`/`createdAt`. |
| `/stores/{storeId}` | Owner only + `isAuthorizedAccount()` | Owner only + `isAuthorizedAccount()` | Store config, currency, locale, dateFormat, timezone, expenseCategories (`1–25`), profitEstimation. App owner **cannot** read customer stores. |
| `/appConfig/{docId}` | **DENIED** | **DENIED** | Legacy unused commerce collection — strictly locked down. |
| `/licenses/{userId}` | **DENIED** | **DENIED** | Legacy unused commerce collection — strictly locked down. |
| `/orders/{orderId}` | **DENIED** | **DENIED** | Legacy unused commerce collection — strictly locked down. |

### Store Subcollections Under `/stores/{storeId}/` (13)
All enforce `isStoreOwnerByParent(storeId)` (which includes `isAuthorizedAccount()`), `ownerUid == request.auth.uid` on list queries, strict `hasAll`/`hasOnly` blueprints, server `request.time` timestamps, and `isVerifiedUser()` on writes:
`dailySummaries`, `returns`, `purchases`, `supplierPayments`, `periodSnapshots`, `expenses`, `cashMovements`, `stockItems`, `stocktakes` (immutable after create), `customers`, `creditEntries`, `suppliers`, `auditLogs` (append-only; updates forbidden).

---

## 4. Backend API Endpoints (`server.ts`)

| Method & Route | Auth | Purpose / Behavior |
|---|---|---|
| `GET /api/health` | Public | Returns `{ status: 'ok', service: 'livret', authMode: 'firebase_rules_manual_allowlist', timestamp }` (`200`, `no-store`). |
| `ALL /api/*` | — | Returns `404 { error: 'Not found' }` (all former Stripe/pricing/checkout/license/admin endpoints removed). |

### Token Revocation Note (Starter Tier)
- Because Firebase Starter Tier does not grant Admin SDK IAM access for `checkRevoked: true`, authorization and revocation are enforced live in **Firestore Security Rules** via `isAuthorizedAccount()`.

---

## 5. Build, Scripts & Environment

From `package.json`:
- `npm run dev`: `tsx server.ts`
- `npm run build`: `vite build && esbuild server.ts --bundle --platform=node --format=esm --packages=external --outfile=dist-server/server.mjs`
- `npm run start`: `node dist-server/server.mjs`
- `npm run lint`: `tsc --noEmit`
- `npm run clean`: `rm -rf dist dist-server server.js`
- `npm run test:rules`: `firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"` *(requires Java)*

### Environment Variable Names (No Values Listed)
- Client/Firebase optional overrides: `VITE_FIREBASE_*` (falls back to `firebase-applet-config.json`).
- Runtime metadata: `PORT`, `NODE_ENV`, `APP_URL`, `OWNER_EMAIL`, `GEMINI_API_KEY` (unused by Livret v1 core).
- All `STRIPE_*` and `COMMERCE_*` variables have been removed.

---

## 6. Verification Status (December 29, 2026)

| Area | Status | Evidence / Blocker |
|---|---|---|
| Production build (`compile_applet`) | **PASS** | Client + `dist-server/server.mjs` built cleanly |
| TypeScript strict (`lint_applet`) | **PASS** | 0 errors |
| Firestore rules static lint | **PASS** | `ESLINT_RULES: OK` (0 errors, 0 warnings) |
| Firestore rules deploy | **PASS** | Deployed Dec 28 via `rpc_action` (`fax.DeployRules`); file unchanged Dec 29 |
| Automated unit/contract suites (8 suites) | **PASS** | **58/58 assertions** (`access` 4, `calculations` 17, `pagination` 6, `offlineQueue` 9, `contacts` 5, `backup` 5+7, `translations` 367×3 / 43 files, `qa_audit` 5) |
| Production server probe (`port 3099`) | **PASS** | `/api/health` 200, `/api/pricing` 404, `/api/checkout/create-session` 404, `/api/webhooks/stripe` 404, CSP has no Stripe, `SIGTERM` exit 0 |
| Firestore Emulator (`npm run test:rules`, 22 scenarios) | **Not verified (Blocked)** | Java missing in container |
| Fresh Playwright browser / screenshot capture | **Not verified (Blocked)** | Playwright and Chromium missing in container |
| Live authenticated E2E | **Not verified (Blocked)** | No interactive Google / Email-Link session in environment |
