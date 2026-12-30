# Livret — Marketing & Sales Reference

**Product:** Livret — Daily Shop Ledger  
**Edition:** December 29, 2026  
**Commercial Status Note:** All sales occur **externally** outside the application. After direct payment confirmation, the operator manually authorizes the customer's verified email address for access. There is **no** online checkout, **no** Stripe integration, **no** subscription or recurring billing, and **no** pricing page or payment UI inside Livret. Never advertise invented prices, discounts, launch promotions, or trial countdowns.

> **Evidence Policy**  
> Every capability described in this guide corresponds strictly to the actual Livret codebase. Business scenarios below are **clearly labeled illustrative examples**—not customer testimonials, measured statistics, or guaranteed outcomes. No fabricated ROI claims, user counts, reviews, or tax-compliance guarantees appear anywhere in this document.

---

## 1. Target Audience

### Best Fits
- **Independent, single-owner small retailers** who manage their shop personally and want clear daily numbers without learning accounting software or buying POS hardware.
- **Cash-heavy and mixed-payment shops** (cash, card, bank transfer, informal customer credit) that need to know how much cash *should* be in the drawer at closing time.
- **Shops working with local suppliers on partial or deferred payments** that currently track unpaid bills on paper slips or WhatsApp messages.
- **Multilingual / regional owners** operating in **English, French, or Italian**, across currencies including `EUR`, `USD`, `GBP`, `CHF`, `CAD`, `MAD`, and zero-decimal `XOF`.

### Unsuitable Businesses (Be Honest Up Front)
- **Supermarkets or high-SKU stores** needing barcode scanning, receipt printers, and automatic item-level stock deduction at checkout.
- **Multi-employee retail chains** needing staff logins, cashier permissions, shift tracking, or role-based approvals.
- **Restaurants, cafés, or kitchens** needing table ordering, split checks, or recipe costing.
- **Businesses looking for certified statutory accounting, VAT/GST e-invoicing, or payroll filing.**

---

## 2. Core Customer Problems Livret Solves

1. **End-of-day cash guesswork:** At closing, the owner knows roughly how much money is in the drawer, but cannot tell if the drawer is actually short, over, or right.
2. **Mixed-payment confusion:** Money came in by cash, card, transfer, and regular-customer credit—hard to separate in a paper notebook.
3. **Forgotten supplier balances & customer credit:** Partial payments to wholesalers or small tabs for regular neighbors get buried across loose notes.
4. **Slow or lost paper records:** Notebooks get damaged, misplaced, or require hours with a calculator to total a month.
5. **Overkill software:** Full POS/ERP tools feel expensive, complex, cluttered with buttons a small owner never touches, and tied to recurring monthly subscriptions.

---

## 3. Value Proposition & Key Selling Points

### Core Value Proposition
> **Know your shop’s daily numbers in under a minute.**  
> Livret replaces messy paper cashbooks with one calm, private digital ledger built specifically for a single independent shop owner—covering daily sales, cash register checks, expenses, supplier balances, customer credit, periodic stock counts, and printable reports.

### Verified Selling Points
- **Built for one owner, zero clutter:** No multi-staff setup, no barcode catalog required, no bloated ERP screens. Start recording real daily summaries immediately on a clean, empty account.
- **Daily cash reconciliation built in:** Enter a daily sale's payment split (`cash`, `card`, `transfer`, `credit`) and Livret continuously calculates **Expected cash**—including cash credit repayments and cash supplier payments—and logs physical drawer count variances.
- **Tracks who you owe & who owes you:** Manage supplier purchases with partial/later dated payments (`Pay` on both desktop and mobile) and maintain a lightweight customer credit book with manual **WhatsApp** reminder links.
- **Honest period-scoped margin estimates:** Optional COGS, gross margin, and operating result estimates are shown *only* when you save exact opening and closing stock values for that period—clearly labeled **`Estimated`** or **`Unavailable`**.
- **Works when shop Wi-Fi drops:** Core daily records (`dailySummaries`, `returns`, `purchases`, `supplierPayments`, `expenses`, `cashMovements`) queue offline in the browser and sync automatically when back online.
- **Portable, private, yours:** Strict owner-only cloud isolation, no ads or data selling, formula-safe CSV exports, versioned JSON backups (`v2`, 12 data collections; excludes settings and audit history), A4/PDF printable reports, and permanent account deletion.
- **No subscriptions or in-app billing:** Purchases are arranged and paid directly outside the app; access is activated manually for your verified email address after confirmation.
- **Ready for your counter:** Responsive desktop and phone PWA (`Add to Home Screen`) in **English, French, and Italian** across **7 currencies** (including 0-decimal `XOF`).

