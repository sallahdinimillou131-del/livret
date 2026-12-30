# Livret — Controlled Live Authenticated End-to-End Test Procedure

**Purpose:** Repeatable staging verification checklist using **one verified owner account** and **one dedicated synthetic test customer account**.  
**Safety Rules:**
- **Never** use real customer data, phone numbers, or revenue figures.
- **Never** commit passwords, auth links, tokens, or screenshots containing real personal data.
- Mark each step **PASS / FAIL / BLOCKED** with timestamp and observed screenshot/evidence. Do not mark any step PASS until actually executed against the live staging project (`gen-lang-client-0174814036`, database `ai-studio-livret-fdd9c758-7ce3-4f09-b894-5993342bde7f`).

---

## Pre-Test Setup

| Item | Requirement |
|---|---|
| Staging URL | `https://ais-dev-3ulabrhxim7y53nxq7xdi2-8571962602.europe-west2.run.app` (or deployed staging domain) |
| Owner Account | Verified email configured in `OWNER_EMAIL` (`src/config/access.ts` and `firestore.rules`) |
| Test Customer Account | Dedicated disposable Google or email-link inbox (e.g., `qa-customer+<date>@example.com`), **not** previously in `/authorizedUsers` |
| Browsers / Profiles | Two separate browser profiles (Profile A = Owner, Profile B = Test Customer) |
| Pre-check | Confirm `GET /api/health` returns `200` with `authMode: "firebase_rules_manual_allowlist"` |

---

## 13-Step End-to-End Validation Script

