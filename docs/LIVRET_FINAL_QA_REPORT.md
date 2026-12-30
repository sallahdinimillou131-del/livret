# Livret — Final Quality Assurance Report

**QA Date:** December 29, 2026  
**Project:** Livret — Daily Business Ledger for Independent Shops  
**Firebase Project ID:** `gen-lang-client-0174814036`  
**Firestore Database ID:** `ai-studio-livret-fdd9c758-7ce3-4f09-b894-5993342bde7f`  
**Environment:** Node.js `v22.24.0` (Linux container, non-root)

> **Honesty & Evidence Policy:** Every test marked **PASS** was executed directly with exact output recorded below. Every check that could not be executed in this container is explicitly marked **BLOCKED (Not Executed)** with its exact technical reason.

---

## 1. Test Execution Matrix

| Check / Suite | Command / Method | Status | Actual Output / Evidence |
|---|---|---|---|
| Production build (client + server) | `compile_applet` (`vite build && esbuild server.ts ...`) | **PASS** | `Build succeeded - the applet is compiled` |
| TypeScript strict typecheck | `lint_applet` (`tsc --noEmit`) | **PASS** | `Linting completed successfully` (0 errors) |
| Firestore rules static lint | `npx eslint firestore.rules` | **PASS** | `ESLINT_RULES: OK` (0 errors, 0 warnings) |
| Firestore rules live deploy | `rpc_action` (`fax.DeployRules`, Dec 28) | **PASS** | Returned `{}`; `firestore.rules` confirmed unchanged Dec 29 |
| Access helper & rules-contract tests | `npx tsx src/config/access.test.ts` | **PASS** | `7/7 passed` (incl. `OWNER_EMAIL`, legacy denies, `saveAuthorizedUser` transaction & panel timestamps) |
| Financial math & empty-state | `npx tsx src/utils/calculations.test.ts` | **PASS** | `21/21 passed` (incl. 1,200-row aggregation, year boundary, edit/delete recalc, XOF summary, overpayment clamp) |
| Pagination & monthly rollups | `npx tsx src/utils/pagination.test.ts` | **PASS** | `6/6 passed` |
| Offline queue reliability | `npx tsx src/services/offlineQueue.test.ts` | **PASS** | `12/12 passed` (incl. `auth_blocked`, storage-write error propagation, cross-owner key isolation, reload order) |
| Customer credit & suppliers | `npx tsx src/utils/contacts.test.ts` | **PASS** | `5/5 passed` |
| Backup restore & Stock CSV | `npx tsx src/utils/backup.test.ts` | **PASS** | `5/5 + 7/7 passed` (incl. CSV bounds & duplicate analysis) |
| i18n, clean-data & no-Arabic | `npx tsx src/i18n/translations.test.ts` | **PASS** | `367 keys x 3 locales, 43 files scanned` (0 Arabic) |
| QA audit contract tests | `npx tsx src/utils/qa_audit.test.ts` | **PASS** | `5/5 passed` |
| Production server probe | `PORT=3099 NODE_ENV=production node dist-server/server.mjs` | **PASS** | `GET /api/health` → `200` (`{"status":"ok","service":"livret","authMode":"firebase_rules_manual_allowlist","timestamp":"2026-12-29T22:13:53.182Z"}`); `POST /api/checkout` → `404`; `POST /api/webhooks/stripe` → `404`; `GET /api/license/status` → `404`; `GET /` → `200` (`htmlLen: 2417`); CSP has zero Stripe hosts; `X-Content-Type-Options: nosniff`; `Referrer-Policy: strict-origin-when-cross-origin`; `EXIT: { code: 0, sig: null }` |
| Firestore Emulator rules suite | `npm run test:rules` (22 scenarios in `firestore.rules.test.ts`) | **BLOCKED (Not Executed)** | `JAVA: MISSING` in container |
| Desktop & mobile browser QA / fresh screenshots | Playwright / Chromium check | **BLOCKED (Not Executed)** | `PW: MISSING`, `CHROMIUM: MISSING` in container |
| Live authenticated E2E | Interactive Google / Email-Link verified login | **BLOCKED (Not Executed)** | No live authenticated session credentials available |
| Real-device PWA install & A4 print | iOS Safari / Android Chrome / physical printer | **BLOCKED (Not Executed)** | Physical devices unavailable in container |

