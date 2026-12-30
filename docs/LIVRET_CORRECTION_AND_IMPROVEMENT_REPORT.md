# Livret — Correction and Improvement Report

**Date:** December 29, 2026  
**Project:** Livret — Daily Business Ledger for Independent Shops  
**Firebase Project ID:** `gen-lang-client-0174814036`  
**Firestore Database ID:** `ai-studio-livret-fdd9c758-7ce3-4f09-b894-5993342bde7f`  
**Supported Languages:** English (`en`), French (`fr`), Italian (`it`) — strictly LTR, zero Arabic/RTL

---

## 1. Executive Summary

This report records all corrections, security hardening, functional repairs, and documentation alignments completed to transition Livret cleanly to its **external manual payment commercial model** and resolve every remaining safely fixable product defect.

- **Commercial model fixed:** All Stripe Checkout code, webhook routes, pricing config, commerce stores, billing UI, CSP hosts, and environment variables were removed.
- **Manual access control implemented & deployed:** Verified email allowlist (`/authorizedUsers/{emailKey}`) enforced in `firestore.rules` with a dedicated `AccessGateScreen` and owner-only `CustomerAccessPanel` inside `Settings`.
- **Resurrected snapshot files cleaned:** On December 29, 2026, a workspace snapshot check found 7 previously deleted commerce files back on disk (`server/*.ts`, `src/services/commerceService.ts`, `src/types/commerce.ts`). All 7 files and the empty `server/` folder were removed again and verified absent.
- **Core reliability fixes completed:** Offline queue `auth_blocked` safety, full-history paginated supplier merge, Stock CSV bounds + add-new-only notice + duplicate warnings, HomeView 3-alert display, accurate 12-collection JSON `v2` backup copy, accurate 6-collection offline queue copy, and removal of `"prototype"` wording.
- **Documentation fully aligned:** All 9 existing docs in `docs/` updated and 2 final reports created.

---

## 2. Issues Found & Fixes Applied