---

## 4. Product Positioning & Fair Comparison Matrix

**Category:** Digital daily financial ledger & cashbook PWA for independent small retailers.

| Criterion | Paper Notebooks | Spreadsheets | Basic Cashbook Apps | Full POS / ERP Systems | **Livret** |
|---|---|---|---|---|---|
| Daily setup effort | Very low | Medium–High (formulas break) | Low | High (SKUs, hardware, training) | **Low** (clean empty start, daily summaries) |
| Cash drawer variance check | Manual calculator | Manual formula maintenance | Basic balance only | Yes (per register/shift) | **Yes** (visible breakdown + variance log) |
| Sales split (cash/card/transfer/credit) | Manual columns | Possible if self-built | Often cash-only | Yes | **Yes** (tracks unallocated remainder) |
| Supplier partial/dated payments | Loose slips / manual | Easy to mismatch dates | Rarely linked | Yes | **Yes** (purchase-linked dated payments) |
| Customer credit book | Paper tabs | Manual sheet | Rare | Often add-on module | **Yes** (balances + manual WhatsApp link) |
| Periodic stock count & alerts | Separate sheet | Separate sheet | No | Full real-time SKU engine | **Lightweight periodic counts** (not auto-deducted) |
| Printable A4 / PDF reports | Re-copy manually | Needs layout tweaking | Limited | Yes | **Yes** (clean A4 print CSS) |
| Offline daily entry | Yes (paper) | Often local only | Varies | Often hardware-dependent | **Yes** (6 core collections queued & synced) |
| Audit trail of edits | Crossed-out ink | Usually none | Rare | Yes | **Yes** (append-only history + edit reason) |
| Multi-staff / barcode checkout | No | No | No | **Yes** | **No** (single owner only) |
| Commercial model | Stationery cost | Free / Office license | Often freemium/ads | Monthly subscription | **External direct purchase** *(manual access, no in-app billing)* |

---

## 5. Real Business Use Cases *(Illustrative Examples)*

> All figures below are **illustrative examples** demonstrating how Livret workflows operate—they are not customer testimonials or performance guarantees.

### Use Case 1: Small Neighborhood Shop
- **Context:** A solo owner sells everyday household goods, accepts cash and card, and grants small weekly tabs to familiar neighbors.
- **Problems before Livret:** End-of-day cash drawer rarely matched memory; neighbor tabs lived on sticky notes behind the counter.
- **How Livret helps:** Uses **Quick Entry** for one daily sale summary split between cash and card, records small expenses immediately, and logs neighbor tabs in **Credit & Suppliers**.
- **Modules used:** `Home`, `Quick Entry`, `Cash register`, `Credit & Suppliers`, `Reports`.
- **Illustrative example:** On Tuesday, the owner logs `€320.00` total sales (`€210.00` cash, `€90.00` card, `€20.00` credit), pays `€15.00` cash for cleaning supplies, and receives a `€30.00` cash repayment from a regular customer. **Cash register** reflects `+€210.00 + €30.00 - €15.00 = +€225.00` net change.
- **Value gained:** Clear closing count and organized neighbor balances without remembering mental math.
- **Honest limitation:** Individual items sold are not scanned or auto-deducted from stock.

### Use Case 2: Kiosk / Newsstand
- **Context:** Fast-paced counter handling dozens of small cash purchases every hour, with morning restock deliveries paid partly in cash.
- **Problems before Livret:** No time to tap every newspaper, drink, or snack into a POS; supplier delivery bills get stacked in a drawer.
- **How Livret helps:** Logs one closing **Daily sales** total at night using the touch **NumericKeypad**, records morning **Merchandise purchases** with partial paid amounts, and counts cash against **Expected cash**.
- **Modules used:** `Quick Entry` (with `NumericKeypad`), `Ledger` (`Pay`), `Cash register`.
- **Illustrative example:** Morning drink delivery costs `€180.00`; owner pays `€80.00` cash now and leaves `€100.00` due. Three days later, the owner taps **Pay** on mobile in **Ledger** to settle `€100.00` cash—reducing cash on the settlement date while **Reports** keeps the purchase grouped cleanly.
- **Value gained:** Takes under a minute at closing without slowing down counter service.
- **Honest limitation:** Does not print fiscal customer receipts.

