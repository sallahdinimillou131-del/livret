# Livret — Customer User Manual

**A Practical Guide for Independent Shop Owners**  
**Languages Supported:** English (`en`), French (`fr`), Italian (`it`)  
**Edition:** December 29, 2026 (matches actual current application)

---

## Welcome to Livret — What to Expect

Livret is your **digital daily shop ledger and cashbook**. It is designed for one shop owner managing one independent shop—on a phone, tablet, or computer.

A few things to know before you start:
- **You start with a clean slate.** New accounts begin completely empty (`€0.00` or your chosen currency). There is no fake sample data mixed into your real records.
- **Livret is NOT a barcode checkout POS.** You do not scan every item sold to a customer. Instead, you record simple daily totals (for example, your end-of-day sales summary, expenses, supplier bills, and cash counts).
- **Livret does NOT automatically change stock levels when you sell.** You update stock whenever you do a physical count.
- **One owner, one private workspace.** Your records are linked strictly to your own sign-in account.

> **Disclaimer:** Livret is a daily management aid—not a certified statutory accounting, tax-filing, or payroll service. Always keep your official receipts/invoices and verify tax obligations with a qualified accountant.

---

# Part A — Getting Started

## A.1 Opening Livret & Choosing Language and Currency
1. Open Livret in your web browser (Chrome, Safari, Firefox, or Edge).
2. On the welcome screen, pick your preferred language using the top selector: **English (`EN`)**, **Français (`FR`)**, or **Italiano (`IT`)**.
3. Pick your shop's currency: **EUR**, **USD**, **GBP**, **CHF**, **CAD**, **MAD**, or **XOF**. *(Note: `XOF` uses whole numbers with 0 decimals; the other six currencies use 2 decimals.)*

## A.2 Signing In (Two Passwordless Options)
Livret does not ask you to remember a password. Choose either option:

- **Option 1 — Continue with Google:** Click **Continue with Google**, choose your Google account, and allow sign-in.
- **Option 2 — Email Sign-In Link:**
  1. Enter your email address and request a sign-in link.
  2. Open your email inbox and click the link.
  3. **Same device:** You are signed in automatically.
  4. **Different device or browser:** If you opened the link on a phone after requesting it on a computer (or in a different browser), Livret will ask you to re-enter your email address to confirm it belongs to you. Type the exact same email address to finish signing in.

## A.2b Account Access Activation (External Purchase)
Livret does **not** process payments inside the app. After payment is confirmed directly with the seller outside Livret, the owner manually activates your verified email address.
- **If you sign in before activation (or while suspended/revoked):** You will see an **Access Gate** screen showing your email address, a **Copy** button, **Check access again**, and **Sign out**. Your existing shop records (if any) are **preserved** if an account is temporarily suspended or revoked.
- **App owner only:** When signed in with the verified owner email, **Settings → Customer access** lets you authorize customer emails, search/filter by status (`All`, `Active`, `Suspended`, `Revoked`), and suspend, revoke, or reactivate accounts (with confirmation dialogs). The owner cannot read private customer shop records.

## A.3 Navigating Around Livret
- **On a computer (desktop sidebar):** Seven sections are always visible on the left:
  **Home**, **Ledger**, **Credit & Suppliers**, **Cash register**, **Periodic stock**, **Reports**, and **Settings**.
- **On a phone (mobile):**
  - **Bottom bar:** **Home**, **Ledger**, the centered **`+` Quick Entry** button, **Stock**, and **Reports**.
  - **Top bar icons:** **Contacts** (*Credit & Suppliers*), **Cash** (*Cash register*), and **Settings**.

## A.4 First-Time Dashboard Setup
When you first arrive on **Home**:
1. **`Personalize your shop` card:** Appears if your shop name or owner name is still generic. Enter your **Shop name**, **Owner name**, and **Activity type** (*Grocery*, *General retail*, *Bakery / depot*, *Hardware*, or *Other*). You can dismiss this card if you prefer to fill it in later in **Settings**.
2. **`Getting started checklist`:** Shows 4 simple starter milestones:
   - *Name your shop*
   - *Record your opening cash*
   - *Log your first daily sale summary*
   - *Optional: add a stock item to count*
   The checklist hides automatically once you complete at least 3 steps (or if you dismiss it).

---

# Part B — First Configuration (Settings)

Open **Settings** to review your shop's setup before logging daily work:

