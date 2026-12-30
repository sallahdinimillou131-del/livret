# Livret — Screenshot Inventory & Illustrated Instruction Booklet Plan

**Edition:** December 29, 2026  
**Purpose:** Planning blueprint for producing a polished, illustrated PDF/print customer instruction booklet and marketing brochure grounded exclusively in real Livret screens.

> **Authenticity Rule:** Never replace missing screenshots with fabricated mockups or invented UI. Only the **4 real screenshots** listed in Section 2 exist today (captured December 28, 2026, prior to the latest `PrivacySummaryModal` update). All updated and authenticated workspace screenshots in Section 3 must be captured from a real browser and signed-in staging/test account.

---

## 1. Proposed Instruction Booklet Architecture

- **Format:** A4 portrait (matches Livret's native print CSS) or A5 pocket booklet beside the shop counter.
- **Estimated Length:** **24 pages** (6 folded signatures, ideal for print or interactive PDF).

| Chapter | Pages | Title | Goal for the Reader |
|---|---|---|---|
| Cover & Welcome | 1–2 | *Livret — Your Daily Shop Ledger* | Simple promise, clean empty start note, what Livret is & is not. |
| Table of Contents & Quick Tour | 3–4 | *Finding Your Way Around* | Desktop sidebar vs. mobile top/bottom bar map. |
| Chapter 1 | 5–6 | *Getting Started & Sign-In* | External purchase & email activation, language, currency warning, Google & Email-Link sign-in, access gate screen, first setup card & checklist. |
| Chapter 2 | 7–8 | *Your First Configuration* | Settings, date format, timezone, expense categories, installing the phone PWA. |
| Chapter 3 | 9–12 | *Recording Daily Work* | Daily sales (with split!), returns, purchases & supplier `Pay`, expenses, cash movements. |
| Chapter 4 | 13–14 | *Checking the Cash Register* | Expected cash equation, unallocated sale warning, physical count & variance. |
| Chapter 5 | 15–16 | *Customers, Credit & Suppliers* | Credit balances, manual WhatsApp reminder, archiving vs. deleting, full-history supplier merge. |
| Chapter 6 | 17–18 | *Periodic Stock Counts* | Adding items, logging physical counts, low-stock alerts (`<=`), add-new-only CSV import & duplicate warnings. |
| Chapter 7 | 19–20 | *Reports, PDF & Backups* | Period comparison, exact snapshot margin estimate, A4 PDF, CSV & JSON `v2` (12 collections; excludes settings & audit history). |
| Chapter 8 | 21–22 | *Offline Mode & Troubleshooting* | Offline queue (6 collections), internet-required actions, auth-paused queue safety, login errors, account deletion precautions. |
| Back Cover | 23–24 | *Counter Quick-Reference Card* | 3-minute daily closing routine, key terms, 5 golden rules. |

---

## 2. Existing Real Screenshots (Captured December 28, 2026)

Four real screenshots exist in `docs/screenshots/` from December 28, 2026. Fresh browser captures could **not** be taken on December 29, 2026 because this container has no Playwright or Chromium binary installed.

| # | Exact File Path | Viewport | What Is Visible | Status / Recapture Note |
|---|---|---|---|---|
| 1 | `docs/screenshots/01-welcome-desktop-hero.png` | `1440×900` | Livret logo, top nav (`Overview`, `How it works`, `Security`), EN dropdown + `Sign in`, headline, Email-Link & Google sign-in card, empty-start preview card (`€0.00`). | Current for unauthenticated hero layout. |
| 2 | `docs/screenshots/02-welcome-desktop-full.png` | `1440×900` (full page) | Full unauthenticated landing page from hero through feature overview, how-it-works, security section, and footer. | Current for overview layout. |
| 3 | `docs/screenshots/03-welcome-mobile.png` | `390×844` | Responsive mobile welcome screen & sign-in flow (`scrollWidth: 390`, zero horizontal overflow). | Current for mobile welcome layout. |
| 4 | `docs/screenshots/04-privacy-modal-desktop.png` | `1440×900` | Older `Privacy & data summary` modal capture. | **OUTDATED — RECAPTURE REQUIRED:** Predates the December 28–29 update that removed `"prototype"` and Stripe wording and clarified external manual purchase + 12-collection JSON backup scope. |

---

## 3. Manual Screenshot Capture Checklist (Updated & Authenticated Screens)

Capture these on a real desktop/mobile browser using a dedicated **staging/test account** (never capture real customer personal phone numbers or private shop revenue).

| ID | Screen / State | Device | Key Visible Elements to Capture | Suggested Caption |
|---|---|---|---|---|
| **U1** | Updated `Privacy & data summary` modal | Desktop (`1440×1050`) | Updated copy: external purchase, manual access, 12-collection JSON backup, owner isolation, no `"prototype"` text. | *"Clear privacy summary — no ads, no card data stored, full export control."* |
| **G1** | `AccessGateScreen` (`not_authorized` / `suspended` / `revoked` / `unverified`) | Desktop or Mobile | Normalized email display, Copy button, `Check access again`, `Sign out`, data-preservation notice. | *"Protected workspace access activated manually after purchase confirmation."* |
| **G2** | Owner-only `Customer access` panel (`Settings`) | Desktop | Authorize email form (email/name/note), search, filter chips (`All` / `Active` / `Suspended` / `Revoked`), status controls with `ConfirmDialog`. | *"Simple owner console to authorize, suspend, revoke, or reactivate customers."* |
| **A1** | `Home` — Empty first-time state | Desktop | `Personalize your shop` card, 4-step `Getting started checklist`, zero KPIs (`€0.00`). | *"Start clean — no fake sample data mixed into your books."* |
| **A2** | `Home` — Populated dashboard | Desktop | Net sales, expected cash, up to 3 simultaneous alerts (incl. unpaid purchases + cash variance + low stock), `Last 14 days` chart, `Recent records`. | *"Your shop at a glance: daily KPIs, alerts, and last 14 days of sales."* |
| **A3** | `Quick Entry` — Daily sale with split | Mobile | Total amount, Cash/Card/Transfer/Credit inputs, `Unallocated` remainder, optional note. | *"Split daily sales by payment method so expected cash stays accurate."* |
| **A4** | `Quick Entry` — `NumericKeypad` + draft notice | Mobile | On-screen numeric keypad open; `"Unsaved draft restored."` banner. | *"Tap-friendly keypad for fast closing at the counter."* |
| **A5** | `Quick Entry` — Duplicate warning | Desktop or Mobile | Potential duplicate entry warning banner before saving. | *"Built-in duplicate check helps avoid double-entering the same day."* |
| **A6** | `Ledger` — Desktop table + filters + `Pay` | Desktop | Filter tabs, search, unpaid purchase row showing `Pay`, edit/delete icons, `Load older records` (if >500). | *"Filter every entry and settle supplier balances in one click."* |
| **A7** | `Ledger` — Mobile purchase card + `Pay` | Mobile | Stacked mobile purchase card showing remaining due and `Pay` button. | *"Settle remaining supplier balances right from your phone."* |
| **A8** | `Ledger` — `Audit history` panel | Desktop | Append-only edit/delete entries showing timestamp, summary, `before`/`after`, and edit reason. | *"Every correction keeps a clear history with your optional reason."* |
| **A9** | `Cash register` — Breakdown + unallocated warning | Desktop | All visible lines (incl. Cash credit repayments), `Expected cash` total, warning banner for unbroken sales. | *"See exactly how Livret calculates what should be in the drawer."* |
| **A10** | `Cash register` — Physical count & variance | Mobile | Counted cash input, saved count history showing `expectedAtCount` and variance. | *"Log real drawer counts to spot shortages or surpluses—without resetting expected cash."* |
| **A11** | `Credit & Suppliers` — Customer detail + WhatsApp | Mobile | Customer credit entries, net balance / `amountDue` / `overpayment`, manual WhatsApp icon. | *"Keep regular customer tabs clear and prepare manual WhatsApp reminders."* |
| **A12** | `Credit & Suppliers` — Delete customer warning | Desktop | Localized `ConfirmDialog` warning linked credit entries remain & advising Archive. | *"Safety prompts protect your financial history from accidental deletes."* |
| **A13** | `Credit & Suppliers` — Suppliers & merge | Desktop | Active suppliers, legacy free-text supplier banner, full-history merge action. | *"Consolidate duplicate suppliers across your entire purchase history."* |
| **A14** | `Periodic stock` — Item list & low-stock alert | Desktop | Items, `lastCountedQty`, `minThreshold`, low-stock highlight (`<=`), `Known stock value`. | *"Spot low-stock staples and track known stock value."* |
| **A15** | `Periodic stock` — CSV import preview & duplicates | Desktop | Add-new-only notice, duplicate warning banner, amber highlighted duplicate rows in preview modal. | *"Review new items and spot duplicate names before importing CSV."* |
| **A16** | `Reports` — Summary + Margin estimate | Desktop | Period selector, delta, payment mix, expenses by category, `Estimated` gross margin card. | *"Compare periods and unlock estimated margin with exact stock snapshots."* |
| **A17** | `Reports` — A4 Print / PDF Preview | Desktop | Browser Print Preview showing clean A4 portrait layout with nav hidden. | *"Print or save clean A4 reports for your binder or accountant."* |
| **A18** | `Settings` — Store config & currency warning | Desktop | Store profile, EN/FR/IT, currency selector + no-conversion note, date format, timezone, expense categories. | *"Tailor language, currency, date format, and expense categories once."* |
| **A19** | `Settings` — JSON backup & restore preview | Desktop | Export buttons (`12` collections noted), restore preview modal showing counts + `skip_duplicates` / `replace_matching` options. | *"Preview every JSON backup before restoring records safely."* |
| **A20** | `Settings` — Account delete confirmation | Desktop | `Delete account` confirmation dialog + re-auth warning. | *"Full control: export anytime or permanently erase your account."* |
| **A21** | Offline queue & sync status banner | Mobile | Banner naming the 6 offline-queued collections and showing pending local save count. | *"Keep logging core daily entries even when shop Wi-Fi drops."* |
| **A22** | iOS Safari PWA Install modal | Mobile | Localized *Share → Add to Home Screen* visual guide modal inside `Settings`. | *"Install Livret on your home screen like a native app."* |

---

## 4. Suggested Conceptual Diagrams to Illustrate

1. **External Purchase & Manual Access Flow** (Chapter 1): Contact Owner → External Payment → Owner Adds Verified Email (`active`) → Sign In to Isolated Workspace.
2. **Daily Shop Money Flow Diagram** (Chapter 3): Cash in vs. Cash out vs. Non-cash totals flowing to Reports.
3. **Manual vs. Automatic Module Separation Map** (Chapter 1 / 6): Daily ledger vs. Periodic Stock physical counts.
4. **Date-Basis Comparison Graphic** (Chapter 3 / 7): `Cash` (settlement date) vs. `Reports` (`PurchasesPaid` on purchase date).
5. **2-Wave Safe JSON Backup Restore Flow** (Chapter 7): Validate → Preview → Wave 1 Parents → Wave 2 Children (12 collections; excludes `settings` & `auditLogs`).

---

## 5. Visual Design Guidance (Matches Actual Livret Brand Tokens)

| Token Role | Hex Value | Usage in Booklet / Brochure |
|---|---|---|
| **Primary Ledger Green** | `#16423C` (hover `#0E2F2B`) | Chapter openers, step badges, primary callouts, table headers. |
| **Deep Ink / Obsidian** | `#111A18` | Body headings, dark structural cards, footer bands. |
| **Canvas Paper** | `#F6F7F6` | Page background tint, callout box backgrounds, clean whitespace. |
| **Surface White** | `#FFFFFF` | Screenshot frames, worked example cards, tables. |
| **Subtle Border** | `#DFE3DF` / `#C9D0C9` | Hairline rules, ledger grid accents, crisp card frames. |
| **Brass Accent** | `#B0803B` (text ink `#8A5F24`, soft `#F9F3E8`) | Warning notes, "Important" tips, golden rules, key section rules. |
| **Semantic Accents** | Positive `#146C43` · Warning `#9A6012` · Negative `#A62626` · Info `#1E4E6E` | Cash-in/cash-out arrows, alert examples, variance highlights. |

### Typography
- **Display & Headings:** **`Fraunces`** (Georgia fallback)
- **Body & UI Copy:** **`Plus Jakarta Sans`**
- **Numbers, Formulas & Codes:** **`IBM Plex Mono`** with `tabular-nums`

### Print & Layout Tips
- Keep **strictly LTR** layout across EN, FR, and IT editions.
- Never place marketing text directly over screenshots; frame real PNGs on `#F6F7F6` with a hairline `#DFE3DF` border and subtle caption below.
- Reserve generous margins (`≥ 14 mm`) for hole-punching or spiral binding.
