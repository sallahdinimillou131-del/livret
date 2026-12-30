# Livret Walkthrough & Summary

## What Was Completed
- **External Manual Sales Model:** Removed all Stripe Checkout code, webhook routes, pricing config, billing UI, commerce files (`server/*`, `src/services/commerceService.ts`, `src/types/commerce.ts`), CSP hosts, environment variables, and the `stripe` dependency. `server.ts` now serves only `GET /api/health` and returns `404` for all other `/api/*` paths.
- **Snapshot Cleanup (Dec 29, 2026):** Detected and re-deleted the 7 resurrected commerce files and empty `server/` directory while confirming all edits in `server.ts`, `firestore.rules`, `package.json`, and `src/` were intact.
- **Manual Owner-Controlled Access Allowlist:** Added `/authorizedUsers/{emailKey}` rules in `firestore.rules`, an `AccessGateScreen` for `not_authorized`, `suspended`, `revoked`, and `unverified` accounts, and an owner-only `CustomerAccessPanel` inside `Settings`.
- **Reliability & UX Fixes:**
  - Offline queue pauses cleanly on `auth_blocked` (`permission-denied`) without losing local pending items.
  - Supplier merge scans all historical `purchases` and `supplierPayments` via pagination before deleting the source supplier.
  - Stock CSV import enforces upper bounds (`<= 10,000,000`), adds an add-new-only notice, and highlights duplicate rows.
  - `HomeView` now shows up to 3 alerts simultaneously so cash count variance is never hidden by unpaid supplier balances.
  - Updated EN/FR/IT copy in `PrivacySummaryModal`, `SettingsView`, `translations.ts`, and `App.tsx` to match exact 12-collection JSON `v2` backup scope, 6-collection offline queue scope, and removed `"prototype"` wording.
  - Production readiness hardening: transactional `saveAuthorizedUser`, `CustomerAccessPanel` timestamps/counts/unmount guard, `offlineQueue` fallback merge & explicit write-error propagation, `cloudMergeSupplierPurchases` same-name guard, `App.tsx` live `visibilitychange`/`online` revocation re-check, unsynced offline-queue sign-out warning dialog, restore/CSV double-submit guards, and unused `firebase-admin` removed from `package.json`.
- **Documentation & Final Reports:** Updated all docs in `docs/` including `LIVRET_CORRECTION_AND_IMPROVEMENT_REPORT.md`, `LIVRET_FINAL_QA_REPORT.md`, and `LIVRET_FINAL_RELEASE_VERIFICATION.md`.

## Security Summary
- Access to `/users`, `/stores`, and all 13 shop subcollections requires both a verified email and an active entry in `/authorizedUsers/{emailKey}` (or the verified owner email).
- Open non-owner cloud tabs re-verify authorization on tab focus and reconnection, clearing in-memory private state if suspended/revoked while preserving local queued entries.
- Suspending or revoking a customer blocks cloud access immediately in Firestore rules while keeping their existing shop records intact for potential reactivation.
- The app owner still cannot read or modify private customer shop records.
- Unused legacy collections (`/appConfig`, `/licenses`, `/orders`) strictly deny all client reads and writes.
- No Stripe keys, payment forms, `firebase-admin`, or API secrets remain in the codebase or CSP headers.
- Server-side Firebase Admin token revocation checks (`checkRevoked: true`) are unavailable on Starter Tier; access rules execute directly inside Firestore Security Rules.

## Verification Evidence (Dec 29, 2026)
- `compile_applet` (client + `dist-server/server.mjs`): **PASS**
- `lint_applet` (`tsc --noEmit`): **PASS** (0 errors)
- `npx eslint firestore.rules`: **PASS** (0 errors, 0 warnings)
- Unit/contract suites (8 suites): **68/68 numbered assertions + i18n parity check passed** (`access` 7/7, `calculations` 21/21, `pagination` 6/6, `offlineQueue` 12/12, `contacts` 5/5, `backup` 5/5 + 7/7, `translations` 367×3 / 43 files, `qa_audit` 5/5)
- Production server probe (`port 3099`): `/api/health` → `200`, `/api/checkout` → `404`, `/api/webhooks/stripe` → `404`, `/api/license/status` → `404`, no Stripe in CSP, `SIGTERM` exit `0`
- **Blocked in this container:** `npm run test:rules` (no Java), fresh browser screenshots (no Playwright/Chromium), and live authenticated E2E testing.
- **Verdict:** `READY FOR STAGING`