1. **Shop Profile:** Confirm your shop name, owner name, and business activity.
2. **Language:** Switch anytime between English, French, and Italian.
3. **Currency:** Pick the currency you use every day.
   > **Important Warning:** Changing your currency later only changes the currency symbol/rounding format—it does **NOT** convert existing amounts from previous entries. Choose your real currency carefully from day one.
4. **Date Format:** Choose `YYYY-MM-DD`, `DD/MM/YYYY`, or `MM/DD/YYYY`.
5. **Timezone:** Select your shop's local timezone (12 built-in zones including Europe, Africa, North America, and UTC, plus your device's current timezone if outside the list).
6. **Expense Categories:** Customize the list used when recording expenses (starts with 7 defaults such as *Rent*, *Utilities*, *Transport*, *Packaging*, *Maintenance*, *Salaries*, *Other*). You must keep at least **1** category and can have up to **25**.
7. **Install Livret on Your Device (Optional PWA):**
   - **Android Chrome / Desktop Chrome or Edge:** Click the **Install** button in **Settings** when offered, and confirm.
   - **iPhone / iPad (Safari):** Tap the **Share** icon in Safari, then tap **Add to Home Screen**. Livret opens like an app icon right on your home screen.

---

# Part C — Daily Operations

## C.1 Recording Daily Sales
- **Objective:** Record your shop's total sales for the day (and optionally split them by payment method).
- **Where to go:** Click **`+` Quick Entry** (on Home or the mobile bottom bar), then select **Daily sales**.
- **Steps:**
  1. Check the **Date** (defaults to today).
  2. Enter the **Total amount** (you can type normally or tap the on-screen **numeric keypad**).
  3. *(Recommended)* Enter the **payment breakdown**: **Cash**, **Card**, **Transfer**, and **Credit**. If the breakdown does not add up to the full total, Livret shows the remaining amount as **Unallocated**.
  4. Add an optional **Note** (e.g., *"Busy Saturday market"*).
  5. Tap **Save**.
- **Expected result:** Your Net Sales, **Last 14 days** sales chart on **Home**, and **Reports** update immediately. The **Cash** part of your breakdown adds to your **Expected cash** in **Cash register**.
- **Important notes:**
  - If you **skip** the payment breakdown, the sale still counts in Net Sales—but it is **excluded from Expected cash** until you edit the entry and add the breakdown. **Cash register** displays a warning banner reminding you.
  - If you accidentally close the sheet before saving, Livret restores your unsaved draft (`"Unsaved draft restored."`).
  - If an entry looks identical to one already saved (same date, amount, and context), Livret shows a **duplicate warning** so you can double-check before saving twice.

## C.2 Recording Customer Returns
- **Objective:** Subtract refunded goods from your sales (and from cash if refunded in cash).
- **Where to go:** **`+` Quick Entry** → **Customer return**.
- **Steps:**
  1. Select the **Date**.
  2. Enter the **Amount** refunded.
  3. Choose the **Refund method** (*Cash*, *Card*, *Transfer*, or *Credit*).
  4. Add an optional **Reason**.
  5. Tap **Save**.
- **Expected result:** **Net sales** (`Gross sales - Returns`) decreases by the refund amount. If the refund method is **Cash**, **Expected cash** decreases too.
- **Important notes:** Returns do **not** automatically increase your stock quantities.

## C.3 Recording Merchandise Purchases & Supplier Payments
- **Objective:** Track stock you buy from suppliers, what you paid immediately, and what you still owe.
- **Where to go:** **`+` Quick Entry** → **Merchandise purchase** (to create a purchase), then **Ledger** → **Pay** (to record later payments).
- **Steps — New Purchase:**
  1. Pick the **Date** and enter the **Total amount** of the supplier bill.
  2. Enter the **Amount paid now** (enter `0` if bought completely on credit).
  3. Select the **Payment method**.
  4. Choose a **Supplier** from your directory or type the supplier's name.
  5. Add an optional **Note**, then **Save**.
- **Steps — Paying a Remaining Balance Later:**
  1. Go to **Ledger** (works on **both** desktop rows and mobile purchase cards).
  2. Find the unpaid purchase and tap **Pay**.
  3. Enter the payment **Amount**, **Date**, **Payment method**, and optional **Note**.
  4. Tap **Save**.
