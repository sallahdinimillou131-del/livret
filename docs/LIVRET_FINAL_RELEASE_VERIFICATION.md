# Livret — Final Release Verification Report

**Verification Date:** December 29, 2026  
**Product:** Livret — Daily Business Ledger for Independent Shops  
**Firebase Project ID:** `gen-lang-client-0174814036`  
**Firestore Database ID:** `ai-studio-livret-fdd9c758-7ce3-4f09-b894-5993342bde7f`  
**Runtime:** Node.js `v22.24.0` · React 19 · Vite 8 · Express 4 · `esbuild 0.25` · TypeScript (strict)  
**Supported Languages:** English (`en`, default), French (`fr`), Italian (`it`) — strictly LTR, zero Arabic/RTL  
**Commercial Model:** External manual payment only (zero Stripe, checkout, pricing, subscriptions, or billing UI); access controlled by owner-managed `/authorizedUsers/{emailKey}` allowlist enforced in `firestore.rules`

---

## A. Key Corrections Verified in This Release

1. **External Commercial Model & Stripe Removal:** Deleted `server/commerceApp.ts`, `server/commerceStore.ts`, `server/databaseCommerceStore.ts`, `server/backupCommerceStore.ts`, `server/commerce.test.ts`, `src/services/commerceService.ts`, and `src/types/commerce.ts`; removed `stripe` dependency and `test:commerce` script from `package.json`; stripped Stripe routes and CSP hosts from `server.ts` and `vercel.json`; removed `STRIPE_*` and `COMMERCE_*` from `.env.example`.
2. **Snapshot Recovery Cleanup:** On December 29, 2026, a workspace snapshot check discovered the 7 deleted commerce files had reappeared in the filesystem while all edited files remained intact. All 7 files and the empty `server/` directory were deleted again and verified clean.
3. **Owner-Controlled Manual Allowlist (`firestore.rules` + UI):** Added `callerEmail()`, `isOwner()`, `isValidEmailDocId()`, `isAuthorizedAccount()`, and `isValidAuthorizedUser()` to `firestore.rules`; enforced `isAuthorizedAccount()` on `/users/{userId}`, `/stores/{storeId}`, and all 13 subcollections; locked down legacy `/appConfig`, `/licenses`, and `/orders` (`allow read, write: if false`); deployed rules live. Added `src/config/access.ts`, `src/components/AccessGateScreen.tsx`, and owner-only `src/components/CustomerAccessPanel.tsx`.
4. **Offline Queue Permission-Denied Safety:** Added `'auth_blocked'` outcome and `authBlocked` result flag in `src/services/offlineQueue.ts` so revocation/suspension pauses queue flushing without discarding local pending entries or burning retry backoff.
5. **Full-History Supplier Merge:** Replaced current-page merge with `cloudMergeSupplierPurchases` in `src/services/firestoreService.ts`, scanning all historical `purchases` and `supplierPayments` via pagination before deleting the source supplier document.
6. **Stock CSV Bounds & Duplicate Warnings:** Added `MAX_STOCK_QTY = 10_000_000`, `MAX_STOCK_UNIT_COST = 10_000_000`, and `analyzeStockCsvDuplicates` in `src/utils/backup.ts`; added localized add-new-only notice, duplicate banner, and amber row highlights in `src/components/views/StockView.tsx`.
7. **Accurate Backup & Offline Copy:** Updated `src/i18n/translations.ts`, `src/components/PrivacySummaryModal.tsx`, `src/components/views/SettingsView.tsx`, and `src/App.tsx` to state exact JSON `v2` scope (12 collections; excludes `settings` and `auditLogs`) and exact offline queue scope (6 collections queued locally; other operations require internet). Removed `"prototype"` wording across EN/FR/IT.
8. **Home Alert Visibility Fix:** Changed `else if` to `if` in `src/components/views/HomeView.tsx` so cash drawer variance is never hidden behind unpaid supplier purchases (up to 3 alerts displayed).
9. **Prior Preserved Repairs:** Cash register `cashCreditRepayments` row, mobile purchase card `Pay` button, `ConfirmDialog` for destructive entity deletes, XOF/decimal rounding guards, backup restore `ownerUid` check, Node 22 `dist-server/server.mjs` bundling, and removal of unused `public/assets/aistudio/` files remain intact.
10. **Production Readiness Hardening (Dec 29, 2026):** Converted `saveAuthorizedUser` to `runTransaction`; added `visibilitychange`/`online` revocation re-check, unsynced offline-queue sign-out warning dialog, and `isSaving` double-submit guards on restore/CSV import in `src/App.tsx`; added `createdAt`/`updatedAt`, status counts, and unmount guard in `CustomerAccessPanel.tsx`; added `mergeQueues()` fallback recovery and storage-failure error propagation in `offlineQueue.ts`; added same-name no-op guard in `cloudMergeSupplierPurchases`; removed unused `firebase-admin` from `package.json`.

