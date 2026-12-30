# Livret — Legal & Commercial Launch Readiness Checklist

> **Draft template for legal review.** Have qualified legal counsel in your operating jurisdiction review and finalize these terms, privacy notices, and refund policies before onboarding paying customers.

---

## 1. Terms of Service (Key Provisions to Finalize)

- **Operator identity:** Full legal name, registered address, business registration number, and support contact email.
- **Product description:** Livret is a **cloud-backed, single-owner daily financial ledger and cashbook PWA** for independent small retailers. It is *not* a barcode point-of-sale (POS) system, tax-filing engine, payroll platform, or certified statutory accounting software.
- **Account ownership & eligibility:** Each verified, owner-authorized email address owns one isolated shop workspace (`stores/{storeId}`). Account owners are responsible for maintaining access to their sign-in email / Google account.
- **External purchase & manual access:** Purchases are agreed and paid directly outside the application. Access is activated manually by the operator for the customer's verified email address after payment confirmation.
- **Acceptable use:** Lawful retail record-keeping only; no reverse engineering or attempts to access another store's data.
- **Service availability & liability:** Reasonable commercial efforts to maintain uptime, no guarantee of uninterrupted service, and limitation of liability consistent with local consumer/commercial law.

---

## 2. Privacy Policy Summary (GDPR / Regional Alignment)

- **Data collected:**
  - Account identity: email address, display name, Firebase Auth UID.
  - Access control record (owner-managed allowlist): normalized email address, optional customer name, optional internal note, access status (`active`, `suspended`, `revoked`), granter UID, and timestamps.
  - Merchant-entered ledger data: daily sales summaries, returns, purchases, supplier payments, operating expenses, cash movements, stock items, stocktakes, period valuation snapshots, optional customer credit notes (name, optional phone, balance notes), supplier directory entries (name, optional phone, notes), and append-only audit logs.
- **No online payment card processing:** Livret does **not** embed Stripe, payment gateways, checkout forms, or card-collection fields. All payments occur externally outside the application.
- **Storage & isolation:** Stored in Google Cloud Firestore with strict owner-only security rules (`ownerUid == request.auth.uid`) plus manual allowlist gating (`isAuthorizedAccount()`). The operator cannot read private customer shop records. Offline browser storage uses `localStorage` for the 6 offline-queued collections and UI drafts/preferences, cleared on sign-out/account deletion where applicable.
- **User rights:**
  - **Portability:** Versioned JSON backup export (`v2`, covering **12 data collections**; excludes store `settings` and `auditLogs`), ledger CSV export, stock CSV export, and printable A4/PDF reports.
  - **Erasure:** While the account is active, in-app account deletion removes the user's store subcollections, store document, user profile, local offline queue, and Firebase Auth account (requiring recent re-authentication).
- **Subprocessors to list in final policy:** Google Firebase (Authentication & Cloud Firestore) and your chosen web hosting provider. No advertising trackers or third-party payment processors are integrated into the app.

---

## 3. Commercial Access Scope Definition

- **Sales model:** External direct sale agreed outside the app. There are **no** in-app subscriptions, **no** monthly/annual automatic renewals, and **no** in-app payment forms or advertised prices.
- **Access lifecycle:** Once payment is confirmed externally, the owner adds the customer's verified email address to the allowlist with status `active`.
- **Suspension & revocation:** If access is set to `suspended` or `revoked`, workspace reads and writes are immediately blocked by Firestore Security Rules, while the customer's existing shop records remain **preserved** (never automatically deleted) so access can be restored if appropriate.
- **Service discontinuation notice:** Define clearly in final terms what advance notice and data-export window will be provided if the service is ever discontinued.

---

## 4. Refund & Support Policy (External Handling)

- **Refund requests:** Handled directly between the customer and the operator outside the app, following the terms agreed at purchase and applicable local consumer/commercial law.
- **Effect of revocation:** Revoking access blocks cloud workspace access via Firestore Security Rules without erasing stored records. Consider documenting whether customers receive a final data-export window upon cancellation/refund.
- **Support process:** Document expected response times and the operator contact email for access activation, email changes, or refund requests.

---

## 5. Financial & Accounting Disclaimer

- **Management aid only:** Livret records merchant-entered summaries and calculates helper figures (net sales, expected cash, supplier remaining balances, customer credit balances, and optional period-scoped gross profit estimates).
- **Estimation transparency:** Gross profit and COGS are explicitly labeled as **estimates** and depend solely on merchant-entered opening/closing stock values for the chosen period.
- **Professional advice:** Livret does **not** constitute certified bookkeeping, tax, VAT/GST, audit, or legal advice. Merchants should verify statutory obligations and filings with a qualified accountant and retain official receipts/invoices as required by local law.

---

## 6. Pre-Launch Checklist Before Onboarding Customers

1. Run `npm run test:rules` in an environment with Java installed (Firestore Emulator) to execute all 22 automated security-rule contract scenarios.
2. Perform a live authenticated test pass with a verified customer account (authorize → sign in → CRUD → offline queue → suspend → verify blocked & data preserved → reactivate → export/restore).
3. Perform real-device smoke tests (iOS Safari PWA + Android Chrome PWA + desktop Chrome/Safari), including Email-Link sign-in and A4 PDF printing.
4. Capture fresh screenshots of the updated `PrivacySummaryModal`, `AccessGateScreen`, owner-only `CustomerAccessPanel`, and authenticated workspace views.
5. Publish reviewed legal pages (Terms of Service, Privacy Policy, Refund Policy, Disclaimer) and link them from your website/onboarding message or app footer.

---

## 7. Prepared Draft Legal Pages (Not Yet Approved or Published)

All four documents have been drafted in standalone Markdown for counsel review and as localized (EN / FR / IT) **draft** reader modals inside the app (`src/data/legalDrafts.ts`, `src/components/LegalDocumentModal.tsx`):

- **Terms of Service (Draft):** `docs/legal/TERMS_OF_SERVICE.md`
- **Privacy Policy (Draft):** `docs/legal/PRIVACY_POLICY.md`
- **Refund & Support Policy (Draft):** `docs/legal/REFUND_AND_SUPPORT_POLICY.md`
- **Financial & Accounting Disclaimer (Draft):** `docs/legal/ACCOUNTING_DISCLAIMER.md`

> Every draft clearly flags `[bracketed placeholders]` for operator identity, contact email, retention windows, refund timeline, and governing law. Do **not** remove the draft banner or publish externally until reviewed and approved by qualified legal counsel.

### Related Staging Validation Artifacts
- Live 12-step E2E checklist: `docs/LIVRET_LIVE_E2E_CHECKLIST.md`
- Browser & responsive QA kit: `e2e/playwright.config.mjs`, `e2e/livret.spec.mjs`, `e2e/README.md`
- Executable Firestore Emulator tests (26 scenarios): `firestore.rules.test.ts` (JDK 21+ required)
