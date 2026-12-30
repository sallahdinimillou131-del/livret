# Livret — Refund & Support Policy (DRAFT FOR LEGAL REVIEW)

> **Status: DRAFT — Not published. Not legal advice.**  
> Replace all `[bracketed placeholders]` and confirm compliance with applicable consumer and commercial laws in your operating jurisdiction before external publication.

**Effective date:** `[TO BE SET]`  
**Operator:** `[LEGAL OPERATOR NAME]`  
**Support contact:** `[SUPPORT EMAIL]`

---

## 1. External Payment & Manual Fulfillment

- All Livret purchases are agreed and settled **directly outside the application**.
- No online checkout, payment gateway, card processing, or automatic recurring billing occurs inside Livret.
- Access is enabled manually once the operator confirms receipt of external payment and adds the customer's verified email address to the allowlist (`status: active`).

---

## 2. Refund Requests

- Refund requests are handled directly between the customer and `[LEGAL OPERATOR NAME]` outside the application, based on the purchase agreement and applicable local law.
- Eligibility window and refund conditions: `[SPECIFY REFUND WINDOW, EXCEPTIONS, AND METHOD — E.G. BANK TRANSFER / ORIGINAL EXTERNAL METHOD]`.
- Expected review timeline: `[SPECIFY RESPONSE TIME, E.G. X BUSINESS DAYS]`.

---

## 3. Effect of Refund, Cancellation, or Revocation on Shop Data

- When access is set to `suspended` or `revoked`, Firestore Security Rules immediately block cloud workspace reads and writes.
- Stored shop records are **not** automatically deleted by suspension or revocation.
- Final data-export window (if offered before account closure): `[SPECIFY WHETHER AND HOW A CUSTOMER MAY EXPORT DATA UPON CANCELLATION OR REFUND]`.
- Customers are encouraged to download JSON (`v2`, 12 data collections) and CSV backups regularly while their account is active.

---

## 4. Support Scope & Contact

- Support covers: manual access activation, email-address change requests, suspension/restoration inquiries, and technical issue reports.
- Support does **not** include accounting, bookkeeping, tax filing, or legal advice.
- Contact: `[SUPPORT EMAIL]` · Expected response target: `[SPECIFY TARGET HOURS/DAYS]`.
