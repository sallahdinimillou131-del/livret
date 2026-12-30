import assert from 'node:assert/strict';
import {
  buildWhatsAppReminderUrl,
  computeCustomerBalance,
  computeSupplierPayables,
  computeTotalCustomerReceivables,
  formatCustomerReminderMessage,
} from './contacts';
import { computeExpectedCash } from './calculations';
import type { CreditEntry, PurchaseRecord, Supplier, SupplierPayment } from '../types/store';

const ts = '2026-12-27T10:00:00Z';

// 1. Customer credit balance arithmetic (minor-unit precision)
const creditEntries: CreditEntry[] = [
  {
    id: 'ce1',
    storeId: 's1',
    ownerUid: 'u1',
    customerId: 'c1',
    kind: 'credit_given',
    date: '2026-12-01',
    amount: 40.1,
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Owner',
  },
  {
    id: 'ce2',
    storeId: 's1',
    ownerUid: 'u1',
    customerId: 'c1',
    kind: 'credit_given',
    date: '2026-12-05',
    amount: 19.2,
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Owner',
  },
  {
    id: 'ce3',
    storeId: 's1',
    ownerUid: 'u1',
    customerId: 'c1',
    kind: 'repayment',
    date: '2026-12-10',
    amount: 25.0,
    paymentMethod: 'cash',
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Owner',
  },
  {
    id: 'ce4',
    storeId: 's1',
    ownerUid: 'u1',
    customerId: 'c2',
    kind: 'credit_given',
    date: '2026-12-02',
    amount: 10,
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Owner',
  },
  {
    id: 'ce5',
    storeId: 's1',
    ownerUid: 'u1',
    customerId: 'c2',
    kind: 'repayment',
    date: '2026-12-08',
    amount: 15,
    paymentMethod: 'transfer',
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Owner',
  },
];

const bal1 = computeCustomerBalance('c1', creditEntries, 'EUR');
assert.equal(bal1.totalCreditGiven, 59.3);
assert.equal(bal1.totalRepaid, 25);
assert.equal(bal1.amountDue, 34.3);
assert.equal(bal1.overpayment, 0);
assert.equal(bal1.lastActivityDate, '2026-12-10');

// 2. Overpayment tracked honestly without turning receivables negative
const bal2 = computeCustomerBalance('c2', creditEntries, 'EUR');
assert.equal(bal2.netBalance, -5);
assert.equal(bal2.amountDue, 0);
assert.equal(bal2.overpayment, 5);
assert.equal(computeTotalCustomerReceivables(creditEntries, 'EUR'), 34.3);

// 3. Cash credit repayments hit cash drawer on their TRUE repayment date (transfer ignored)
const beforeRepay = computeExpectedCash([], [], [], [], [], '2026-12-09', 'EUR', [], creditEntries);
assert.equal(beforeRepay.expected, 0, 'Cash repayment on Dec 10 must not count on Dec 9');
const onRepay = computeExpectedCash([], [], [], [], [], '2026-12-10', 'EUR', [], creditEntries);
assert.equal(onRepay.expected, 25, 'Cash repayment on Dec 10 must add 25 to expected cash');

// 4. WhatsApp reminder URL strictly sanitizes digits and rejects invalid/malicious inputs
assert.equal(buildWhatsAppReminderUrl('javascript:alert(1)', 'hi'), null);
assert.equal(buildWhatsAppReminderUrl('1234', 'hi'), null);
const msg = formatCustomerReminderMessage({
  customerName: 'Nadia',
  amountFormatted: '€34.30',
  storeName: 'Corner Shop',
  locale: 'fr',
});
const waUrl = buildWhatsAppReminderUrl('+33 6 12-34-56-78', msg);
assert.ok(waUrl && waUrl.startsWith('https://wa.me/33612345678?text='));
assert.ok(waUrl.includes('Nadia'));

// 5. Supplier directory consolidates linked AND legacy free-text purchases non-destructively
const suppliers: Supplier[] = [
  {
    id: 'sup_1',
    storeId: 's1',
    ownerUid: 'u1',
    name: 'Fresh Mill',
    phone: '+33123456789',
    status: 'active',
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Owner',
  },
];
const purchases: PurchaseRecord[] = [
  {
    id: 'p1',
    storeId: 's1',
    ownerUid: 'u1',
    kind: 'purchase',
    date: '2026-12-01',
    supplier: '  fresh   mill  ', // matches directory supplier case/space-insensitively
    totalAmount: 100,
    paidAmount: 20,
    paymentMethod: 'cash',
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Owner',
  },
  {
    id: 'p2',
    storeId: 's1',
    ownerUid: 'u1',
    kind: 'purchase',
    date: '2026-12-03',
    supplier: 'Legacy Bakery', // preserved as legacy row without losing payable balance!
    totalAmount: 60,
    paidAmount: 10,
    paymentMethod: 'transfer',
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Owner',
  },
];
const supplierPayments: SupplierPayment[] = [
  {
    id: 'sp1',
    storeId: 's1',
    ownerUid: 'u1',
    kind: 'supplier_payment',
    purchaseId: 'p1',
    date: '2026-12-04',
    amount: 30,
    paymentMethod: 'cash',
    createdAt: ts,
    updatedAt: ts,
    createdBy: 'Owner',
  },
];
const payables = computeSupplierPayables({ suppliers, purchases, supplierPayments, currency: 'EUR' });
assert.equal(payables.length, 2);
const freshRow = payables.find((r) => r.supplierId === 'sup_1');
const legacyRow = payables.find((r) => r.status === 'legacy' && r.name === 'Legacy Bakery');
assert.ok(freshRow && freshRow.remainingDue === 50 && freshRow.totalPaid === 50);
assert.ok(legacyRow && legacyRow.remainingDue === 50 && legacyRow.purchaseCount === 1);

console.log('ALL CUSTOMER CREDIT BOOK & SUPPLIER PAYABLE TESTS PASSED (5/5)');
