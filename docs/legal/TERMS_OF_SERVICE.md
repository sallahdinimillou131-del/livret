# Livret — Terms of Service (DRAFT FOR LEGAL REVIEW)

> **Status: DRAFT — Not published. Not legal advice.**  
> Replace all `[bracketed placeholders]` and have qualified legal counsel in your operating jurisdiction review and approve this document before external publication or customer onboarding.

**Effective date:** `[TO BE SET]`  
**Operator:** `[LEGAL OPERATOR NAME]`  
**Registered address:** `[FULL LEGAL ADDRESS]`  
**Business registration / Tax ID:** `[REGISTRATION NUMBER]`  
**Support contact:** `[SUPPORT EMAIL]`

---

## 1. What Livret Is (and Is Not)

Livret is a **cloud-backed, single-owner daily business ledger and cashbook Progressive Web App (PWA)** designed for independent small retail shops. It allows an authorized shop owner to enter daily sales summaries, returns, purchases, supplier payments, expenses, cash movements, periodic stock counts, customer credit notes, supplier directory records, and view management reports.

Livret is **not**:
- a barcode or receipt-issuing point-of-sale (POS) terminal;
- certified statutory accounting, bookkeeping, audit, or fiscal-memory software;
- a tax-filing or VAT/GST calculation engine;
- a payroll, HR, or multi-staff permissions system; or
- an online payment processor or invoicing gateway.

---

## 2. External Purchase & Manual Access Activation

- All commercial agreements and payments happen **directly outside the application**.
- Livret contains **no** online checkout, **no** payment-card forms, **no** advertised in-app pricing, and **no** automatic recurring subscriptions.
- After confirming payment externally, the operator manually authorizes the customer's verified email address (`status: active`) in the Livret access allowlist so the customer can sign in and access their isolated workspace.

---

## 3. Account Eligibility, Security & Ownership

- Each authorized, verified email address (via Google Sign-In or passwordless email sign-in link) opens one isolated workspace bound to its authenticated owner UID.
- Customers are responsible for securing their email/Google account and devices.
- Unauthorized attempts to access another shop's workspace, tamper with client code, or use Livret for unlawful activities are prohibited.

---

## 4. Suspension, Revocation & Data Preservation

- If an account's access status is changed to `suspended` or `revoked`, Firestore Security Rules immediately block cloud reads and writes for that workspace.
- Suspending or revoking access **does not delete** existing shop records stored in Firestore; records remain preserved so access can be restored if appropriate.
- Open tabs re-check authorization when regaining focus or connectivity and clear in-memory private state if access is blocked. Unsynced local offline entries remain on the device unless the user explicitly confirms signing out or clears browser data.
- `[INSERT ADVANCE NOTICE & EXPORT WINDOW FOR SERVICE DISCONTINUATION OR TERMINATION]`

---

## 5. Backups, Exports & Merchant Responsibility

- Merchants can export CSV files and versioned JSON backups (`v2`, covering **12 data collections**; store `settings` and `auditLogs` are excluded).
- Existing `stocktakes` are immutable and are never overwritten during restore.
- Because local browser storage can be cleared by the user or operating system, merchants are responsible for keeping regular external backups and retaining legally required original receipts/invoices.

---

## 6. Service Availability & Limitation of Liability

- The operator provides Livret using reasonable commercial efforts but makes no guarantee of uninterrupted or error-free availability (including third-party cloud infrastructure availability such as Google Firebase and hosting providers).
- `[INSERT LIABILITY CAP, WARRANTY DISCLAIMER, AND GOVERNING LAW / JURISDICTION REVIEWED BY COUNSEL]`
