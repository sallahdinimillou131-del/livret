import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

/**
 * Executable Firestore Security Rules Test Suite (26 scenarios)
 * Covers original 13 Dirty Dozen & owner-isolation invariants PLUS
 * 13 public self-registration, verified-user gating, PII isolation,
 * immutability, parent-reference, legacy allowlist restriction, and payment lockdown checks.
 *
 * Run with JDK 21+ installed:
 *   npm run test:rules
 */
const PROJECT_ID = 'demo-livret-rules-test';
const OWNER_EMAIL = 'sallahdinimillou131@gmail.com';

function makeStoreDoc(ownerUid: string, storeId: string) {
  return {
    storeId,
    ownerUid,
    storeName: 'Test Shop',
    ownerName: 'Owner',
    activity: 'grocery',
    locale: 'en',
    currency: 'EUR',
    dateFormat: 'YYYY-MM-DD',
    timezone: 'UTC',
    expenseCategories: ['Rent', 'Utilities'],
    profitEstimation: { enabled: false, openingStockValue: null, closingStockValue: null },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function makeSaleDoc(ownerUid: string, storeId: string, overrides: Record<string, unknown> = {}) {
  return {
    storeId,
    ownerUid,
    kind: 'sale',
    date: '2026-12-26',
    totalAmount: 100,
    hasBreakdown: true,
    breakdown: { cash: 60, card: 40, transfer: 0, credit: 0 },
    createdBy: 'Owner',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

async function run() {
  const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  const testEnv: RulesTestEnvironment = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules },
  });

  try {
    // Seed privileged fixtures bypassing rules
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'authorizedUsers', 'a@example.com'), {
        email: 'a@example.com',
        customerName: 'User A',
        status: 'active',
        grantedBy: 'owner_uid',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'authorizedUsers', 'b@example.com'), {
        email: 'b@example.com',
        customerName: 'User B',
        status: 'active',
        grantedBy: 'owner_uid',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'authorizedUsers', 'suspended@example.com'), {
        email: 'suspended@example.com',
        status: 'suspended',
        grantedBy: 'owner_uid',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'authorizedUsers', 'revoked@example.com'), {
        email: 'revoked@example.com',
        status: 'revoked',
        grantedBy: 'owner_uid',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'stores', 'store_a'), makeStoreDoc('user_a', 'store_a'));
      await setDoc(doc(db, 'stores', 'store_a', 'dailySummaries', 's1'), makeSaleDoc('user_a', 'store_a'));
      await setDoc(doc(db, 'stores', 'store_a', 'auditLogs', 'a1'), {
        storeId: 'store_a',
        ownerUid: 'user_a',
        entityType: 'sale',
        entityId: 's1',
        action: 'create',
        summary: 'Sale created',
        actor: 'Owner',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'stores', 'store_suspended'), makeStoreDoc('user_susp', 'store_suspended'));
      await setDoc(
        doc(db, 'stores', 'store_suspended', 'dailySummaries', 'ss1'),
        makeSaleDoc('user_susp', 'store_suspended')
      );
      await setDoc(doc(db, 'appConfig', 'pricing'), { priceCents: 1000 });
      await setDoc(doc(db, 'licenses', 'user_a'), { status: 'active' });
      await setDoc(doc(db, 'orders', 'ord_a'), { ownerUid: 'user_a', status: 'paid' });
    });

    const unauthDb = testEnv.unauthenticatedContext().firestore();
    const ownerDb = testEnv
      .authenticatedContext('owner_uid', { email: OWNER_EMAIL, email_verified: true })
      .firestore();
    const userADb = testEnv
      .authenticatedContext('user_a', { email: 'a@example.com', email_verified: true })
      .firestore();
    const userBDb = testEnv
      .authenticatedContext('user_b', { email: 'b@example.com', email_verified: true })
      .firestore();
    const strangerDb = testEnv
      .authenticatedContext('user_stranger', { email: 'stranger@example.com', email_verified: true })
      .firestore();
    const suspendedDb = testEnv
      .authenticatedContext('user_susp', { email: 'suspended@example.com', email_verified: true })
      .firestore();
    const revokedDb = testEnv
      .authenticatedContext('user_rev', { email: 'revoked@example.com', email_verified: true })
      .firestore();

    // --- Original 13 Scenarios ---
    await assertFails(getDoc(doc(unauthDb, 'stores', 'store_a', 'dailySummaries', 's1'))); // 1
    await assertFails(getDoc(doc(userBDb, 'stores', 'store_a', 'dailySummaries', 's1'))); // 2
    await assertFails(
      getDocs(
        query(collection(userBDb, 'stores', 'store_a', 'dailySummaries'), where('ownerUid', '==', 'user_a'))
      )
    ); // 3
    await assertFails(
      setDoc(doc(userADb, 'stores', 'store_a', 'dailySummaries', 's_spoof'), makeSaleDoc('user_b', 'store_a'))
    ); // 4
    await assertFails(updateDoc(doc(userADb, 'stores', 'store_a'), { ownerUid: 'user_b' })); // 5
    await assertFails(
      setDoc(doc(userADb, 'stores', 'store_a', 'dailySummaries', 's_badstore'), makeSaleDoc('user_a', 'store_b'))
    ); // 6
    await assertFails(
      setDoc(
        doc(userADb, 'stores', 'store_a', 'dailySummaries', 's_ghost'),
        makeSaleDoc('user_a', 'store_a', { isAdmin: true })
      )
    ); // 7
    await assertFails(
      setDoc(
        doc(userADb, 'stores', 'store_a', 'dailySummaries', 's_neg'),
        makeSaleDoc('user_a', 'store_a', { totalAmount: -500 })
      )
    ); // 8
    await assertFails(
      setDoc(
        doc(userADb, 'stores', 'store_a', 'dailySummaries', 's_over'),
        makeSaleDoc('user_a', 'store_a', {
          totalAmount: 100,
          breakdown: { cash: 150, card: 0, transfer: 0, credit: 0 },
        })
      )
    ); // 9
    await assertFails(
      setDoc(doc(userADb, 'stores', 'store_a', 'purchases', 'p_over'), {
        storeId: 'store_a',
        ownerUid: 'user_a',
        kind: 'purchase',
        date: '2026-12-26',
        totalAmount: 200,
        paidAmount: 250,
        paymentMethod: 'cash',
        createdBy: 'Owner',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    ); // 10
    await assertFails(
      setDoc(doc(userADb, 'stores', 'store_a', 'expenses', 'e_forged_ts'), {
        storeId: 'store_a',
        ownerUid: 'user_a',
        kind: 'expense',
        date: '2026-12-26',
        amount: 20,
        category: 'Rent',
        paymentMethod: 'cash',
        isCash: true,
        createdBy: 'Owner',
        createdAt: new Date('2020-01-01T00:00:00Z'),
        updatedAt: serverTimestamp(),
      })
    ); // 11
    await assertFails(updateDoc(doc(userADb, 'stores', 'store_a', 'auditLogs', 'a1'), { summary: 'tampered' })); // 12

    // 13. Authorized owner CRUD lifecycle
    await assertSucceeds(
      setDoc(doc(userADb, 'stores', 'store_a', 'dailySummaries', 's_ok'), makeSaleDoc('user_a', 'store_a'))
    );
    await assertSucceeds(updateDoc(doc(userADb, 'stores', 'store_a', 'dailySummaries', 's_ok'), {
      totalAmount: 120,
      updatedAt: serverTimestamp(),
    }));
    await assertSucceeds(deleteDoc(doc(userADb, 'stores', 'store_a', 'dailySummaries', 's_ok')));

    // --- 9 Manual Owner-Controlled Authorization & Legacy Lockdown Invariants ---
    // 14. Legacy payment collections strictly denied for everyone
    await assertFails(getDoc(doc(unauthDb, 'appConfig', 'pricing')));
    await assertFails(getDoc(doc(userADb, 'licenses', 'user_a')));
    await assertFails(getDoc(doc(userADb, 'orders', 'ord_a')));
    await assertFails(getDoc(doc(ownerDb, 'orders', 'ord_a')));

    // 15. Any verified signed-in user can self-register their OWN isolated store, never another user's
    await assertSucceeds(setDoc(doc(strangerDb, 'stores', 'store_stranger'), makeStoreDoc('user_stranger', 'store_stranger')));
    await assertSucceeds(getDoc(doc(strangerDb, 'stores', 'store_stranger')));
    await assertFails(getDoc(doc(strangerDb, 'stores', 'store_a')));
    await assertFails(getDoc(doc(strangerDb, 'stores', 'store_a', 'dailySummaries', 's1')));

    // 16. Verified users with legacy suspended/revoked allowlist docs can still access ONLY their own store
    await assertSucceeds(getDoc(doc(suspendedDb, 'stores', 'store_suspended')));
    await assertSucceeds(getDoc(doc(suspendedDb, 'stores', 'store_suspended', 'dailySummaries', 'ss1')));
    await assertSucceeds(setDoc(doc(revokedDb, 'stores', 'store_rev'), makeStoreDoc('user_rev', 'store_rev')));
    await assertFails(getDoc(doc(revokedDb, 'stores', 'store_suspended')));
    await assertFails(getDoc(doc(suspendedDb, 'stores', 'store_a')));

    // 17. Verified customer can read ONLY their own allowlist doc, never list or read others
    await assertSucceeds(getDoc(doc(userADb, 'authorizedUsers', 'a@example.com')));
    await assertFails(getDoc(doc(userADb, 'authorizedUsers', 'b@example.com')));
    await assertFails(getDocs(collection(userADb, 'authorizedUsers')));

    // 18. Customer CANNOT self-authorize or reactivate themselves
    await assertFails(
      setDoc(doc(strangerDb, 'authorizedUsers', 'stranger@example.com'), {
        email: 'stranger@example.com',
        status: 'active',
        grantedBy: 'user_stranger',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(suspendedDb, 'authorizedUsers', 'suspended@example.com'), {
        status: 'active',
        grantedBy: 'user_susp',
        updatedAt: serverTimestamp(),
      })
    );

    // 19. Verified app owner can list, authorize, suspend, and reactivate emails
    await assertSucceeds(getDocs(collection(ownerDb, 'authorizedUsers')));
    await assertSucceeds(
      setDoc(doc(ownerDb, 'authorizedUsers', 'new@example.com'), {
        email: 'new@example.com',
        customerName: 'New Customer',
        status: 'active',
        grantedBy: 'owner_uid',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'authorizedUsers', 'new@example.com'), {
        status: 'suspended',
        grantedBy: 'owner_uid',
        updatedAt: serverTimestamp(),
      })
    );

    // 20. App owner still CANNOT read private customer shop records
    await assertFails(getDoc(doc(ownerDb, 'stores', 'store_a')));
    await assertFails(getDoc(doc(ownerDb, 'stores', 'store_a', 'dailySummaries', 's1')));

    // 21. Unverified auth context spoofing owner email is DENIED
    const spoofedOwnerDb = testEnv
      .authenticatedContext('spoof_uid', { email: OWNER_EMAIL, email_verified: false })
      .firestore();
    await assertFails(getDocs(collection(spoofedOwnerDb, 'authorizedUsers')));
    await assertFails(setDoc(doc(spoofedOwnerDb, 'stores', 'store_spoof'), makeStoreDoc('spoof_uid', 'store_spoof')));

    // 22. Unverified auth context cannot write store docs
    const unverifiedDb = testEnv
      .authenticatedContext('user_unv', { email: 'u@example.com', email_verified: false })
      .firestore();
    await assertFails(setDoc(doc(unverifiedDb, 'stores', 'store_unv'), makeStoreDoc('user_unv', 'store_unv')));

    // --- 4 Additional Staging Validation Scenarios (23-26) ---
    // 23. Owner can still maintain legacy allowlist records without gaining access to customer stores
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'authorizedUsers', 'suspended@example.com'), {
        status: 'active',
        grantedBy: 'owner_uid',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(getDoc(doc(ownerDb, 'stores', 'store_suspended', 'dailySummaries', 'ss1')));

    // 24. /users/{userId} PII isolation (no cross-user read, no list, own profile allowed for verified user)
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', 'user_a'), {
        uid: 'user_a',
        storeId: 'store_a',
        displayName: 'User A',
        email: 'a@example.com',
        locale: 'en',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await assertSucceeds(getDoc(doc(userADb, 'users', 'user_a')));
    await assertFails(getDoc(doc(userBDb, 'users', 'user_a')));
    await assertFails(getDocs(collection(userADb, 'users')));
    await assertFails(getDoc(doc(revokedDb, 'users', 'user_a')));
    await assertSucceeds(
      setDoc(doc(revokedDb, 'users', 'user_rev'), {
        uid: 'user_rev',
        storeId: 'store_rev',
        displayName: 'User Rev',
        email: 'revoked@example.com',
        locale: 'en',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // 25. Immutable authorizedUsers fields & immutable stocktakes
    await assertFails(
      updateDoc(doc(ownerDb, 'authorizedUsers', 'a@example.com'), {
        email: 'hijack@example.com',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(ownerDb, 'authorizedUsers', 'a@example.com'), {
        createdAt: new Date('2020-01-01T00:00:00Z'),
        updatedAt: serverTimestamp(),
      })
    );
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'stores', 'store_a', 'stocktakes', 'st_imm_1'), {
        storeId: 'store_a',
        ownerUid: 'user_a',
        itemId: 'item_1',
        itemName: 'Sugar',
        date: '2026-12-26',
        previousQty: 10,
        countedQty: 9,
        unit: 'kg',
        createdBy: 'Owner',
        createdAt: serverTimestamp(),
      });
    });
    await assertFails(
      updateDoc(doc(userADb, 'stores', 'store_a', 'stocktakes', 'st_imm_1'), {
        date: '2026-12-27',
      })
    );

    // 26. creditEntries requires an existing parent customer doc in the same store
    await assertFails(
      setDoc(doc(userADb, 'stores', 'store_a', 'creditEntries', 'ce_orphan'), {
        storeId: 'store_a',
        ownerUid: 'user_a',
        customerId: 'missing_customer',
        kind: 'credit_given',
        date: '2026-12-26',
        amount: 25,
        createdBy: 'Owner',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'stores', 'store_a', 'customers', 'cust_1'), {
        storeId: 'store_a',
        ownerUid: 'user_a',
        name: 'Valid Customer',
        status: 'active',
        createdBy: 'Owner',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await assertSucceeds(
      setDoc(doc(userADb, 'stores', 'store_a', 'creditEntries', 'ce_valid'), {
        storeId: 'store_a',
        ownerUid: 'user_a',
        customerId: 'cust_1',
        kind: 'credit_given',
        date: '2026-12-26',
        amount: 25,
        createdBy: 'Owner',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    assert.ok(true);
    console.log('ALL 26 FIRESTORE SECURITY RULES EMULATOR TESTS PASSED (26/26)');
  } finally {
    await testEnv.cleanup();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