| # | Severity | Issue & Evidence | Fix Applied | Files Changed / Deleted |
|---|---|---|---|---|
| 1 | **Critical** | Application retained dormant Stripe Checkout, pricing, licensing, and commerce backend (`server/commerce*.ts`, `stripe` dependency, CSP hosts, `SettingsView` license UI) contradicting the external manual sales model. | Removed all commerce files, `stripe` package, `test:commerce` script, Express payment routes (`app.all('/api/*', 404)`), Stripe CSP hosts, `STRIPE_*` / `COMMERCE_*` env vars, and billing UI. Kept `GET /api/health` (`authMode: "firebase_rules_manual_allowlist"`). | Deleted: `server/commerceApp.ts`, `server/commerceStore.ts`, `server/databaseCommerceStore.ts`, `server/backupCommerceStore.ts`, `server/commerce.test.ts`, `src/services/commerceService.ts`, `src/types/commerce.ts`. Edited: `server.ts`, `package.json`, `vercel.json`, `.env.example`, `src/App.tsx`, `src/components/views/SettingsView.tsx`. |
| 2 | **Critical** | Anyone with the website URL could sign in and create a private store workspace without prior external payment approval. | Added owner-controlled `/authorizedUsers/{emailKey}` allowlist in `firestore.rules` (enforced via `isOwner()` + `isAuthorizedAccount()` on `/users`, `/stores`, and all 13 subcollections). Locked legacy `/appConfig`, `/licenses`, `/orders` to `allow read, write: if false`. Added `AccessGateScreen` and owner-only `CustomerAccessPanel`. Customer data is preserved when suspended/revoked; app owner cannot read private customer shops. | Edited: `firestore.rules`, `firebase-blueprint.json`, `security_spec.md`, `firestore.rules.test.ts`, `src/types/store.ts`, `src/services/firestoreService.ts`, `src/components/views/SettingsView.tsx`, `src/App.tsx`. Created: `src/config/access.ts`, `src/config/access.test.ts`, `src/components/AccessGateScreen.tsx`, `src/components/CustomerAccessPanel.tsx`. |
| 3 | **High** | Workspace snapshot restored the 7 previously deleted commerce files (`server/*.ts`, `src/services/commerceService.ts`, `src/types/commerce.ts`) on December 29, 2026. | Verified all edited files remained intact via targeted grep and file inspection; deleted all 7 resurrected files and removed empty `server/` directory. Re-ran build, typecheck, rules lint, unit tests, and server probe. | Deleted same 7 files + empty `server/`. |
| 4 | **High** | Revoked or suspended accounts with queued offline entries could hit repeated `permission-denied` failures and risk burning retry backoff or losing local pending work. | Added `'auth_blocked'` outcome and `authBlocked` flag in `offlineQueue.ts`; stops flushing immediately on `permission-denied`, preserving remaining items as `'pending'` without burning retry backoff. Added regression test #9. | `src/services/offlineQueue.ts`, `src/services/offlineQueue.test.ts`, `src/services/firestoreService.ts`, `src/App.tsx`. |
| 5 | **Medium** | `handleMergeSuppliers` only updated currently loaded purchase pages sequentially instead of all historical records. | Implemented `cloudMergeSupplierPurchases` in `firestoreService.ts` to scan all paginated `purchases` and `supplierPayments` matching the source supplier (case/whitespace-insensitive), update in batches preserving `purchaseId` links, delete `sourceSupplierId` only after updates succeed, and write an audit log entry. | `src/services/firestoreService.ts`, `src/App.tsx`. |
| 6 | **Medium** | Stock CSV import lacked explicit add-new-only notice, duplicate detection warnings, and numeric upper bounds. | Added `MAX_STOCK_QTY = 10_000_000`, `MAX_STOCK_UNIT_COST = 10_000_000`, and `analyzeStockCsvDuplicates` in `src/utils/backup.ts`. Added EN/FR/IT add-new-only notice, duplicate warning banner, and amber row highlights/badges in CSV preview modal. | `src/utils/backup.ts`, `src/utils/backup.test.ts`, `src/components/views/StockView.tsx`. |
| 7 | **Medium** | `HomeView.tsx` used `else if` between unpaid supplier purchases and cash count variance, hiding cash variance alerts whenever `totalPurchasesDue > 0`. | Changed `else if` to `if` and updated grid layout to display up to **3 simultaneous alerts**. | `src/components/views/HomeView.tsx`. |
| 8 | **Medium** | `PrivacySummaryModal.tsx` still contained English `"prototype"` text and Stripe copy; backup/offline strings did not clearly state exact scope. | Removed `"prototype"` and Stripe text across EN/FR/IT; updated backup copy to state JSON `v2` exports **12 collections** (excludes `settings` and `auditLogs`); updated offline banner to name the **6 queued collections** vs online-required operations. | `src/components/PrivacySummaryModal.tsx`, `src/i18n/translations.ts`, `src/components/views/SettingsView.tsx`, `src/App.tsx`. |
| 9 | **Medium** | All 9 documents in `docs/` still described dormant Stripe Checkout, `appConfig/pricing`, `licenses`, `orders`, and outdated UI behavior. | Updated all 9 existing docs and added this report plus `docs/LIVRET_FINAL_QA_REPORT.md` and updated `walkthrough.md`. | All 9 files in `docs/` + 2 new reports + `walkthrough.md`. |
| 10 | **High** | Signing out while `offlineQueue` contained unsynced local entries silently wiped them via `clearOwner(uid)`. | Added a localized EN/FR/IT `ConfirmDialog` warning displaying the exact count of unsynced local entries before clearing and signing out. | `src/App.tsx`. |
| 11 | **High** | An open non-owner cloud tab kept displaying cached private React state if suspended/revoked until a subsequent write failed. | Added `visibilitychange` + `online` `checkMyAccessStatus` re-check for non-owner cloud sessions; clears private shop state and transitions to `access_denied` while preserving local queued entries. | `src/App.tsx`. |
| 12 | **Medium** | `saveAuthorizedUser` was non-transactional (race risk on `createdAt`/metadata), `cloudMergeSupplierPurchases` lacked a same-name no-op guard, and `cloudDeleteAccountAndData` kept a stale comment referencing `/licenses` and `/orders`. | Converted `saveAuthorizedUser` to `runTransaction`, added `normSrc === normTarget` guard in `cloudMergeSupplierPurchases`, and cleaned the stale comment. | `src/services/firestoreService.ts`. |
| 13 | **Medium** | `offlineQueue` could return stale IndexedDB data after recovering from a `localStorage` fallback and silently swallowed storage write failures when both stores failed. | Added `mergeQueues()` by `ownerUid::idempotencyKey` (newer `updatedAt` wins), clears stale fallback key after IndexedDB write succeeds, and throws explicit error when both stores fail. | `src/services/offlineQueue.ts`, `src/services/offlineQueue.test.ts`. |
| 14 | **Medium** | `CustomerAccessPanel` omitted `createdAt`/`updatedAt` timestamps, status counts, and unmount guard; `handleRestoreBackup` and `handleImportStockCsv` lacked `isSaving` double-submit guards; unused `firebase-admin` remained in `package.json`. | Added timestamps, filter counts, unmount guard, and non-destructive metadata preservation in `CustomerAccessPanel`; added `if (isSaving) return null;` guards in `App.tsx`; removed `firebase-admin` from `package.json`. | `src/components/CustomerAccessPanel.tsx`, `src/App.tsx`, `package.json`. |

---

## 3. Preserved Earlier Repairs (Confirmed Intact)

- `CashView.tsx` & `translations.ts`: `cashCreditRepayments` row visible in cash breakdown.
- `LedgerView.tsx`: Mobile purchase cards (`md:hidden`) include the `Pay` button.
- `ContactsView.tsx`: Whitespace stripping, `roundForCurrency` rounding, post-rounding `<= 0` guard (e.g., XOF `0.4`), and inline error feedback.
- `App.tsx`: `ConfirmDialog` for destructive customer, credit entry, supplier, and supplier payment deletions.
- `package.json` & `server.ts`: Node 22 compatible `dist-server/server.mjs` bundle and graceful `SIGTERM`/`SIGINT` shutdown.
- `public/assets/aistudio/`: Unused imported files remain removed.

---

## 4. Known Non-Blocking Limitations

- `HomeView` `Recent records` (top 5 by `createdAt`) merges `sales`, `returns`, `purchases`, `expenses`, and `cashMovements` only (omits `supplierPayments` and `creditEntries`).
- Server-side Firebase Admin `checkRevoked: true` token revocation checks are unavailable on Firebase Starter Tier; access enforcement executes live in Firestore Security Rules.
- Formal legal pages (Terms of Service, Privacy Policy, Refund Policy, Accounting Disclaimer) remain a pre-launch business/legal step (checklist in `docs/LEGAL_READINESS.md`).