- **Expected result:** Remaining balance due updates automatically (`Total - Initial paid - Later payments`).
- **Important notes:**
  - In **Cash register**, a later cash supplier payment reduces cash on the **date you actually paid it**.
  - In **Reports**, paid amounts for purchases are grouped under the **original purchase's date**.

## C.4 Recording Operating Expenses
- **Objective:** Track non-merchandise running costs (rent, electricity, transport, packaging, maintenance, salaries, etc.).
- **Where to go:** **`+` Quick Entry** → **Expense**.
- **Steps:**
  1. Choose the **Date** and enter the **Amount**.
  2. Select a **Category** from your custom list.
  3. Choose the **Payment method** (*Cash*, *Card*, *Transfer*, or *Credit*).
  4. Add an optional **Description**, then **Save**.
- **Expected result:** Total expenses increase for that period.
- **Important notes:** Only expenses with payment method **Cash** reduce **Expected cash**.

## C.5 Managing Regular Customers & Credit Book
- **Objective:** Keep track of credit given to regular customers and repayments received.
- **Where to go:** **Credit & Suppliers** (desktop sidebar) or **Contacts** icon (mobile top bar) → **Customers**.
- **Steps:**
  1. Tap **Add customer** to save a customer's **Name**, optional **Phone**, and optional **Note**.
  2. Open the customer to record **Credit given** or a **Repayment** (*Cash*, *Card*, or *Transfer*).
  3. To send a payment reminder, tap the **WhatsApp** icon next to a customer with a phone number. Livret opens WhatsApp with a pre-filled message—**you review and send it manually**.
- **Expected result:** Livret shows each customer's net balance (`Credit given - Repayments`), **Amount due**, or **Overpayment** if they paid more than owed. **Cash** repayments automatically increase **Expected cash**.
- **Important notes:**
  - Use **Archive** when you stop dealing with a customer so their history stays clean.
  - **Deleting** a customer asks for confirmation and warns you that their past **credit entries are NOT deleted** and still remain in history/totals.
  - In `XOF`, decimal entries under `1` (such as `0.4`) round to `0` and are rejected with an inline message.

## C.6 Managing Suppliers & Merging Duplicates
- **Objective:** Keep one clean supplier list linked to your purchases.
- **Where to go:** **Credit & Suppliers** → **Suppliers**.
- **Steps:**
  1. Add a supplier with **Name**, optional **Phone**, and optional **Note**.
  2. If older purchases used free-text supplier names not yet in your directory, Livret shows them so you can **promote** them into formal supplier records.
  3. If you accidentally created two spellings for the same supplier, use **Merge** to combine them across your entire supplier history.
- **Expected result:** All historical purchases and linked supplier payments matching the source supplier name (ignoring letter case and extra spaces) are updated to the target supplier before removing the duplicate entry.
- **Important notes:** Full-history merging runs in paginated batches and preserves `purchaseId` links and an audit log entry. Deleting a supplier asks for confirmation first.

## C.7 Periodic Stock & Stock Counts
- **Objective:** Maintain a list of key items, record physical counts periodically, and get low-stock alerts.
- **Where to go:** **Periodic stock** (desktop) or **Stock** (mobile bottom bar).
- **Steps — Adding an Item:** Enter **Name**, **Category**, **Unit** (e.g., *kg*, *box*, *piece*), **Current quantity**, **Count date**, **Minimum threshold**, optional **Unit cost**, and optional **Note**.
- **Steps — Logging a Physical Count:** Open an item, enter the new **Counted quantity** and **Date**, and save. Livret updates the item's quantity and saves an unchangeable **stocktake log entry**.
- **Steps — Stock CSV Export / Import:**
  - Export your list to CSV anytime for spreadsheet checks.
  - Import a CSV file to preview rows before adding them.
- **Expected result:** Any item where `Last counted quantity <= Minimum threshold` triggers a **low-stock alert**. **Known stock value** sums `Quantity × Unit cost` only for items that have a unit cost greater than `0`.
- **Important notes:**
  - Stock does **not** move automatically from sales or purchases.
  - **CSV import always adds new items only**—it does not update or overwrite existing items. In the preview screen, Livret highlights **duplicate names** (matching existing items or repeated inside the CSV) with amber warnings, and enforces numeric upper bounds (`<= 10,000,000` for quantity and unit cost).

