import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isOwnerAccount, isValidEmailFormat, normalizeEmailKey, OWNER_EMAIL } from './access';

assert.equal(normalizeEmailKey('  Alice@Example.COM  '), 'alice@example.com');
assert.equal(normalizeEmailKey(null), '');
assert.equal(normalizeEmailKey(undefined), '');

assert.equal(isValidEmailFormat('customer@shop.com'), true);
assert.equal(isValidEmailFormat('customer.name+1@sub.shop.co'), true);
assert.equal(isValidEmailFormat('not-an-email'), false);
assert.equal(isValidEmailFormat('bad/path@example.com'), false);
assert.equal(isValidEmailFormat('bad space@example.com'), false);
assert.equal(isValidEmailFormat(''), false);

assert.equal(isOwnerAccount(OWNER_EMAIL, true), true);
assert.equal(isOwnerAccount(`  ${OWNER_EMAIL.toUpperCase()}  `, true), true);
assert.equal(isOwnerAccount(OWNER_EMAIL, false), false, 'Unverified owner email must be denied');
assert.equal(isOwnerAccount('other@example.com', true), false);

// Rules-contract invariants (keep frontend constants & panels aligned with firestore.rules)
const rulesSrc = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
assert.ok(
  rulesSrc.includes(`callerEmail() == '${OWNER_EMAIL}'`),
  'firestore.rules OWNER email must match src/config/access.ts OWNER_EMAIL'
);
for (const legacyPath of ['appConfig', 'licenses', 'orders']) {
  const rx = new RegExp(`match /${legacyPath}/\\{[^}]+\\}\\s*\\{\\s*allow read, write: if false;\\s*\\}`);
  assert.ok(rx.test(rulesSrc), `Legacy collection /${legacyPath} must strictly deny read and write`);
}
assert.ok(
  rulesSrc.includes("affectedKeys().hasOnly(['customerName', 'note', 'status', 'grantedBy', 'updatedAt'])"),
  'authorizedUsers update rule must restrict affectedKeys'
);

const firestoreSvcSrc = fs.readFileSync(path.resolve('src/services/firestoreService.ts'), 'utf8');
assert.ok(
  firestoreSvcSrc.includes('export async function saveAuthorizedUser') &&
    firestoreSvcSrc.includes('runTransaction(db, async (tx)'),
  'saveAuthorizedUser must use a Firestore transaction to preserve createdAt and metadata safely'
);

const panelSrc = fs.readFileSync(path.resolve('src/components/CustomerAccessPanel.tsx'), 'utf8');
assert.ok(
  panelSrc.includes('rec.createdAt') && panelSrc.includes('rec.updatedAt'),
  'CustomerAccessPanel must display both createdAt and updatedAt timestamps'
);

console.log('ALL ACCESS CONTROL HELPER & CONTRACT TESTS PASSED (7/7)');
