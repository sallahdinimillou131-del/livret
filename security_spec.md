# Livret — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Manual Owner-Controlled Authorization**: Only the verified app owner (`sallahdinimillou131@gmail.com`, `email_verified == true`) and verified emails listed in `/authorizedUsers/{emailKey}` with `status == 'active'` may read, list, create, update, or delete workspace documents (`/users/{userId}`, `/stores/{storeId}`, and all 13 subcollections).
2. **Strict Ownership Isolation**: Every `/stores/{storeId}` document has an immutable `ownerUid`. No authenticated user — including the app owner — can read, list, create, update, or delete another user's store or subcollection records.
3. **PII Isolation**: `/users/{userId}` contains `email` / `phoneNumber` and is strictly readable/writable only by `request.auth.uid == userId` when authorized.
4. **Immutable Relational Keys & Timestamps**: `storeId`, `ownerUid`, and `createdAt` cannot be modified after creation. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create/update.
5. **Master Gate**: Every subcollection write/read verifies ownership against the parent `/stores/{storeId}` document (which itself requires `isAuthorizedAccount()`) AND checks `resource.data.ownerUid == request.auth.uid` on list queries.
6. **Financial Schema Integrity**: Amounts must be finite non-negative numbers within bounded limits; breakdown sum cannot exceed `totalAmount`; `paidAmount` cannot exceed `totalAmount`; `isCash` must match `paymentMethod == 'cash'` on expenses; `kind` is locked per collection.
7. **Append-Only Audit Trail**: `/stores/{storeId}/auditLogs/{logId}` allows `create` and owner-scoped `read`/`list`/`delete` (for full account deletion), and forbids `update`.
8. **Legacy Payment Lockdown & Default Deny**: Legacy collections `/appConfig`, `/licenses`, `/orders`, and all unspecified paths are strictly denied (`allow read, write: if false`).

## 2. Attack & Access-Control Scenarios
1. **Unauthenticated Read**: `GET /stores/store_a/dailySummaries/s1` with `auth = null` -> `PERMISSION_DENIED`.
2. **Cross-Shop Read**: User B reads `/stores/store_a/dailySummaries/s1` -> `PERMISSION_DENIED`.
3. **Cross-Shop List**: User B queries `dailySummaries` under `store_a` -> `PERMISSION_DENIED`.
4. **Owner Spoofing on Create**: User A creates a sale with `ownerUid: "user_b"` -> `PERMISSION_DENIED`.
5. **Ownership Hijack on Update**: User A updates `/stores/store_a` changing `ownerUid` -> `PERMISSION_DENIED`.
6. **StoreId Poisoning**: User A creates a sale under `/stores/store_a` with `storeId: "store_b"` -> `PERMISSION_DENIED`.
7. **Shadow / Ghost Field Injection**: User A creates/updates a document with `isAdmin: true` -> `PERMISSION_DENIED`.
8. **Negative Sales Amount**: User A creates a daily summary with `totalAmount: -500` -> `PERMISSION_DENIED`.
9. **Breakdown Overflow**: User A creates a sale with `totalAmount: 100`, `breakdown: { cash: 150, card: 0, transfer: 0, credit: 0 }` -> `PERMISSION_DENIED`.
10. **Purchase Paid > Total**: User A creates a purchase with `totalAmount: 200`, `paidAmount: 250` -> `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: User A creates an expense with `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
12. **Audit Log Tampering**: User A attempts `UPDATE` on `/stores/store_a/auditLogs/a1` -> `PERMISSION_DENIED`.
13. **Legacy Payment Collections Locked**: Client/owner reads `/appConfig/pricing`, `/licenses/user_a`, or `/orders/ord_a` -> `PERMISSION_DENIED`.
14. **Unauthorized Account Blocked**: Signed-in verified user NOT in `/authorizedUsers` attempts to create `/stores/store_stranger` -> `PERMISSION_DENIED`.
15. **Suspended / Revoked Account Blocked**: User with `status: 'suspended'` or `'revoked'` attempts to read/write own store -> `PERMISSION_DENIED` (existing records remain preserved).
16. **Allowlist Privacy**: Customer reads another customer's `/authorizedUsers/{email}` or lists `/authorizedUsers` -> `PERMISSION_DENIED`.
17. **Self-Authorization / Reactivation Blocked**: Unauthorized or suspended user attempts to write own `/authorizedUsers/{email}` with `status: 'active'` -> `PERMISSION_DENIED`.
18. **App Owner Cannot Read Customer Shops**: Verified app owner reads `/stores/store_a` -> `PERMISSION_DENIED`.
19. **Unverified Email Spoofing**: Unverified auth token claiming owner email lists `/authorizedUsers` or writes a store -> `PERMISSION_DENIED`.