### Use Case 3: Small Grocery Business
- **Context:** Independent grocery buying from 4–6 wholesalers and tracking perishable/staple counts weekly.
- **Problems before Livret:** Running low on key staples without notice; unclear whether a busy month actually generated a healthy margin.
- **How Livret helps:** Maintains key staples in **Periodic stock** with minimum thresholds (`<= minThreshold` alerts) and saves monthly opening/closing stock valuations in **Reports** for an **Estimated gross margin** view.
- **Modules used:** `Periodic stock`, `Credit & Suppliers`, `Ledger`, `Reports`, `Settings` (JSON backup).
- **Illustrative example:** Flour has minimum threshold `10` bags; owner counts `8` bags → **Home** and **Periodic stock** flag a low-stock alert. At month end, owner saves exact opening (`€2,400`) and closing (`€2,100`) stock values for `[Dec 1–Dec 31]` to view an **Estimated** gross margin.
- **Value gained:** Timely restock reminders and period-honest margin visibility.
- **Honest limitation:** Owner must count stock manually—sales do not auto-subtract bags.

### Use Case 4: Market Trader
- **Context:** Mobile vendor operating at outdoor markets with unreliable cellular signal and cash-only sales in `XOF` (or `EUR`).
- **Problems before Livret:** Connectivity drops during market hours; paper tally sheets get creased or wet.
- **How Livret helps:** Installs Livret as a **phone PWA** (`Add to Home Screen`). Logs expenses, purchases, and daily closing totals offline—the **offline queue** syncs automatically once back on reliable signal. Supports `XOF` with whole-number rounding (0 decimals).
- **Modules used:** Phone PWA, `Quick Entry`, Offline Queue, `Cash register`.
- **Illustrative example:** During market morning in Dakar, trader records `12,500 XOF` transport expense and `45,000 XOF` wholesale purchase offline; entries sync cleanly when back home on Wi-Fi.
- **Value gained:** Reliable daily cashbook that fits in a pocket and survives weak signal.
- **Honest limitation:** Contact/credit book edits, stock counts, settings, backups, and deletes require an active connection.

### Use Case 5: Bakery / Small Food Retailer
- **Context:** Early-morning bakery depot tracking daily counter revenue, packaging/utility expenses, and supplier flour/packaging bills.
- **Problems before Livret:** Owner draws cash from the till for household needs and forgets whether the till is actually short or just reduced by the draw.
- **How Livret helps:** Records **Owner draws** separately from shop **Expenses** via **Cash movement**, keeps packaging/utilities/rent in custom **Expense categories**, and checks the **Last 14 days** sales chart on **Home**.
- **Modules used:** `Home`, `Quick Entry` (`owner_draw`, `expense`), `Cash register`, `Reports` (Print/PDF).
- **Illustrative example:** Owner takes `€60.00` as an `Owner draw` instead of an expense—so **Expected cash** drops by `€60.00`, while shop operating expenses remain accurate.
- **Value gained:** Separates personal draws from real business operating costs.
- **Honest limitation:** Does not track ingredient recipes, waste percentages, or bakery production batches.

### Use Case 6: Independent Business Owner Switching From Paper
- **Context:** Established shop owner who trusts paper habits and worries about losing data or being locked into an app.
- **Problems before Livret:** Fear of losing years of records or paying endless monthly fees for software they can't leave.
- **How Livret helps:** Starts with **passwordless sign-in** (Google or Email link), prints clean **A4 PDF monthly reports** for their physical binder, exports **CSV** spreadsheets anytime, and saves **JSON backups (`v2`, 12 collections)** with safe preview-before-restore.
- **Modules used:** `Welcome`, `Reports` (Print/PDF), `Settings` (CSV, JSON backup/restore, `Privacy & data summary`).
- **Illustrative example:** At the end of each month, owner prints the A4 summary for the shop folder and downloads a `.json` backup to keep on their laptop.
- **Value gained:** Digital speed with full physical portability and ownership of records.
- **Honest limitation:** Automated scheduled cloud backups are not built into the app—owners download backups manually from Settings.

---

## 6. Approved Marketing Messages & Copy

### Concise Product Description (1 Sentence)
> Livret is a calm, single-owner daily financial ledger and cashbook PWA that helps independent small shops track daily sales, cash register balances, expenses, supplier dues, customer credit, and reports—without complex POS hardware.

