# Livret — Privacy Policy (DRAFT FOR LEGAL REVIEW)

> **Status: DRAFT — Not published. Does not claim GDPR/regulatory compliance until reviewed by qualified counsel.**  
> Replace all `[bracketed placeholders]` before external publication.

**Last updated:** `[TO BE SET]`  
**Data Controller / Operator:** `[LEGAL OPERATOR NAME]`, `[FULL LEGAL ADDRESS]`  
**Privacy contact:** `[PRIVACY / SUPPORT EMAIL]`

---

## 1. Data Livret Actually Collects and Stores

1. **Account identity (Firebase Authentication):**
   - Verified email address, display name (if supplied by provider), and Firebase Auth UID.
2. **Access-control allowlist (`/authorizedUsers/{emailKey}`):**
   - Normalized lowercase email address, optional customer label, optional internal note, access status (`active`, `suspended`, or `revoked`), granter UID, and creation/update timestamps.
3. **Merchant-entered shop workspace (`/users/{uid}` and `/stores/{storeId}` + 13 subcollections):**
   - Shop profile settings (store name, owner name, activity type, language `en`/`fr`/`it`, currency, date format, timezone, expense categories, profit estimation toggle).
   - Daily sales summaries (totals, optional cash/card/transfer/credit split, notes).
   - Returns, purchases, supplier payments, expenses, cash movements (including physical drawer counts).
   - Periodic stock items and immutable stocktakes.
   - Period-scoped valuation snapshots.
   - Optional customer directory entries (name, optional phone, optional note, status) and linked credit entries.
   - Optional supplier directory entries (name, optional phone, optional note, status).
   - Append-only audit logs recording create/edit/delete summaries and optional edit reasons.

## 2. What Livret Does NOT Collect

- **No payment card or billing credentials:** All purchases occur externally outside the app. Livret does not embed Stripe, payment gateways, or card forms.
- **No advertising trackers:** No ad pixels or third-party data-broker scripts are embedded.

---

## 3. Where Data Is Stored & Who Can Access It

- **Cloud database & authentication:** Google Cloud Firestore and Firebase Authentication (Project ID configured by the operator).
- **Strict workspace isolation:** Firestore Security Rules require a verified, `active` email on the allowlist and bind every shop record to `ownerUid == request.auth.uid`. Other customers and the app operator **cannot** read or modify private customer shop records through the application.
- **Local browser storage (on the user's device):**
  - Unsaved quick-entry draft and UI language/currency preferences (`localStorage`).
  - Offline mutation queue (`IndexedDB` with `localStorage` fallback) covering **6 core collections**: `dailySummaries`, `returns`, `purchases`, `supplierPayments`, `expenses`, and `cashMovements`.
  - Signing out (after confirming if unsynced entries exist) or deleting the account clears that user's local queue and draft.
- **Service Worker cache:** Static app shell files and font assets only; authenticated Firestore/Auth API responses use `NetworkOnly` and are not cached by the service worker.

---

## 4. Infrastructure / Subprocessors

- **Google Firebase** (Authentication & Cloud Firestore)
- **Web hosting provider** (`[SPECIFY HOSTING PROVIDER, E.G. VERCEL / CLOUD RUN]`)
- **Note on Firebase Starter Tier:** When hosted on Firebase Starter Tier, access enforcement and revocation are executed live in Firestore Security Rules; server-side Firebase Admin token-revocation checks are not available.

---

## 5. Export, Retention & Deletion

- **Portability:** Active users can export CSV files (ledger and stock), print A4/PDF reports, and download a JSON backup (`v2`, **12 data collections**; excludes store `settings` and `auditLogs`).
- **Suspension / revocation:** Blocks cloud access immediately while preserving stored shop records in Firestore.
- **Permanent account deletion:** Active users can trigger account deletion from `Settings` (requires recent sign-in re-authentication), which removes the user's store subcollections, store document, user profile, local offline queue, and Firebase Auth account. The operator's `/authorizedUsers/{emailKey}` allowlist record is not deleted by the customer-side flow and may be retained or removed by the operator for access history `[DEFINE RETENTION PERIOD WITH COUNSEL]`.

---

## 6. Legal Basis, Cross-Border Transfers & Regional Rights

`[INSERT APPLICABLE LEGAL BASES, INTERNATIONAL DATA TRANSFER SAFEGUARDS, RETENTION SCHEDULES, AND DATA-PROTECTION AUTHORITY RIGHTS REVIEWED BY COUNSEL FOR YOUR OPERATING JURISDICTION]`
