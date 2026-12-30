# Livret — Financial & Accounting Disclaimer (DRAFT FOR LEGAL REVIEW)

> **Status: DRAFT — Not published. Not legal advice.**  
> Review with qualified legal and accounting counsel in your operating jurisdiction before external publication.

**Last updated:** `[TO BE SET]`  
**Operator:** `[LEGAL OPERATOR NAME]`

---

## 1. Management Aid Only

Livret is a daily management ledger and cashbook designed to help independent shop owners organize merchant-entered summaries. All figures, totals, alerts, and reports depend strictly on the accuracy and completeness of the data entered by the merchant.

Livret is **not** certified statutory accounting software, fiscal cash-register software, a tax-filing service, or payroll/audit software.

---

## 2. Important Calculation & Reporting Limitations

- **Sales vs. payment breakdown:** If a daily sale is entered without a payment-method split (`hasBreakdown: false`), Livret does **not** guess how much was cash. Cash reconciliation explicitly flags unallocated sales so expected drawer cash is not misrepresented.
- **Date basis difference:**
  - `Cash register` reconciliation deducts cash supplier payments on their **actual settlement date**.
  - `Reports` aggregates `purchasesPaid` on the **parent purchase date**.
- **Estimated gross profit & COGS:** Gross profit and cost of goods sold (COGS) are **estimates only**. They remain unavailable unless the merchant explicitly enables estimation and enters opening and closing stock values for that exact date range (`periodSnapshots`).
- **Currency handling:** Changing the store currency updates formatting and decimal precision (for example, `XOF` uses `0` decimals; `EUR`/`USD` use `2` decimals). Livret does **not** perform automatic currency exchange-rate conversion of historical entries.
- **Overpayment clamping:** On supplier purchase settlements, remaining payable due is clamped at `0` when total payments exceed the purchase total; inspect individual supplier payment rows if an overpayment occurs.
- **Backup scope:** JSON backups (`v2`) include **12 data collections** and exclude store `settings` and `auditLogs`. CSV exports are formatted for spreadsheet viewing and are not full restore archives.

---

## 3. Professional Advice & Record Retention

Livret does **not** provide tax, VAT/GST, accounting, audit, or legal advice. Always verify statutory filings, tax calculations, and financial statements with a qualified accountant, and retain official invoices, receipts, and bank statements as required by local law.