| Step | Actor | Action | Expected Result | Status | Notes / Evidence |
|---|---|---|---|---|---|
| **1** | Test Customer (Profile B) | Open staging URL. Inspect `WelcomeScreen` and open `Privacy & data summary` plus draft legal pages (`Terms`, `Privacy`, `Refund`, `Accounting disclaimer`). Sign in via Google or Email-Link with the test customer email. | Auth succeeds cleanly. Email is verified by provider. Zero Stripe/payment/pricing UI appears anywhere. | `[ ]` | |
| **2** | Test Customer (Profile B) | Observe screen immediately after sign-in before owner authorization. Click `Check access again`. Open DevTools Network/Console. | Redirected to **`AccessGateScreen`** (`Access pending activation`). Normalized email shown with Copy button. No workspace collections or private shop UI load. Any blocked read returns `permission-denied` handled gracefully. | `[ ]` | |
| **3** | Owner (Profile A) | Sign in as owner. Open `Settings` → `Customer access`. Enter the test customer email, name `QA Test Shop`, note `Staging E2E`, and authorize as `active`. | Row appears immediately under `Active (N)` showing `Added` and `Updated` timestamps. Customer access panel is visible **only** to the owner. | `[ ]` | |
| **4** | Test Customer (Profile B) | Click `Check access again` on `AccessGateScreen` (or reload). Confirm initial shop setup (EUR or XOF, EN/FR/IT). | Access granted to an **empty isolated workspace** (`€0.00` KPIs, no fake sample records). Owner (Profile A) still cannot open or read the customer's `stores/{storeId}` doc. | `[ ]` | |
| **5** | Test Customer (Profile B) | Create synthetic records: 1 daily sale with cash/card split, 1 return, 1 purchase with partial cash payment + later settlement, 1 cash expense, 1 non-cash expense, 1 customer + credit entry, 1 supplier, 1 stock item + stocktake. | All records persist across hard page reload (`F5`). `Home` KPIs, `Ledger`, `Cash` expected drawer (settlement-date basis), `Credit & Suppliers`, `Stock`, and `Reports` totals match hand-checked math. Audit log records edits/deletes. | `[ ]` | |
| **6** | Test Customer (Profile B) | Enable browser DevTools **Offline** mode. Record 2 new entries from the 6 offline-queued collections (e.g., 1 sale + 1 expense). Reload the tab while still offline or re-check banner. | Banner states pending local count (e.g., `2 pending sync`) and lists the 6 offline-queued collections. Attempting online-only actions (backup restore, CSV import, supplier merge) shows an explicit internet-required message. | `[ ]` | |
| **7** | Owner (Profile A) | In `Settings` → `Customer access`, change the test customer status from `active` to `suspended` and confirm in `ConfirmDialog`. | Filter chip updates (`Suspended (N)`), `Updated` timestamp refreshes. No customer shop records are deleted. | `[ ]` | |
| **8** | Test Customer (Profile B) | Re-enable network connectivity in DevTools (or switch tab away and back to trigger `visibilitychange` / `online` re-check). Observe queue flush and access screen. | App detects suspension on reconnect/focus (`access_denied` / `Access temporarily suspended`), clears in-memory shop state, and stops syncing immediately on `permission-denied` (`auth_blocked`). | `[ ]` | |
| **9** | Test Customer (Profile B) | **Do NOT sign out** during suspension (Wait: also verify the sign-out warning if testing sign-out on a *copy* profile). Inspect IndexedDB (`livret_offline_queue_v1`) in DevTools Application tab. | The 2 offline-queued mutations remain safely preserved as `status: "pending"` with exact order and **no** lost entries or burned backoff. | `[ ]` | |
| **10** | Owner (Profile A) | In `Settings` → `Customer access`, restore the test customer status from `suspended` back to `active`. | Row moves back to `Active (N)`, `Updated` timestamp updates, `Added` (`createdAt`) remains unchanged (transactional preservation). | `[ ]` | |
| **11** | Test Customer (Profile B) | Click `Check access again` (or reload). Wait for queue sync (or click manual sync). Verify all Step 5 + Step 6 records. | Customer regains full workspace access. Both previously queued offline entries sync once (idempotently, no duplicates), bringing the queue to `0 pending`. All prior records remain intact. | `[ ]` | |
| **12** | Test Customer (Profile B) | Export JSON backup (`v2`, 12 collections) and CSV exports. Open `Settings` → `Restore JSON backup`, select the exported file, test **preview** + `skip_duplicates` mode. Also check `Reports` A4 Print Preview (`Ctrl+P` / `Cmd+P`). | Export includes 12 data collections (excludes `settings` and `auditLogs`). Restore preview displays accurate counts and warnings; `skip_duplicates` creates 0 duplicates and leaves existing stocktakes untouched. A4 print preview hides navigation cleanly. | `[ ]` | |
| **13** | Owner (Profile A) & Test Customer (Profile B) | Owner changes test customer status from `active` to `revoked` in `Settings` → `Customer access` and confirms. Test Customer switches tab focus away/back (or reloads) and attempts to click `Check access again`. | Row moves to `Revoked (N)` with unchanged `createdAt`. Test Customer is blocked with revoked-access state (`access_denied`), in-memory private state is cleared, and Firestore rules deny reads/writes with `permission-denied` while preserving stored records until cleanup. | `[ ]` | |

---

## Optional Negative Safety Checks (Strongly Recommended)

- **Sign-out warning with pending queue:** On a throwaway offline entry, click `Sign out` and confirm the localized EN/FR/IT warning dialog appears stating the exact pending local entry count before discarding.
- **Double-click safety:** Double-click `Save` / `Restore backup` / `Import CSV` quickly and confirm no duplicate records are written.
- **Cross-account isolation:** Attempt to navigate or read the customer's store path from Profile A (Owner) — Firestore must return `permission-denied`.
- **Unverified owner spoof check:** Covered in `firestore.rules.test.ts` Scenario 21 (run with JDK 21+ via `npm run test:rules`).

---

## Cleanup After Staging Test

1. In Profile B (Test Customer), use `Settings` → `Delete account` (re-authenticate if prompted) to remove the synthetic test store, subcollections, profile, local queue, and Auth account.
2. In Profile A (Owner), remove the synthetic test email from `Settings` → `Customer access` (or keep marked `revoked` if audit continuity of the test run is desired).
3. Record exact execution date, browser versions, device OS, and PASS/FAIL results in `docs/LIVRET_FINAL_QA_REPORT.md`.