**Automated Unit/Contract Total:** **68/68 numbered assertions + i18n parity check** across 8 suites.

---

## 2. Security & Manual Authorization Audit

- **No Stripe, `firebase-admin`, or online payment surface remaining:** Verified clean across `src/`, `server.ts`, `vercel.json`, `.env.example`, `package.json`, `firebase-blueprint.json`, and `firestore.rules` (only benign UI copy `"Daily summaries, not checkout receipts"` matched the word `checkout`; `ARABIC_HITS: 0`). The 7 resurrected commerce files were deleted and empty `server/` folder removed; unused `firebase-admin` dependency was removed from `package.json`.
- **Manual email allowlist enforced in `firestore.rules` (855 lines):**
  - `isOwner()` checks `email_verified == true` AND `callerEmail() == 'sallahdinimillou131@gmail.com'`.
  - `isAuthorizedAccount()` allows `isOwner()` OR a verified user whose `/authorizedUsers/{callerEmail()}` doc exists with `status == 'active'`.
  - `/users/{userId}`, `/stores/{storeId}`, and all 13 subcollections require `isAuthorizedAccount()`.
  - App owner still **cannot** read or write private customer shop records (`ownerUid == request.auth.uid`).
  - Legacy `/appConfig/{docId}`, `/licenses/{userId}`, and `/orders/{orderId}` strictly deny all client reads and writes.
  - Suspending or revoking a customer preserves all existing shop records.
  - Open non-owner cloud tabs now re-check authorization on `visibilitychange` and `online`, clearing in-memory private state immediately if suspended/revoked while preserving local queued offline entries.
- **Additional Hardening Verified:**
  - `saveAuthorizedUser` uses a Firestore transaction to preserve `createdAt` and existing metadata under concurrent updates.
  - `CustomerAccessPanel` displays `createdAt` and `updatedAt`, shows status counts in filters, and guards async state updates after unmount.
  - `offlineQueue` merges IndexedDB and `localStorage` fallback entries by newer `updatedAt`, clears stale fallback data after IndexedDB recovery, and throws explicit errors when both stores fail.
  - `App.tsx` shows a localized EN/FR/IT warning dialog before signing out with unsynced local entries, and adds `isSaving` double-submit guards to backup restore and CSV import.
  - `cloudMergeSupplierPurchases` includes a same-name no-op guard.
- **Server-side token revocation constraint:** Starter Tier lacks IAM permissions for Firebase Admin `checkRevoked: true`; revocation is enforced live in Firestore Security Rules.
- **Dependency audit note:** Prior `bun audit` run flagged 3 moderate transitive dev/build advisories (`glob`, `minimatch` via `vite-plugin-pwa`, `eslint`, `@firebase/eslint-plugin-security-rules`). Do **not** run blind `npm audit fix`.

---

## 3. Screenshot Status

Four existing screenshots in `docs/screenshots/` were captured on December 28, 2026 (`01-welcome-desktop-hero.png`, `02-welcome-desktop-full.png`, `03-welcome-mobile.png`, `04-privacy-modal-desktop.png`).
- Because Playwright and Chromium are **not installed** in this container (`PW: MISSING`, `CHROMIUM: MISSING`), no fresh screenshots could be captured on December 29, 2026.
- `docs/screenshots/04-privacy-modal-desktop.png` is **outdated** (predates removal of `"prototype"` and Stripe copy).
- No screenshots were fabricated. Recapture checklist is in `docs/LIVRET_SCREENSHOT_AND_BOOKLET_PLAN.md`.

---

## 4. Final Action Items Required Outside This Container

1. Run `npm run test:rules` on a machine or CI environment with Java installed (executes all 22 Firestore Emulator scenarios).
2. Perform a live authenticated walkthrough with both the verified owner account and a separate test customer account (authorize → create entries → offline queue → suspend → verify blocked & data preserved → reactivate → export/restore).
3. Test desktop Chrome/Safari and mobile iOS Safari / Android Chrome PWA installation and A4 PDF printing.
4. Capture fresh screenshots of the updated `PrivacySummaryModal`, `AccessGateScreen`, owner-only `CustomerAccessPanel`, and authenticated workspace views.
5. Publish reviewed legal pages (Terms of Service, Privacy Policy, Refund Policy, Accounting Disclaimer) — checklist in `docs/LEGAL_READINESS.md`.

---

## 5. Verdict

**`READY FOR STAGING`**
