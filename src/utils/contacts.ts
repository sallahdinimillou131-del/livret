import type {
  CreditEntry,
  CurrencyCode,
  Locale,
  PurchaseRecord,
  Supplier,
  SupplierPayment,
} from '../types/store';
import {
  CURRENCY_DECIMALS,
  computePurchaseSettlement,
  fromMinorUnits,
  toMinorUnits,
} from './calculations';

export interface CustomerBalanceSummary {
  totalCreditGiven: number;
  totalRepaid: number;
  netBalance: number; // positive = customer owes shop; negative = overpaid/credit in customer's favor
  amountDue: number; // max(0, netBalance)
  overpayment: number; // max(0, -netBalance)
  entryCount: number;
  lastActivityDate: string | null;
}

export function computeCustomerBalance(
  customerId: string,
  creditEntries: readonly CreditEntry[] = [],
  currency: CurrencyCode = 'EUR'
): CustomerBalanceSummary {
  const dec = CURRENCY_DECIMALS[currency] ?? 2;
  let givenMinor = 0;
  let repaidMinor = 0;
  let entryCount = 0;
  let lastActivityDate: string | null = null;

  for (const entry of creditEntries) {
    if (entry.customerId !== customerId) continue;
    const minor = toMinorUnits(entry.amount, dec);
    if (entry.kind === 'credit_given') {
      givenMinor += minor;
    } else if (entry.kind === 'repayment') {
      repaidMinor += minor;
    }
    entryCount += 1;
    if (!lastActivityDate || entry.date > lastActivityDate) {
      lastActivityDate = entry.date;
    }
  }

  const netMinor = givenMinor - repaidMinor;
  return {
    totalCreditGiven: fromMinorUnits(givenMinor, dec),
    totalRepaid: fromMinorUnits(repaidMinor, dec),
    netBalance: fromMinorUnits(netMinor, dec),
    amountDue: fromMinorUnits(Math.max(0, netMinor), dec),
    overpayment: fromMinorUnits(Math.max(0, -netMinor), dec),
    entryCount,
    lastActivityDate,
  };
}

export function computeTotalCustomerReceivables(
  creditEntries: readonly CreditEntry[] = [],
  currency: CurrencyCode = 'EUR'
): number {
  const dec = CURRENCY_DECIMALS[currency] ?? 2;
  const byCustomer = new Map<string, number>();
  for (const entry of creditEntries) {
    const prev = byCustomer.get(entry.customerId) ?? 0;
    const minor = toMinorUnits(entry.amount, dec);
    byCustomer.set(
      entry.customerId,
      entry.kind === 'credit_given' ? prev + minor : prev - minor
    );
  }
  let totalDueMinor = 0;
  for (const net of byCustomer.values()) {
    if (net > 0) totalDueMinor += net;
  }
  return fromMinorUnits(totalDueMinor, dec);
}

export function computeCashCreditRepaymentsMinor(
  creditEntries: readonly CreditEntry[] = [],
  upToDate: string | undefined,
  decimals: number
): number {
  let total = 0;
  for (const entry of creditEntries) {
    if (entry.kind !== 'repayment') continue;
    if (entry.paymentMethod !== 'cash') continue;
    if (upToDate && entry.date > upToDate) continue;
    total += toMinorUnits(entry.amount, decimals);
  }
  return total;
}

/**
 * Sanitizes a phone number strictly to digits only and builds a user-initiated `https://wa.me/` link.
 * Rejects numbers with fewer than 6 digits or more than 15 digits (ITU-T E.164 max).
 * Never auto-sends or calls any external messaging API.
 */
export function buildWhatsAppReminderUrl(phone: string | undefined, message: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^0-9]/g, '');
  if (digits.length < 6 || digits.length > 15) return null;
  const safeText = message.trim().slice(0, 600);
  if (!safeText) return `https://wa.me/${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(safeText)}`;
}

export function formatCustomerReminderMessage(params: {
  customerName: string;
  amountFormatted: string;
  storeName: string;
  locale: Locale;
}): string {
  const { customerName, amountFormatted, storeName, locale } = params;
  if (locale === 'fr') {
    return `Bonjour ${customerName}, un petit rappel concernant votre solde en cours de ${amountFormatted} chez ${storeName}. Merci !`;
  }
  if (locale === 'it') {
    return `Ciao ${customerName}, un gentile promemoria per il saldo residuo di ${amountFormatted} presso ${storeName}. Grazie!`;
  }
  if (locale === 'ar') {
    return `مرحباً ${customerName}، نودّ تذكيركم بلطف بالرصيد المتبقي البالغ ${amountFormatted} لدى ${storeName}. شكراً لتعاملكم معنا!`;
  }
  return `Hello ${customerName}, this is a friendly reminder about your open balance of ${amountFormatted} at ${storeName}. Thank you!`;
}