## C.8 Cash Movements & Physical Cash Counts
- **Objective:** Record money put into or taken out of the register (outside sales/purchases/expenses) and verify real cash against expected cash.
- **Where to go:** **`+` Quick Entry** → **Cash movement** (for float/deposits/withdrawals/owner draws), and **Cash register** (for physical cash counts).
- **Steps — Cash Movements:** Select **Opening float**, **Deposit**, **Withdrawal**, or **Owner draw**, enter **Amount**, **Date**, and optional **Note**, then **Save**.
- **Steps — Counting the Drawer:**
  1. Open **Cash register**.
  2. Review the visible **Expected cash** calculation lines: Opening + Deposits + Cash sales + Cash credit repayments − Cash returns − Cash purchases/supplier payments − Cash expenses − Withdrawals/Owner draws.
  3. Count the real bills and coins in your drawer, enter the **Counted amount**, pick the **Date**, and save.
- **Expected result:** Livret records a snapshot showing the **Counted amount**, **Expected at count**, and the **Variance** (difference).
- **Important notes:** Saving a physical cash count does **NOT** reset your running **Expected cash** balance—if there is a variance, keep an eye out for an unrecorded expense, unallocated sale, or counting mistake.

## C.9 Reviewing Home & Ledger History
- **Objective:** Check past entries, filter by category/date, inspect edit history, and load older pages.
- **Where to go:** **Home** (quick overview) and **Ledger** (full searchable list).
- **Steps:** Use filter tabs (*Sales*, *Returns*, *Purchases*, *Expenses*, *Cash*), date pickers, or search. Open **Audit history** to see who/when any record was created, edited, or deleted (including edit reasons). Click **Load older records** if a banner says older entries exist beyond the loaded page.
- **Important notes:** On **Home**, **Recent records** shows the latest 5 entries from sales, returns, purchases, expenses, and cash movements (it does not list supplier payments or credit entries—check **Ledger** or **Credit & Suppliers** for those).

---

# Part D — Reports & Data Management

## D.1 Viewing Financial Reports & Estimated Margin
- **Objective:** Understand how your shop performed over any day, week, month, or custom range.
- **Where to go:** **Reports**.
- **Steps:**
  1. Choose your date range (preset or custom start/end dates).
  2. Review Net sales, Returns, Expenses by category, Purchases, Payment method split, and the daily chart (capped at **62 days**).
  3. To view **Estimated gross margin** and **Estimated operating result**, enter your exact **Opening stock value** and **Closing stock value** for *that exact date range* and save the period snapshot.
- **Expected result:**
  - Period comparison percentages show `"No baseline in previous period"` if the previous period was `0` and the current period is positive.
  - Margin shows **`Estimated`** only when an exact snapshot matches your chosen dates—otherwise it displays **`Unavailable`**.

## D.2 Printing or Saving a PDF Report
- **Objective:** Produce a clean A4 summary for your own binder or your accountant.
- **Where to go:** **Reports** → **Print / Save PDF**.
- **Steps:** Open the browser print dialog, choose your printer or **Save as PDF**, ensure A4 portrait layout is selected, and save. Navigation menus are automatically hidden from the printed page.

## D.3 Exporting CSV & Creating a JSON Backup (`v2`)
- **Objective:** Keep your own copies of your shop data.
- **Where to go:** **Settings**.
- **Options:**
  - **Export Ledger CSV:** Spreadsheet-ready file with formula-injection protection and proper UTF-8 encoding for accents (`é`, `è`, `à`, etc.).
  - **Download JSON Backup (`v2`):** Exports **12 data collections** (sales, returns, purchases, supplier payments, expenses, cash movements, stock items, stocktakes, period snapshots, customers, credit entries, suppliers). *Excludes shop `settings` and `auditLogs`.*
- **Important notes:** Download a JSON backup regularly (e.g., weekly or monthly). Automated scheduled cloud backups are not built into the app.

## D.4 Restoring a JSON Backup Safely
- **Objective:** Bring back records from a Livret JSON backup (`v2` or legacy `v1`).
- **Where to go:** **Settings** → **Restore backup**.
- **Steps:**
  1. **Download a fresh backup first** before restoring anything!
  2. Select your `.json` backup file.
  3. Review the **preview** counts and confirm it belongs to your shop.
  4. Choose a restore mode:
     - **`Skip duplicates` (recommended default):** Keeps existing matching records untouched and only adds missing ones.
     - **`Replace matching`:** Overwrites matching existing records with values from the backup.
  5. Confirm restore. Livret restores parent records (*customers, purchases, stock items, suppliers*) before child records (*credit entries, supplier payments, stocktakes*) so links stay valid.