---

## B. Fresh Verification Matrix (December 29, 2026)

| Check / Suite | Command / Method | Result | Evidence |
|---|---|---|---|
| Production build (client + server) | `compile_applet` (`vite build && esbuild server.ts ...`) | **PASS** | `Build succeeded - the applet is compiled` |
| TypeScript strict check | `lint_applet` (`tsc --noEmit`) | **PASS** | `Linting completed successfully` (0 errors) |
| Firestore rules static lint | `npx eslint firestore.rules` | **PASS** | `ESLINT_RULES: OK` (0 errors, 0 warnings) |
| Firestore rules live deploy | `rpc_action` (`fax.DeployRules`, prior turn Dec 28) | **PASS** | Succeeded (`{}`); rules file verified unchanged Dec 29 |
| Access helper & contract tests | `npx tsx src/config/access.test.ts` | **PASS** | **7/7** |
| Financial math & empty-state | `npx tsx src/utils/calculations.test.ts` | **PASS** | **21/21** |
| Pagination & monthly rollups | `npx tsx src/utils/pagination.test.ts` | **PASS** | **6/6** |
| Offline queue reliability | `npx tsx src/services/offlineQueue.test.ts` | **PASS** | **12/12** |
| Contacts & credit book | `npx tsx src/utils/contacts.test.ts` | **PASS** | **5/5** |
| Backup restore & Stock CSV | `npx tsx src/utils/backup.test.ts` | **PASS** | **5/5 + 7/7** |
| i18n, clean-data & no-Arabic | `npx tsx src/i18n/translations.test.ts` | **PASS** | **367 keys × 3 locales, 43 files scanned** |
| QA audit contract tests | `npx tsx src/utils/qa_audit.test.ts` | **PASS** | **5/5** |
| Production server probe | `PORT=3099 NODE_ENV=production node dist-server/server.mjs` | **PASS** | `/api/health` → `200` (`authMode: "firebase_rules_manual_allowlist"`), `/api/checkout` → `404`, `/api/webhooks/stripe` → `404`, `/api/license/status` → `404`, no Stripe in CSP, `EXIT: { code: 0, sig: null }` |
| Firestore Emulator rules suite | `npm run test:rules` (22 scenarios) | **BLOCKED (Not Executed)** | `JAVA: MISSING` in container |
| Fresh Playwright screenshots / browser run | `playwright` / `chromium` check | **BLOCKED (Not Executed)** | `PW: MISSING`, `CHROMIUM: MISSING` in container |
| Live authenticated E2E | Google / Email-Link verified login | **BLOCKED (Not Executed)** | No live authenticated session credentials available |

**Total Automated Unit/Contract Tests Passing:** **68/68 numbered assertions + i18n parity check** across 8 suites (+ ESLint rules check, strict `tsc`, production build, and live Node 22 server probe).

---

## C. Security & Access-Control Summary

- **Manual allowlist enforced in Firestore Rules:** Unlisted, unverified, suspended, and revoked accounts cannot read or write `/users/{userId}`, `/stores/{storeId}`, or any of the 13 subcollections.
- **Strict owner isolation:** Even the verified app owner (`sallahdinimillou131@gmail.com`) **cannot** read or modify private customer shop records.
- **Legacy commerce lockdown:** `/appConfig/{docId}`, `/licenses/{userId}`, and `/orders/{orderId}` strictly deny all client reads and writes.
- **Starter Tier constraint:** Server-side Firebase Admin token revocation (`checkRevoked: true`) requires IAM privileges unavailable on Firebase Starter Tier; access enforcement executes live inside Firestore Security Rules.
- **Transitive advisories:** `bun audit` previously flagged 3 moderate transitive dev/build advisories (`glob`, `minimatch` via `vite-plugin-pwa`/`eslint`/`@firebase/eslint-plugin-security-rules`). Do not run blind `npm audit fix`.

---

## D. Remaining External Actions Before Live Onboarding

1. Run `npm run test:rules` on a machine or CI runner with Java installed to execute all 22 Firestore Emulator scenarios.
2. Perform a live authenticated QA walkthrough with both the owner account and a separate test customer account (authorize → create records → offline queue → suspend → confirm blocked & preserved → reactivate → export/restore).
3. Capture fresh screenshots of the updated `PrivacySummaryModal`, `AccessGateScreen`, owner-only `CustomerAccessPanel`, and authenticated workspace views on real desktop and mobile browsers.
4. Publish reviewed legal pages (Terms of Service, Privacy Policy, Refund Policy, Disclaimer) — checklist in `docs/LEGAL_READINESS.md`.
5. Keep `OWNER_EMAIL` aligned across `.env.example`, `src/config/access.ts`, and `firestore.rules`.

---

## E. Verdict

**`READY FOR STAGING`**
