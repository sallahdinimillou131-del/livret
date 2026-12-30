import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  CornerUpLeft,
  Package,
  Receipt,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import type {
  CashMovement,
  CashMovementType,
  CurrencyCode,
  ExpenseRecord,
  Locale,
  PaymentMethod,
  PurchaseRecord,
  QuickEntryDraft,
  QuickEntryType,
  ReturnRecord,
  SaleSummary,
} from '../types/store';
import { formatMoney, getDictionary } from '../i18n/translations';
import {
  CURRENCY_DECIMALS,
  diffMoney,
  findPotentialDuplicateEntry,
  getLocalDateISO,
  roundForCurrency,
  sumMoney,
} from '../utils/calculations';
import type { StoreState } from '../types/store';
import { NumericKeypad } from './ui/Primitives';

export type EditableRecord = SaleSummary | ReturnRecord | PurchaseRecord | ExpenseRecord | CashMovement;

interface QuickEntrySheetProps {
  open: boolean;
  isSaving?: boolean;
  initialType?: QuickEntryType | null;
  editRecord?: EditableRecord | null;
  currency: CurrencyCode;
  locale: Locale;
  timezone?: string;
  expenseCategories: string[];
  expectedCash: number;
  existingState?: Pick<StoreState, 'sales' | 'returns' | 'purchases' | 'expenses' | 'cashMovements'>;
  draft: QuickEntryDraft | null;
  onSaveDraft: (draft: QuickEntryDraft | null) => void;
  onClose: () => void;
  onSubmitSale: (payload: {
    id?: string;
    date: string;
    totalAmount: number;
    hasBreakdown: boolean;
    breakdown: { cash: number; card: number; transfer: number; credit: number };
    note?: string;
    editReason?: string;
  }) => void;
  onSubmitReturn: (payload: {
    id?: string;
    date: string;
    amount: number;
    refundMethod: PaymentMethod;
    reason?: string;
    editReason?: string;
  }) => void;
  onSubmitPurchase: (payload: {
    id?: string;
    date: string;
    totalAmount: number;
    paidAmount: number;
    paymentMethod: PaymentMethod;
    supplier?: string;
    note?: string;
    editReason?: string;
  }) => void;
  onSubmitExpense: (payload: {
    id?: string;
    date: string;
    amount: number;
    category: string;
    paymentMethod: PaymentMethod;
    isCash: boolean;
    description?: string;
    editReason?: string;
  }) => void;
  onSubmitCash: (payload: {
    id?: string;
    date: string;
    movementType: CashMovementType;
    amount: number;
    note?: string;
    editReason?: string;
  }) => void;
}

const parseNum = (val: string): number => {
  const normalized = val.replace(/\s/g, '').replace(',', '.');
  const n = Number(normalized);
  return Number.isFinite(n) ? n : NaN;
};