- **Important notes:** Duplicate detection compares against currently loaded pages—if you have very old records not yet loaded, load older records first before restoring.

---

# Part E — Common Situations & Troubleshooting

| Situation | What To Do |
|---|---|
| **I entered a wrong amount or date** | Open **Ledger** (or the relevant section), click **Edit**, fix the entry, optionally type a **Reason for edit**, and **Save**. The change is recorded in **Audit history**. |
| **I want to delete an entry** | Click **Delete** and read the **confirmation dialog** carefully. Deleting a **customer** warns that linked credit entries remain in history—consider **Archive** instead. |
| **Expected cash looks too low** | Check the yellow warning banner in **Cash register**—daily sales saved **without a payment breakdown** are **excluded from Expected cash**. Edit those sales to enter the cash portion. Also check if a supplier payment or expense was accidentally marked as *Cash*. |
| **Home alerts** | **Home** displays up to **3 alerts** at once: unpaid supplier purchases, cash count variance, and low-stock items (cash variance is no longer hidden when unpaid supplier balances exist). |
| **Internet stopped working in my shop** | Keep recording daily sales, returns, purchases, supplier payments, expenses, and cash movements—Livret saves them in your browser's **offline queue** (6 collections) and syncs when connection returns. *Stock counts, contacts, credit entries, settings, backups, and deletes require an internet connection.* If your account access is paused/revoked while entries are queued, syncing pauses safely without discarding your local pending items. |
| **Sync conflict appeared after reconnecting** | Another edit reached the cloud before your queued offline edit. Review the conflict prompt carefully and choose which version to keep rather than overwriting blindly. |
| **Email sign-in link says it expired or was already used** | Request a fresh link from the welcome screen (`"This sign-in link has expired or was already used. Request a fresh link below."`). |
| **Email sign-in says address doesn't match** | You opened the link on a different device/browser and typed a different email than the one requested (`"That email address does not match the sign-in link."`). Re-enter the exact email address. |
| **Google sign-in popup closed or blocked** | Tap **Continue with Google** again and finish selecting your account (`"Google sign-in was cancelled before completing."`). |
| **Backup file refused on restore** | Confirm the file is an unmodified Livret `.json` backup (`v1` or `v2`). If the error mentions a different owner/store, make sure you are signed into the matching account. |
| **I want to permanently delete my account & shop data** | Go to **Settings** → **Delete account**. Because this cannot be undone, download a JSON backup first. If you signed in more than ~4.5 minutes ago, Livret will ask you to re-authenticate before deleting. |

---

# Quick-Reference Card (Cut Out / Keep by the Counter)

### 3-Minute Daily Closing Routine
1. Tap **`+` Quick Entry** → **Daily sales** → enter total + **Cash / Card / Transfer / Credit** split.
2. Log any **Customer returns** or **Expenses** paid today (mark *Cash* only if paid from the drawer).
3. Log any **Merchandise purchases** or tap **Pay** on existing supplier balances settled today.
4. Open **Cash register** → count the bills & coins → enter your **Physical cash count** and check the variance.
5. *(Once a month)* Do a **Periodic stock** count for key items, save a **Period snapshot** in **Reports**, and download a **JSON backup** in **Settings**.

### Key Terms at a Glance
- **Net sales:** Gross daily sales minus customer returns.
- **Unallocated:** Part of a daily sale total not yet assigned to cash, card, transfer, or credit.
- **Expected cash:** What *should* be in the drawer based on cash entries recorded.
- **Variance:** Physical cash counted minus Expected cash.
- **Remaining due:** Purchase total minus initial payment and later supplier payments.
- **Amount due (customer):** Customer credit given minus repayments (positive balance owed).
- **Period snapshot:** Opening + closing stock values tied to one exact report date range for COGS & margin estimates.

### Golden Rules
1. Always enter the **payment breakdown** on daily sales so Expected cash stays accurate.
2. **Archive** inactive customers instead of deleting them if you want clean history.
3. Physical cash counts **check** the drawer—they do **not** reset Expected cash.
4. Change your **currency** only before you start real bookkeeping—changing it does **not** convert old numbers.
5. Download a **JSON backup** regularly from **Settings**.