### Professional Product Description (Short Paragraph)
> Built for independent, owner-operated retailers, Livret replaces paper cashbooks and fragile spreadsheets with a focused daily management ledger. Enter your daily sales summaries with payment splits, record returns, purchases, dated supplier payments, expenses, cash movements, customer credit notes, and periodic stock counts from any phone or computer. Livret checks expected cash against physical counts, surfaces unpaid balances, cash variance, and low-stock items, keeps an append-only edit history, queues 6 core daily record types offline, and exports clean A4 PDF reports, CSVs, and versioned JSON backups (12 data collections; excludes settings and audit history)—all strictly isolated to one owner account in English, French, or Italian.

### Elevator Pitch (~25 Seconds)
> Most small shop owners don't need a complicated barcode POS system—they just want to know how much they sold today, how much cash should be in the drawer, what they still owe suppliers, and what regular customers owe them. Livret gives them that exact digital cashbook on their phone or laptop in under a minute a day, with offline entry support for core daily records, printable reports, and portable JSON/CSV backups—no spreadsheets, no ads, and no cluttered team menus.

### Longer Sales Presentation Outline
1. **The Daily Problem:** Paper notebooks lose math accuracy; spreadsheets break on phones; full POS systems feel expensive and bloated for one-person shops.
2. **Meet Livret:** One focused digital ledger designed for a single shop owner—clean empty start, ready on phone or desktop.
3. **Your 3-Minute Closing Routine:** Log daily sales (with cash/card/transfer/credit split), expenses, returns, and supplier payments → count your drawer against Expected cash.
4. **Beyond the Till:** Track regular customer credit (with manual WhatsApp reminders), manage supplier balances cleanly, log periodic stock counts with low-stock alerts, and check period-scoped margin estimates.
5. **Peace of Mind:** Queues 6 core daily record types offline, tracks edit history, isolates your shop privately, and lets you export A4 PDFs, CSVs, and JSON backups (12 collections) anytime.
6. **Honest Fit:** Clear about what it is (a daily cashbook & management ledger) and what it isn't (not a barcode POS, multi-staff system, or certified tax software).

---

## 7. Frequently Asked Questions (Accurate Answers)

- **Does Livret work as a barcode checkout POS?**  
  No. Livret records daily summaries rather than scanning individual items or printing customer receipts.
- **Does Livret automatically deduct stock when I record a sale?**  
  No. Stock quantities update only when you record a periodic physical count or edit an item.
- **Can I give staff or cashiers their own logins?**  
  No. Livret is built strictly for one shop owner with one isolated account.
- **Does it work if my internet connection drops?**  
  Yes for core daily entries (sales summaries, returns, purchases, supplier payments, expenses, and cash movements). Stock counts, contacts, credit entries, settings, backups, and deletions require an internet connection.
- **Can I install it like an app on my phone?**  
  Yes. It is a Progressive Web App (PWA) installable on Android Chrome, desktop Chrome/Edge, and iPhone/iPad Safari (*Share → Add to Home Screen*).
- **Which languages and currencies are supported?**  
  English, French, and Italian (LTR). Currencies: `EUR`, `USD`, `GBP`, `CHF`, `CAD`, `MAD` (2 decimals), and `XOF` (0 decimals).
- **Can I export or leave with my data?**  
  Yes. Export Ledger or Stock CSV files, print clean A4/PDF reports, download a versioned JSON backup (`v2`, 12 data collections; excludes settings and audit history), or permanently delete your account and records from Settings.
- **Is there a monthly subscription or in-app checkout?**  
  No. There are no subscriptions, recurring charges, or in-app payment forms. Purchases are handled externally outside Livret, and access is enabled manually for your verified email address after payment confirmation.
- **Is Livret certified tax or accounting software?**  
  No. It is a daily management ledger aid. Always retain official invoices/receipts and consult a qualified accountant for statutory tax filings.

---

## 8. What Livret Does — and What It Does Not Do

- **Does:** Daily sales summaries & payment splits, returns, purchases & dated supplier payments, operating expenses, cash movements & physical count variance, customer credit book + manual WhatsApp links, periodic stock counts & low-stock alerts, period-scoped COGS/margin estimates, 14-day Home sales chart, append-only audit log, EN/FR/IT, 7 currencies, offline queue (6 collections), PWA install, A4/PDF print, CSV exports, JSON backup/restore (`v2`), owner-only Firestore isolation, permanent account deletion.
- **Does Not:** Barcode scanning, receipt printing, automatic stock deduction, multi-employee logins/RBAC, automated WhatsApp/SMS sending, tax/VAT filing, payroll, currency conversion of historical entries, scheduled cloud backups, or recurring subscriptions.