export const QuickEntrySheet: React.FC<QuickEntrySheetProps> = ({
  open,
  isSaving = false,
  initialType,
  editRecord,
  currency,
  locale,
  timezone,
  expenseCategories,
  expectedCash,
  existingState,
  draft,
  onSaveDraft,
  onClose,
  onSubmitSale,
  onSubmitReturn,
  onSubmitPurchase,
  onSubmitExpense,
  onSubmitCash,
}) => {
  const t = getDictionary(locale);
  const isEditing = Boolean(editRecord);
  const todayISO = getLocalDateISO(timezone);
  const fallbackCategory =
    expenseCategories[0] ?? (locale === 'fr' ? 'Autre' : locale === 'it' ? 'Altro' : locale === 'ar' ? 'أخرى' : 'Other');

  const [stepType, setStepType] = useState<QuickEntryType | null>(null);
  const [date, setDate] = useState(todayISO);
  const [amount, setAmount] = useState('');
  const [hasBreakdown, setHasBreakdown] = useState(false);
  const [cashPart, setCashPart] = useState('');
  const [cardPart, setCardPart] = useState('');
  const [transferPart, setTransferPart] = useState('');
  const [creditPart, setCreditPart] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [supplier, setSupplier] = useState('');
  const [category, setCategory] = useState(fallbackCategory);
  const [movementType, setMovementType] = useState<CashMovementType>('deposit');
  const [note, setNote] = useState('');
  const [editReason, setEditReason] = useState('');
  const [showKeypad, setShowKeypad] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<{ date: string; amount: number } | null>(null);
  const [confirmedDuplicate, setConfirmedDuplicate] = useState(false);
  const [restoredNotice, setRestoredNotice] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setDuplicateWarning(null);
    setConfirmedDuplicate(false);
    setEditReason('');
    setRestoredNotice(false);
    setShowKeypad(false);

    if (editRecord) {
      setStepType(editRecord.kind);
      setDate(editRecord.date);
      if (editRecord.kind === 'sale') {
        setAmount(String(editRecord.totalAmount));
        setHasBreakdown(editRecord.hasBreakdown);
        setCashPart(editRecord.breakdown.cash ? String(editRecord.breakdown.cash) : '');
        setCardPart(editRecord.breakdown.card ? String(editRecord.breakdown.card) : '');
        setTransferPart(editRecord.breakdown.transfer ? String(editRecord.breakdown.transfer) : '');
        setCreditPart(editRecord.breakdown.credit ? String(editRecord.breakdown.credit) : '');
        setNote(editRecord.note ?? '');
      } else if (editRecord.kind === 'return') {
        setAmount(String(editRecord.amount));
        setPaymentMethod(editRecord.refundMethod);
        setNote(editRecord.reason ?? '');
      } else if (editRecord.kind === 'purchase') {
        setAmount(String(editRecord.totalAmount));
        setPaidAmount(String(editRecord.paidAmount));
        setPaymentMethod(editRecord.paymentMethod);
        setSupplier(editRecord.supplier ?? '');
        setNote(editRecord.note ?? '');
      } else if (editRecord.kind === 'expense') {
        setAmount(String(editRecord.amount));
        setCategory(editRecord.category);
        setPaymentMethod(editRecord.paymentMethod);
        setNote(editRecord.description ?? '');
      } else if (editRecord.kind === 'cash') {
        setMovementType(editRecord.movementType);
        setAmount(String(editRecord.amount));
        setNote(editRecord.note ?? '');
      }
      return;
    }

    if (draft && (!initialType || draft.type === initialType) && (draft.amount || draft.note)) {
      setStepType(draft.type);
      setDate(draft.date || todayISO);
      setAmount(draft.amount || '');
      setHasBreakdown(Boolean(draft.hasBreakdown));
      setCashPart(draft.breakdown?.cash ?? '');
      setCardPart(draft.breakdown?.card ?? '');
      setTransferPart(draft.breakdown?.transfer ?? '');
      setCreditPart(draft.breakdown?.credit ?? '');
      setPaymentMethod(draft.paymentMethod ?? 'cash');
      setPaidAmount(draft.paidAmount ?? '');
      setSupplier(draft.supplier ?? '');
      setCategory(draft.category ?? fallbackCategory);
      setMovementType(draft.movementType ?? 'deposit');
      setNote(draft.note ?? '');
      setRestoredNotice(true);
      return;
    }

    setStepType(initialType ?? null);
    setDate(todayISO);
    setAmount('');
    setHasBreakdown(false);
    setCashPart('');
    setCardPart('');
    setTransferPart('');
    setCreditPart('');
    setPaymentMethod('cash');
    setPaidAmount('');
    setSupplier('');
    setCategory(fallbackCategory);
    setMovementType('deposit');
    setNote('');
  }, [open, initialType, editRecord, expenseCategories]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open || isEditing || !stepType) return;
    if (!amount && !note && !supplier && !paidAmount) return;
    onSaveDraft({
      type: stepType,
      savedAt: new Date().toISOString(),
      date,
      amount,
      hasBreakdown,
      breakdown: { cash: cashPart, card: cardPart, transfer: transferPart, credit: creditPart },
      paymentMethod,
      paidAmount,
      supplier,
      category,
      movementType,
      note,
    });
  }, [
    open,
    isEditing,
    stepType,
    date,
    amount,
    hasBreakdown,
    cashPart,
    cardPart,
    transferPart,
    creditPart,
    paymentMethod,
    paidAmount,
    supplier,
    category,
    movementType,
    note,
  ]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const parsedTotal = parseNum(amount);
  const decimals = CURRENCY_DECIMALS[currency] ?? 2;

  const splitSum = useMemo(() => {
    const parts = [cashPart, cardPart, transferPart, creditPart].map((v) => (v ? parseNum(v) : 0));
    if (parts.some((p) => Number.isNaN(p))) return NaN;
    return sumMoney(parts, decimals);
  }, [cashPart, cardPart, transferPart, creditPart, decimals]);

  const purchaseDue = useMemo(() => {
    if (Number.isNaN(parsedTotal)) return 0;
    const p = paidAmount ? parseNum(paidAmount) : 0;
    if (Number.isNaN(p)) return 0;
    return Math.max(0, diffMoney(parsedTotal, p, decimals));
  }, [parsedTotal, paidAmount, decimals]);

  const cashVariance = useMemo(() => {
    if (Number.isNaN(parsedTotal)) return null;
    return diffMoney(parsedTotal, expectedCash, decimals);
  }, [parsedTotal, expectedCash, decimals]);

  if (!open) return null;

  const clearDraft = () => {
    onSaveDraft(null);
    setAmount('');
    setHasBreakdown(false);
    setCashPart('');
    setCardPart('');
    setTransferPart('');
    setCreditPart('');
    setPaidAmount('');
    setSupplier('');
    setNote('');
    setRestoredNotice(false);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!stepType) return;

    const allowZero = stepType === 'cash' && movementType === 'cash_count';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError(t.sheet.errors.invalidAmount);
      return;
    }
    if (
      Number.isNaN(parsedTotal) ||
      (allowZero ? parsedTotal < 0 : parsedTotal <= 0) ||
      parsedTotal > 100000000
    ) {
      setError(t.sheet.errors.invalidAmount);
      return;
    }

    // Non-blocking duplicate ledger entry confirmation for newly created records
    if (!isEditing && !confirmedDuplicate && existingState) {
      const dup = findPotentialDuplicateEntry(
        existingState,
        {
          type: stepType,
          date,
          amount: roundForCurrency(parsedTotal, currency),
          note: note.trim() || undefined,
          supplier: supplier.trim() || undefined,
          category: stepType === 'expense' ? category : undefined,
          movementType: stepType === 'cash' ? movementType : undefined,
        },
        currency
      );
      if (dup) {
        setDuplicateWarning({ date: dup.date, amount: dup.amount });
        return;
      }
    }
    setDuplicateWarning(null);

    if (stepType === 'sale') {
      const cash = cashPart ? parseNum(cashPart) : 0;
      const card = cardPart ? parseNum(cardPart) : 0;
      const transfer = transferPart ? parseNum(transferPart) : 0;
      const credit = creditPart ? parseNum(creditPart) : 0;

      if (hasBreakdown) {
        if ([cash, card, transfer, credit].some((n) => Number.isNaN(n) || n < 0)) {
          setError(t.sheet.errors.positiveBreakdown);
          return;
        }
        const scale = 10 ** decimals;
        if (
          Math.round(sumMoney([cash, card, transfer, credit], decimals) * scale) >
          Math.round(roundForCurrency(parsedTotal, currency) * scale)
        ) {
          setError(t.sheet.errors.breakdownExceeds);
          return;
        }
      }

      onSubmitSale({
        id: editRecord?.id,
        date,
        totalAmount: roundForCurrency(parsedTotal, currency),
        hasBreakdown,
        breakdown: hasBreakdown
          ? {
              cash: roundForCurrency(cash, currency),
              card: roundForCurrency(card, currency),
              transfer: roundForCurrency(transfer, currency),
              credit: roundForCurrency(credit, currency),
            }
          : { cash: 0, card: 0, transfer: 0, credit: 0 },
        note: note.trim() || undefined,
        editReason: isEditing ? editReason.trim() || undefined : undefined,
      });
      return;
    }

    if (stepType === 'return') {
      onSubmitReturn({
        id: editRecord?.id,
        date,
        amount: roundForCurrency(parsedTotal, currency),
        refundMethod: paymentMethod,
        reason: note.trim() || undefined,
        editReason: isEditing ? editReason.trim() || undefined : undefined,
      });
      return;
    }

    if (stepType === 'purchase') {
      const paid = paidAmount.trim() === '' ? 0 : parseNum(paidAmount);
      const totalRounded = roundForCurrency(parsedTotal, currency);
      const paidRounded = Number.isNaN(paid) ? NaN : roundForCurrency(paid, currency);
      if (Number.isNaN(paidRounded) || paidRounded < 0 || paidRounded > totalRounded) {
        setError(t.sheet.errors.invalidPaid);
        return;
      }
      onSubmitPurchase({
        id: editRecord?.id,
        date,
        totalAmount: roundForCurrency(parsedTotal, currency),
        paidAmount: roundForCurrency(paid, currency),
        paymentMethod,
        supplier: supplier.trim() || undefined,
        note: note.trim() || undefined,
        editReason: isEditing ? editReason.trim() || undefined : undefined,
      });
      return;
    }

    if (stepType === 'expense') {
      onSubmitExpense({
        id: editRecord?.id,
        date,
        amount: roundForCurrency(parsedTotal, currency),
        category,
        paymentMethod,
        isCash: paymentMethod === 'cash',
        description: note.trim() || undefined,
        editReason: isEditing ? editReason.trim() || undefined : undefined,
      });
      return;
    }

    if (stepType === 'cash') {
      onSubmitCash({
        id: editRecord?.id,
        date,
        movementType,
        amount: roundForCurrency(parsedTotal, currency),
        note: note.trim() || undefined,
        editReason: isEditing ? editReason.trim() || undefined : undefined,
      });
    }
  };

  const shortcuts: Array<{ type: QuickEntryType; icon: React.FC<{ className?: string }> }> = [
    { type: 'sale', icon: TrendingUp },
    { type: 'expense', icon: Receipt },
    { type: 'purchase', icon: Package },
    { type: 'return', icon: CornerUpLeft },
    { type: 'cash', icon: Wallet },
  ];

  const activeTitle = stepType
    ? isEditing
      ? t.sheet.titles[stepType].edit
      : t.sheet.titles[stepType].add
    : t.sheet.newEntry;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F1816]/55 backdrop-blur-[3px] sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-entry-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92dvh] bg-white rounded-t-3xl sm:rounded-2xl border border-[#E1E5E0] shadow-[0_24px_60px_-16px_rgba(15,24,22,0.28)] flex flex-col animate-sheet-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 bg-[#DCE1DC] rounded-full" />
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#ECEFED]">
          <div className="flex items-center gap-2 min-w-0">
            {stepType && !isEditing && (
              <button
                type="button"
                onClick={() => {
                  setStepType(null);
                  setError(null);
                }}
                className="min-h-[44px] min-w-[44px] -ms-2 flex items-center justify-center rounded-[10px] text-[#3F4D49] hover:bg-[#ECEFED] hover:text-[#111A18] transition-colors cursor-pointer"
                aria-label={t.actions.back}
              >
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
              </button>
            )}
            <h2 id="quick-entry-title" className="font-display text-xl font-medium tracking-[-0.02em] text-[#111A18] truncate">{activeTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -me-1.5 flex items-center justify-center rounded-[10px] text-[#606F6A] hover:bg-[#ECEFED] hover:text-[#111A18] transition-colors cursor-pointer"
            aria-label={t.actions.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!stepType ? (
          <div className="p-4 sm:p-5 overflow-y-auto space-y-2">
            <p className="text-xs text-[#606F6A] px-1 mb-3">{t.sheet.choosePrompt}</p>
            {shortcuts.map(({ type, icon: Icon }) => (
              <button
                key={type}
                type="button"
                onClick={() => setStepType(type)}
                className="w-full min-h-[64px] px-4 py-3 flex items-center gap-3.5 text-start bg-white hover:bg-[#F8F9F8] border border-[#E1E5E0] hover:border-[#16423C]/35 rounded-xl transition-all active:scale-[0.99] cursor-pointer"
              >
                <span className="w-10 h-10 rounded-[10px] bg-[#EBF2F0] text-[#16423C] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[15px] font-medium text-[#111A18]">
                    {t.sheet.shortcuts[type].label}
                  </span>
                  <span className="block text-xs text-[#606F6A] mt-0.5">
                    {t.sheet.shortcuts[type].desc}
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {restoredNotice && !isEditing && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[10px] bg-[#EBF2F0] text-xs text-[#16423C]">
                  <span>{t.sheet.draftRestored}</span>
                  <button
                    type="button"
                    onClick={clearDraft}
                    className="font-semibold underline whitespace-nowrap hover:text-[#0E2F2B] cursor-pointer"
                  >
                    {t.actions.clearDraft}
                  </button>
                </div>
              )}

              {stepType === 'purchase' && (
                <p className="text-xs text-[#3F4D49] bg-[#F4F5F3] px-3.5 py-2.5 rounded-[10px] border border-[#E1E5E0]">
                  {t.sheet.purchaseNotice}
                </p>
              )}
              {stepType === 'return' && (
                <p className="text-xs text-[#3F4D49] bg-[#F4F5F3] px-3.5 py-2.5 rounded-[10px] border border-[#E1E5E0]">
                  {t.sheet.returnNotice}
                </p>
              )}

              {stepType === 'cash' && (
                <div role="group" aria-labelledby="cash-movement-type-label">
                  <span id="cash-movement-type-label" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
                    {t.sheet.movementType}
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {(['deposit', 'withdrawal', 'owner_draw', 'cash_count', 'opening'] as CashMovementType[]).map(
                      (mt) => (
                        <button
                          key={mt}
                          type="button"
                          onClick={() => setMovementType(mt)}
                          className={`min-h-[44px] sm:min-h-[40px] px-2.5 py-1.5 text-xs font-medium rounded-[10px] border transition-colors whitespace-nowrap cursor-pointer ${
                            movementType === mt
                              ? 'bg-[#16423C] border-[#16423C] text-white'
                              : 'bg-white border-[#DCE1DC] text-[#3F4D49] hover:bg-[#F8F9F8]'
                          }`}
                        >
                          {t.cashType[mt]}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-7">
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="entry-amount" className="text-xs font-medium text-[#3F4D49]">
                      {stepType === 'cash' && movementType === 'cash_count'
                        ? `${t.sheet.amountCounted} (${currency})`
                        : `${t.sheet.amountTotal} (${currency})`}
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowKeypad((v) => !v)}
                      className="inline-flex items-center gap-1 min-h-[32px] px-1 text-xs font-medium text-[#16423C] hover:underline cursor-pointer"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      {showKeypad ? t.sheet.keypadHide : t.sheet.keypadShow}
                    </button>
                  </div>
                  <input
                    id="entry-amount"
                    type="text"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={decimals === 0 ? '0' : '0.00'}
                    className="w-full min-h-[48px] px-3.5 text-xl font-mono font-semibold tabular-nums bg-white border border-[#DCE1DC] rounded-[10px] text-[#111A18] placeholder:text-[#606F6A]/55 livret-control"
                    autoFocus={!showKeypad}
                  />
                </div>
                <div className="sm:col-span-5">
                  <label htmlFor="entry-date" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
                    {t.sheet.dateLabel}
                  </label>
                  <input
                    id="entry-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[48px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] text-[#111A18] livret-control"
                  />
                </div>
              </div>

              {showKeypad && <NumericKeypad value={amount} onChange={setAmount} decimals={decimals} />}

              {stepType === 'cash' && movementType === 'cash_count' && (
                <div className="bg-[#F4F5F3] border border-[#E1E5E0] rounded-xl p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-[#3F4D49]">
                    <span>{t.sheet.theoreticalLabel}</span>
                    <span className="font-mono font-medium tabular-nums">
                      {formatMoney(expectedCash, currency, locale)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-[#E1E5E0]">
                    <span className="font-medium text-[#111A18]">{t.sheet.varianceLabel}</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        cashVariance === null
                          ? 'text-[#606F6A]'
                          : cashVariance === 0
                          ? 'text-[#146C43]'
                          : 'text-[#9A6012]'
                      }`}
                    >
                      {cashVariance === null
                        ? '—'
                        : `${cashVariance > 0 ? '+' : ''}${formatMoney(cashVariance, currency, locale)}`}
                    </span>
                  </div>
                </div>
              )}

              {stepType === 'sale' && (
                <div className="border-t border-[#ECEFED] pt-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2.5 min-h-[44px] text-sm font-medium text-[#111A18] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasBreakdown}
                        onChange={(e) => setHasBreakdown(e.target.checked)}
                        className="w-4 h-4 rounded accent-[#16423C]"
                      />
                      {t.sheet.splitToggle}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (!Number.isNaN(parsedTotal) && parsedTotal > 0) {
                          setHasBreakdown(true);
                          setCashPart(String(roundForCurrency(parsedTotal, currency)));
                          setCardPart('');
                          setTransferPart('');
                          setCreditPart('');
                        }
                      }}
                      disabled={Number.isNaN(parsedTotal) || parsedTotal <= 0}
                      className="min-h-[36px] px-3 text-xs font-medium text-[#16423C] bg-[#EBF2F0] hover:bg-[#DCE8E4] disabled:opacity-45 disabled:cursor-not-allowed rounded-[10px] whitespace-nowrap cursor-pointer transition-colors"
                    >
                      {t.sheet.allCashBtn}
                    </button>
                  </div>

                  {hasBreakdown && (
                    <div className="mt-3 space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        {[
                          { id: 'sp-cash', label: t.payment.cash, val: cashPart, set: setCashPart },
                          { id: 'sp-card', label: t.payment.card, val: cardPart, set: setCardPart },
                          { id: 'sp-tr', label: t.payment.transfer, val: transferPart, set: setTransferPart },
                          { id: 'sp-cr', label: t.payment.credit, val: creditPart, set: setCreditPart },
                        ].map((f) => (
                          <div key={f.id}>
                            <label htmlFor={f.id} className="block text-xs font-medium text-[#3F4D49] mb-1">
                              {f.label}
                            </label>
                            <input
                              id={f.id}
                              type="text"
                              inputMode="decimal"
                              value={f.val}
                              onChange={(e) => f.set(e.target.value)}
                              placeholder={decimals === 0 ? '0' : '0.00'}
                              className="w-full min-h-[44px] px-3 text-sm font-mono tabular-nums bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                            />
                          </div>
                        ))}
                      </div>
                      {!Number.isNaN(parsedTotal) && !Number.isNaN(splitSum) && (
                        <div className="flex items-center justify-between text-xs text-[#606F6A]">
                          <span>
                            {t.sheet.allocated}: {formatMoney(splitSum, currency, locale)}
                          </span>
                          <span
                            className={
                              diffMoney(roundForCurrency(parsedTotal, currency), splitSum, decimals) < 0
                                ? 'text-[#A62626] font-medium'
                                : ''
                            }
                          >
                            {t.sheet.unallocated}:{' '}
                            {formatMoney(
                              Math.max(0, diffMoney(roundForCurrency(parsedTotal, currency), splitSum, decimals)),
                              currency,
                              locale
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {stepType === 'purchase' && (
                <>
                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="pur-paid" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
                        {t.sheet.paidAmount} ({currency})
                      </label>
                      <input
                        id="pur-paid"
                        type="text"
                        inputMode="decimal"
                        value={paidAmount}
                        onChange={(e) => setPaidAmount(e.target.value)}
                        placeholder={amount || (decimals === 0 ? '0' : '0.00')}
                        className="w-full min-h-[44px] px-3 text-sm font-mono tabular-nums bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                      />
                    </div>
                    <div>
                      <span className="block text-xs font-medium text-[#3F4D49] mb-1.5">
                        {t.sheet.remainingDue}
                      </span>
                      <div className="min-h-[44px] px-3 flex items-center text-sm font-mono font-semibold tabular-nums bg-[#F4F5F3] border border-[#E1E5E0] rounded-[10px] text-[#111A18]">
                        {formatMoney(purchaseDue, currency, locale)}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="pur-supplier" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
                      {t.sheet.supplierOptional}
                    </label>
                    <input
                      id="pur-supplier"
                      type="text"
                      maxLength={160}
                      value={supplier}
                      onChange={(e) => setSupplier(e.target.value)}
                      placeholder={t.sheet.supplierPlaceholder}
                      className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                    />
                  </div>
                </>
              )}

              {stepType === 'expense' && (
                <div>
                  <label htmlFor="exp-cat" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
                    {t.sheet.categoryLabel}
                  </label>
                  <select
                    id="exp-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[44px] ps-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                  >
                    {(category && !expenseCategories.includes(category)
                      ? [category, ...expenseCategories]
                      : expenseCategories
                    ).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {(stepType === 'return' || stepType === 'purchase' || stepType === 'expense') && (
                <div role="group" aria-labelledby="entry-payment-method-label">
                  <div className="flex items-center justify-between mb-1.5">
                    <span id="entry-payment-method-label" className="text-xs font-medium text-[#3F4D49]">
                      {stepType === 'return' ? t.sheet.refundMethod : t.sheet.paymentMethod}
                    </span>
                    {stepType === 'expense' && (
                      <span
                        className={`text-xs font-medium ${
                          paymentMethod === 'cash' ? 'text-[#9A6012]' : 'text-[#3F4D49]'
                        }`}
                      >
                        {paymentMethod === 'cash' ? t.sheet.cashOutHint : t.sheet.nonCashHint}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['cash', 'card', 'transfer'] as PaymentMethod[]).map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setPaymentMethod(pm)}
                        className={`min-h-[44px] sm:min-h-[40px] px-3 text-xs font-medium rounded-[10px] border transition-colors whitespace-nowrap cursor-pointer ${
                          paymentMethod === pm
                            ? 'bg-[#16423C] border-[#16423C] text-white'
                            : 'bg-white border-[#DCE1DC] text-[#3F4D49] hover:bg-[#F8F9F8]'
                        }`}
                      >
                        {t.payment[pm]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="entry-note" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
                  {stepType === 'return' ? t.sheet.returnReasonLabel : t.sheet.noteLabel}
                </label>
                <input
                  id="entry-note"
                  type="text"
                  maxLength={300}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t.sheet.notePlaceholder}
                  className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>

              {isEditing && (
                <div className="pt-2 border-t border-[#ECEFED]">
                  <label htmlFor="edit-reason" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
                    {t.sheet.editReasonLabel}
                  </label>
                  <input
                    id="edit-reason"
                    type="text"
                    maxLength={300}
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    placeholder={t.sheet.editReasonPlaceholder}
                    className="w-full min-h-[42px] px-3.5 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                  />
                </div>
              )}

              {duplicateWarning && (
                <div
                  role="alert"
                  className="text-xs text-[#784A0D] bg-[#FEF7EA] border border-[#EAD5AE] px-3.5 py-2.5 rounded-[10px] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <span>
                    {locale === 'fr'
                      ? `Une écriture similaire existe déjà le ${duplicateWarning.date} (${formatMoney(duplicateWarning.amount, currency, locale)}). Voulez-vous enregistrer quand même ?`
                      : locale === 'it'
                        ? `Esiste già una registrazione simile il ${duplicateWarning.date} (${formatMoney(duplicateWarning.amount, currency, locale)}). Vuoi salvare comunque?`
                        : locale === 'ar'
                          ? `توجد عملية مشابهة مسجّلة بالفعل بتاريخ ${duplicateWarning.date} (${formatMoney(duplicateWarning.amount, currency, locale)}). هل تريد الحفظ رغم ذلك؟`
                          : `A similar entry already exists on ${duplicateWarning.date} (${formatMoney(duplicateWarning.amount, currency, locale)}). Save anyway?`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmedDuplicate(true)}
                    className="font-semibold underline whitespace-nowrap text-[#784A0D] hover:text-[#111A18] cursor-pointer self-start sm:self-center"
                  >
                    {locale === 'fr' ? 'Confirmer' : locale === 'it' ? 'Conferma' : locale === 'ar' ? 'تأكيد' : 'Confirm'}
                  </button>
                </div>
              )}

              {error && (
                <p role="alert" className="text-xs font-medium text-[#A62626] bg-[#FEF2F2] border border-[#F5C6C6] px-3 py-2 rounded-[10px]">
                  {error}
                </p>
              )}
            </div>

            <div className="p-4 sm:px-5 border-t border-[#ECEFED] bg-[#F8F9F8] flex items-center justify-end gap-2.5 pb-safe">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 text-sm font-medium text-[#111A18] bg-white border border-[#DCE1DC] rounded-[10px] hover:bg-[#F4F5F3] transition-all active:scale-[0.985] whitespace-nowrap cursor-pointer"
              >
                {t.actions.cancel}
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 sm:flex-none min-h-[44px] px-6 py-2 text-sm font-medium livret-btn-primary disabled:opacity-60 rounded-[10px] whitespace-nowrap cursor-pointer"
              >
                {isSaving
                  ? t.status.saving
                  : confirmedDuplicate
                    ? locale === 'fr'
                      ? 'Enregistrer quand même'
                      : locale === 'it'
                        ? 'Salva comunque'
                        : locale === 'ar'
                          ? 'الحفظ رغم ذلك'
                          : 'Save anyway'
                    : isEditing
                      ? t.sheet.saveChanges
                      : t.actions.save}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
