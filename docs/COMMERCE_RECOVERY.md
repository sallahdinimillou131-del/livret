# Livret — Superseded Commerce Runbook & Manual Access Control Reference

**Status:** **SUPERSEDED (December 29, 2026)** — Automated online payments, Stripe Checkout, webhook handling, and local/database commerce stores have been **completely removed** from Livret.

---

## 1. Current Commercial & Access Model

Customers do **not** pay inside Livret. All sales occur externally:

1. A prospective customer contacts the owner directly.
2. Product scope and purchase terms are agreed outside the app.
3. The customer pays the owner directly outside Livret.
4. The owner personally confirms receipt of payment.
5. The owner authorizes the customer's verified email address inside **Settings → Customer access** (stored at `/authorizedUsers/{emailKey}` in Cloud Firestore).
6. The owner sends the customer the Livret website link.
7. The customer signs in with their verified email address (Google or Email Link) and uses their own isolated workspace.

There are **no** Stripe keys, **no** online checkout forms, **no** subscriptions, **no** recurring billing, **no** pricing pages, and **no** payment UI anywhere in the application.

---

## 2. Removed Infrastructure

The following files, routes, and dependencies were permanently removed:

- **Deleted files:** `server/commerceApp.ts`, `server/commerceStore.ts`, `server/databaseCommerceStore.ts`, `server/backupCommerceStore.ts`, `server/commerce.test.ts`, `src/services/commerceService.ts`, `src/types/commerce.ts`.
- **Removed npm dependency & script:** `stripe` package and `test:commerce` script in `package.json`.
- **Removed Express routes:** `/api/pricing`, `/api/checkout/*`, `/api/license/*`, `/api/webhooks/stripe`, and `/api/admin/*`. `server.ts` now exposes only `GET /api/health` (`authMode: "firebase_rules_manual_allowlist"`) and returns `404` for all other `/api/*` paths.
- **Removed CSP hosts:** Stripe hosts removed from `server.ts` and `vercel.json`.
- **Removed environment variables:** `STRIPE_*` and `COMMERCE_*` removed from `.env.example`.

---

## 3. Legacy Database Collections (Locked Down)

To preserve safety if any older documents ever exist in Firestore, `firestore.rules` explicitly denies all reads and writes on the legacy collections:

- `/appConfig/{docId}` — `allow read, write: if false;`
- `/licenses/{userId}` — `allow read, write: if false;`
- `/orders/{orderId}` — `allow read, write: if false;`

---

## 4. Owner-Controlled Manual Allowlist (`/authorizedUsers/{emailKey}`)

- **Document ID:** Normalized lowercase email address (`normalizeEmailKey(email)`).
- **Schema fields:** `email`, `customerName` (optional), `note` (optional), `status` (`'active' | 'suspended' | 'revoked'`), `grantedBy`, `createdAt`, `updatedAt`.
- **Rules enforcement (`firestore.rules`):**
  - Only the verified app owner (`email_verified == true` and `email.lower() == 'sallahdinimillou131@gmail.com'`) can `list`, `create`, `update`, or `delete` allowlist entries.
  - A verified customer can `get` only their own normalized email document to display the appropriate status screen (`not_authorized`, `suspended`, `revoked`, or `unverified`).
  - Accessing `/users/{userId}`, `/stores/{storeId}`, and all 13 shop subcollections requires `isAuthorizedAccount()`.
  - Suspending or revoking an account blocks workspace reads/writes immediately in Firestore rules while **preserving** the customer's existing shop records for potential reactivation.
  - The app owner still **cannot** read or modify private customer shop records (`ownerUid == request.auth.uid`).

---

## 5. Recovery & Continuity

- **Customer shop backups:** Export versioned JSON (`v2`) backups (12 data collections; excludes `settings` and `auditLogs`) from **Settings → Export**.
- **Owner allowlist recovery:** Allowlist records live directly in Cloud Firestore (`authorizedUsers/{emailKey}`). Never commit service-account keys or weaken `firestore.rules` during recovery.
- **Emergency revocation:** Set a customer's status to `suspended` or `revoked` in **Settings → Customer access** (requires verified owner account). Note: Firebase Admin `checkRevoked: true` server-side token revocation checks are unavailable on Firebase Starter Tier; enforcement runs live via Firestore Security Rules.