export function normalizeContactName(name: string | undefined): string {
  return (name ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export interface SupplierPayableRow {
  key: string; // supplierId or `legacy:<normalized>`
  supplierId?: string;
  name: string;
  phone?: string;
  note?: string;
  status: 'active' | 'archived' | 'legacy';
  purchaseCount: number;
  totalPurchased: number;
  totalPaid: number;
  remainingDue: number;
  lastPurchaseDate: string | null;
  payments: SupplierPayment[];
}

/**
 * Consolidates supplier directory entries AND legacy free-text purchase supplier names
 * non-destructively so zero historical payable records are ever hidden or orphaned.
 */
export function computeSupplierPayables(params: {
  suppliers?: readonly Supplier[];
  purchases: readonly PurchaseRecord[];
  supplierPayments?: readonly SupplierPayment[];
  currency?: CurrencyCode;
}): SupplierPayableRow[] {
  const currency = params.currency ?? 'EUR';
  const dec = CURRENCY_DECIMALS[currency] ?? 2;
  const suppliers = params.suppliers ?? [];
  const supplierPayments = params.supplierPayments ?? [];

  const rows = new Map<
    string,
    {
      supplierId?: string;
      name: string;
      phone?: string;
      note?: string;
      status: 'active' | 'archived' | 'legacy';
      purchaseCount: number;
      totalPurchasedMinor: number;
      totalPaidMinor: number;
      remainingDueMinor: number;
      lastPurchaseDate: string | null;
      payments: SupplierPayment[];
    }
  >();

  const nameToKey = new Map<string, string>();
  for (const s of suppliers) {
    const row = {
      supplierId: s.id,
      name: s.name,
      phone: s.phone,
      note: s.note,
      status: s.status,
      purchaseCount: 0,
      totalPurchasedMinor: 0,
      totalPaidMinor: 0,
      remainingDueMinor: 0,
      lastPurchaseDate: null,
      payments: [] as SupplierPayment[],
    };
    rows.set(s.id, row);
    const norm = normalizeContactName(s.name);
    if (norm && !nameToKey.has(norm)) {
      nameToKey.set(norm, s.id);
    }
  }

  for (const p of params.purchases) {
    const norm = normalizeContactName(p.supplier);
    const matchedKey = norm ? nameToKey.get(norm) : undefined;
    const key = matchedKey ?? (norm ? `legacy:${norm}` : 'legacy:__unspecified__');
    let row = rows.get(key);
    if (!row) {
      row = {
        supplierId: undefined,
        name: p.supplier?.trim() || 'Unspecified',
        status: 'legacy',
        purchaseCount: 0,
        totalPurchasedMinor: 0,
        totalPaidMinor: 0,
        remainingDueMinor: 0,
        lastPurchaseDate: null,
        payments: [],
      };
      rows.set(key, row);
    }
    const settlement = computePurchaseSettlement(p, [...supplierPayments], currency);
    row.purchaseCount += 1;
    row.totalPurchasedMinor += toMinorUnits(p.totalAmount, dec);
    row.totalPaidMinor += toMinorUnits(settlement.totalPaid, dec);
    row.remainingDueMinor += toMinorUnits(settlement.remainingDue, dec);
    row.payments.push(...settlement.payments);
    if (!row.lastPurchaseDate || p.date > row.lastPurchaseDate) {
      row.lastPurchaseDate = p.date;
    }
  }

  return Array.from(rows.entries())
    .map(([key, r]) => ({
      key,
      supplierId: r.supplierId,
      name: r.name,
      phone: r.phone,
      note: r.note,
      status: r.status,
      purchaseCount: r.purchaseCount,
      totalPurchased: fromMinorUnits(r.totalPurchasedMinor, dec),
      totalPaid: fromMinorUnits(r.totalPaidMinor, dec),
      remainingDue: fromMinorUnits(r.remainingDueMinor, dec),
      lastPurchaseDate: r.lastPurchaseDate,
      payments: r.payments.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    }))
    .sort((a, b) => {
      if (b.remainingDue !== a.remainingDue) return b.remainingDue - a.remainingDue;
      return a.name.localeCompare(b.name);
    });
}
