import React, { useMemo, useState } from 'react';
import {
  Archive,
  GitMerge,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  Truck,
  Users,
  X,
} from 'lucide-react';
import type {
  CreditEntry,
  Customer,
  Locale,
  PaymentMethod,
  StoreState,
  Supplier,
} from '../../types/store';
import { getLocalDateISO, roundForCurrency } from '../../utils/calculations';
import {
  buildWhatsAppReminderUrl,
  computeCustomerBalance,
  computeSupplierPayables,
  computeTotalCustomerReceivables,
  formatCustomerReminderMessage,
} from '../../utils/contacts';
import { formatDate, formatMoney } from '../../i18n/translations';
import { EmptyState, MetricBlock } from '../ui/Primitives';

interface ContactsViewProps {
  state: StoreState;
  onSaveCustomer: (payload: {
    id?: string;
    name: string;
    phone?: string;
    note?: string;
    status: 'active' | 'archived';
  }) => void;
  onDeleteCustomer: (customer: Customer) => void;
  onSaveCreditEntry: (payload: {
    customer: Customer;
    kind: 'credit_given' | 'repayment';
    date: string;
    amount: number;
    paymentMethod?: 'cash' | 'card' | 'transfer';
    note?: string;
  }) => void;
  onDeleteCreditEntry: (entry: CreditEntry) => void;
  onSaveSupplier: (payload: {
    id?: string;
    name: string;
    phone?: string;
    note?: string;
    status: 'active' | 'archived';
  }) => void;
  onDeleteSupplier: (supplier: Supplier) => void;
  onMergeSuppliers?: (params: { sourceName: string; sourceSupplierId?: string; targetName: string }) => void;
  onOpenLedger?: () => void;
}

const COPY: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    customersTab: string;
    suppliersTab: string;
    addCustomer: string;
    addSupplier: string;
    editCustomer: string;
    editSupplier: string;
    totalReceivable: string;
    totalPayable: string;
    activeCustomers: string;
    activeSuppliers: string;
    legacyCount: string;
    showArchived: string;
    searchPlaceholder: string;
    noCustomersTitle: string;
    noCustomersDesc: string;
    noSuppliersTitle: string;
    noSuppliersDesc: string;
    giveCredit: string;
    recordRepayment: string;
    balanceDue: string;
    settled: string;
    overpaid: string;
    remindWhatsApp: string;
    noPhoneHint: string;
    history: string;
    legacyBadge: string;
    promoteToDir: string;
    mergeInto: string;
    mergeTitle: string;
    mergeConfirm: string;
    name: string;
    phone: string;
    note: string;
    status: string;
    active: string;
    archived: string;
    amount: string;
    date: string;
    method: string;
    save: string;
    cancel: string;
    deleteLabel: string;
    cash: string;
    card: string;
    transfer: string;
    creditGivenLabel: string;
    repaymentLabel: string;
    totalPurchased: string;
    totalPaid: string;
    purchasesCount: string;
    openLedger: string;
    confirmDeleteCustomer: string;
    confirmDeleteSupplier: string;
  }
> = {
  en: {
    title: 'Credit & Suppliers',
    subtitle: 'Track customer tabs, repayments, and supplier balances in one ledger.',
    customersTab: 'Customer credit',
    suppliersTab: 'Suppliers',
    addCustomer: 'Add customer',
    addSupplier: 'Add supplier',
    editCustomer: 'Edit customer',
    editSupplier: 'Edit supplier',
    totalReceivable: 'Owed by customers',
    totalPayable: 'Owed to suppliers',
    activeCustomers: 'Active customers',
    activeSuppliers: 'Directory suppliers',
    legacyCount: 'Legacy names',
    showArchived: 'Show archived',
    searchPlaceholder: 'Search by name or phone…',
    noCustomersTitle: 'No credit customers yet',
    noCustomersDesc: 'Add regular customers to record store credit and dated repayments.',
    noSuppliersTitle: 'No suppliers yet',
    noSuppliersDesc: 'Add suppliers or record a purchase with a supplier name to track balances.',
    giveCredit: 'Add credit',
    recordRepayment: 'Record payment',
    balanceDue: 'Balance due',
    settled: 'Settled',
    overpaid: 'Credit in favor',
    remindWhatsApp: 'WhatsApp reminder',
    noPhoneHint: 'Add phone to enable WhatsApp link',
    history: 'History',
    legacyBadge: 'From purchase history',
    promoteToDir: 'Save to directory',
    mergeInto: 'Merge',
    mergeTitle: 'Merge duplicate supplier',
    mergeConfirm: 'Merge records',
    name: 'Name',
    phone: 'Phone (optional)',
    note: 'Note (optional)',
    status: 'Status',
    active: 'Active',
    archived: 'Archived',
    amount: 'Amount',
    date: 'Date',
    method: 'Method',
    save: 'Save',
    cancel: 'Cancel',
    deleteLabel: 'Delete',
    cash: 'Cash',
    card: 'Card',
    transfer: 'Transfer',
    creditGivenLabel: 'Credit given',
    repaymentLabel: 'Repayment',
    totalPurchased: 'Purchased',
    totalPaid: 'Paid',
    purchasesCount: 'purchases',
    openLedger: 'Settle in ledger',
    confirmDeleteCustomer: 'Delete this customer? Existing entries must be deleted first or kept.',
    confirmDeleteSupplier: 'Remove this supplier from the directory? Purchases remain intact.',
  },
  fr: {
    title: 'Crédits & Fournisseurs',
    subtitle: 'Suivez les ardoises clients, remboursements et soldes fournisseurs.',
    customersTab: 'Crédits clients',
    suppliersTab: 'Fournisseurs',
    addCustomer: 'Ajouter un client',
    addSupplier: 'Ajouter un fournisseur',
    editCustomer: 'Modifier le client',
    editSupplier: 'Modifier le fournisseur',
    totalReceivable: 'Dû par les clients',
    totalPayable: 'Dû aux fournisseurs',
    activeCustomers: 'Clients actifs',
    activeSuppliers: 'Fournisseurs enregistrés',
    legacyCount: 'Noms existants',
    showArchived: 'Afficher archivés',
    searchPlaceholder: 'Rechercher par nom ou téléphone…',
    noCustomersTitle: 'Aucun client à crédit',
    noCustomersDesc: 'Ajoutez vos clients réguliers pour suivre leurs crédits et paiements.',
    noSuppliersTitle: 'Aucun fournisseur',
    noSuppliersDesc: 'Ajoutez un fournisseur ou saisissez un achat pour suivre le solde.',
    giveCredit: 'Accorder un crédit',
    recordRepayment: 'Encaisser',
    balanceDue: 'Reste dû',
    settled: 'Soldé',
    overpaid: 'Avoir client',
    remindWhatsApp: 'Rappel WhatsApp',
    noPhoneHint: 'Ajoutez un téléphone pour WhatsApp',
    history: 'Historique',
    legacyBadge: 'Issu des achats',
    promoteToDir: 'Enregistrer',
    mergeInto: 'Fusionner',
    mergeTitle: 'Fusionner un doublon',
    mergeConfirm: 'Fusionner',
    name: 'Nom',
    phone: 'Téléphone (optionnel)',
    note: 'Note (optionnel)',
    status: 'Statut',
    active: 'Actif',
    archived: 'Archivé',
    amount: 'Montant',
    date: 'Date',
    method: 'Moyen',
    save: 'Enregistrer',
    cancel: 'Annuler',
    deleteLabel: 'Supprimer',
    cash: 'Espèces',
    card: 'Carte',
    transfer: 'Virement',
    creditGivenLabel: 'Crédit accordé',
    repaymentLabel: 'Remboursement',
    totalPurchased: 'Achats',
    totalPaid: 'Payé',
    purchasesCount: 'achats',
    openLedger: 'Régler dans le journal',
    confirmDeleteCustomer: 'Supprimer ce client ?',
    confirmDeleteSupplier: 'Retirer ce fournisseur ? Les achats restent intacts.',
  },
  it: {
    title: 'Crediti & Fornitori',
    subtitle: 'Gestisci i crediti clienti, i rimborsi e i saldi dei fornitori.',
    customersTab: 'Crediti clienti',
    suppliersTab: 'Fornitori',
    addCustomer: 'Aggiungi cliente',
    addSupplier: 'Aggiungi fornitore',
    editCustomer: 'Modifica cliente',
    editSupplier: 'Modifica fornitore',
    totalReceivable: 'Dovuto dai clienti',
    totalPayable: 'Dovuto ai fornitori',
    activeCustomers: 'Clienti attivi',
    activeSuppliers: 'Fornitori salvati',
    legacyCount: 'Nomi storici',
    showArchived: 'Mostra archiviati',
    searchPlaceholder: 'Cerca per nome o telefono…',
    noCustomersTitle: 'Nessun cliente a credito',
    noCustomersDesc: 'Aggiungi i clienti abituali per registrare crediti e pagamenti.',
    noSuppliersTitle: 'Nessun fornitore',
    noSuppliersDesc: 'Aggiungi fornitori o registra un acquisto per monitorare i saldi.',
    giveCredit: 'Aggiungi credito',
    recordRepayment: 'Registra incasso',
    balanceDue: 'Saldo dovuto',
    settled: 'Saldato',
    overpaid: 'Credito a favore',
    remindWhatsApp: 'Promemoria WhatsApp',
    noPhoneHint: 'Aggiungi telefono per WhatsApp',
    history: 'Storico',
    legacyBadge: 'Da storico acquisti',
    promoteToDir: 'Salva in rubrica',
    mergeInto: 'Unisci',
    mergeTitle: 'Unisci fornitore duplicato',
    mergeConfirm: 'Unisci',
    name: 'Nome',
    phone: 'Telefono (opzionale)',
    note: 'Nota (opzionale)',
    status: 'Stato',
    active: 'Attivo',
    archived: 'Archiviato',
    amount: 'Importo',
    date: 'Data',
    method: 'Metodo',
    save: 'Salva',
    cancel: 'Annulla',
    deleteLabel: 'Elimina',
    cash: 'Contanti',
    card: 'Carta',
    transfer: 'Bonifico',
    creditGivenLabel: 'Credito concesso',
    repaymentLabel: 'Rimborso',
    totalPurchased: 'Acquistato',
    totalPaid: 'Pagato',
    purchasesCount: 'acquisti',
    openLedger: 'Salda nel registro',
    confirmDeleteCustomer: 'Eliminare questo cliente?',
    confirmDeleteSupplier: 'Rimuovere questo fornitore? Gli acquisti restano invariati.',
  },
  ar: {
    title: 'الديون والموردون',
    subtitle: 'تابع حسابات الزبائن الآجلة والتسديدات وأرصدة الموردين في سجل واحد.',
    customersTab: 'ديون الزبائن',
    suppliersTab: 'الموردون',
    addCustomer: 'إضافة زبون',
    addSupplier: 'إضافة مورد',
    editCustomer: 'تعديل الزبون',
    editSupplier: 'تعديل المورد',
    totalReceivable: 'مستحق لدى الزبائن',
    totalPayable: 'مستحق للموردين',
    activeCustomers: 'الزبائن النشطون',
    activeSuppliers: 'الموردون المسجّلون',
    legacyCount: 'أسماء سابقة',
    showArchived: 'عرض المؤرشفين',
    searchPlaceholder: 'البحث بالاسم أو الهاتف…',
    noCustomersTitle: 'لا يوجد زبائن بديون بعد',
    noCustomersDesc: 'أضف زبائنك الدائمين لتسجيل الديون والتسديدات المؤرخة.',
    noSuppliersTitle: 'لا يوجد موردون بعد',
    noSuppliersDesc: 'أضف مورداً أو سجّل شراءً باسم المورد لمتابعة الرصيد.',
    giveCredit: 'إضافة دين',
    recordRepayment: 'تسجيل تسديد',
    balanceDue: 'المبلغ المستحق',
    settled: 'خالِص',
    overpaid: 'رصيد لصالح الزبون',
    remindWhatsApp: 'تذكير عبر WhatsApp',
    noPhoneHint: 'أضف رقم هاتف لتفعيل رابط WhatsApp',
    history: 'السجل',
    legacyBadge: 'من سجل المشتريات',
    promoteToDir: 'حفظ في الدليل',
    mergeInto: 'دمج',
    mergeTitle: 'دمج مورد مكرّر',
    mergeConfirm: 'دمج السجلات',
    name: 'الاسم',
    phone: 'الهاتف (اختياري)',
    note: 'ملاحظة (اختياري)',
    status: 'الحالة',
    active: 'نشط',
    archived: 'مؤرشف',
    amount: 'المبلغ',
    date: 'التاريخ',
    method: 'طريقة الدفع',
    save: 'حفظ',
    cancel: 'إلغاء',
    deleteLabel: 'حذف',
    cash: 'نقداً',
    card: 'بطاقة',
    transfer: 'تحويل بنكي',
    creditGivenLabel: 'دين مسجّل',
    repaymentLabel: 'تسديد',
    totalPurchased: 'المشتريات',
    totalPaid: 'المدفوع',
    purchasesCount: 'مشتريات',
    openLedger: 'التسديد في السجل',
    confirmDeleteCustomer: 'حذف هذا الزبون؟ يجب حذف عملياته أولاً أو الاحتفاظ بها.',
    confirmDeleteSupplier: 'إزالة هذا المورد من الدليل؟ ستبقى المشتريات محفوظة.',
  },
};

export const ContactsView: React.FC<ContactsViewProps> = ({
  state,
  onSaveCustomer,
  onDeleteCustomer,
  onSaveCreditEntry,
  onDeleteCreditEntry,
  onSaveSupplier,
  onDeleteSupplier,
  onMergeSuppliers,
  onOpenLedger,
}) => {
  const { settings } = state;
  const copy = COPY[settings.locale] ?? COPY.en;
  const customers = state.customers ?? [];
  const creditEntries = state.creditEntries ?? [];
  const suppliers = state.suppliers ?? [];
  const supplierPayments = state.supplierPayments ?? [];
  const today = getLocalDateISO(settings.timezone);

  const [tab, setTab] = useState<'customers' | 'suppliers'>('customers');
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [expandedCustomerId, setExpandedCustomerId] = useState<string | null>(null);
  const [expandedSupplierKey, setExpandedSupplierKey] = useState<string | null>(null);

  // Customer modal state
  const [customerModal, setCustomerModal] = useState<{ open: boolean; editing?: Customer }>({ open: false });
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custNote, setCustNote] = useState('');
  const [custStatus, setCustStatus] = useState<'active' | 'archived'>('active');

  // Credit entry modal state
  const [creditModal, setCreditModal] = useState<{
    customer: Customer;
    kind: 'credit_given' | 'repayment';
  } | null>(null);
  const [entryAmount, setEntryAmount] = useState('');
  const [entryDate, setEntryDate] = useState(today);
  const [entryMethod, setEntryMethod] = useState<'cash' | 'card' | 'transfer'>('cash');
  const [entryNote, setEntryNote] = useState('');
  const [entryError, setEntryError] = useState<string | null>(null);

  // Supplier modal state
  const [supplierModal, setSupplierModal] = useState<{ open: boolean; editing?: Supplier; prefillName?: string }>({
    open: false,
  });
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supNote, setSupNote] = useState('');
  const [supStatus, setSupStatus] = useState<'active' | 'archived'>('active');

  // Merge supplier modal state
  const [mergeSource, setMergeSource] = useState<{ name: string; supplierId?: string } | null>(null);
  const [mergeTarget, setMergeTarget] = useState('');

  const totalReceivable = useMemo(
    () => computeTotalCustomerReceivables(creditEntries, settings.currency),
    [creditEntries, settings.currency]
  );

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .filter((c) => (showArchived ? true : c.status === 'active'))
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          (c.phone ?? '').toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const ba = computeCustomerBalance(a.id, creditEntries, settings.currency).amountDue;
        const bb = computeCustomerBalance(b.id, creditEntries, settings.currency).amountDue;
        if (bb !== ba) return bb - ba;
        return a.name.localeCompare(b.name);
      });
  }, [customers, creditEntries, search, showArchived, settings.currency]);

  const supplierPayables = useMemo(
    () =>
      computeSupplierPayables({
        suppliers,
        purchases: state.purchases,
        supplierPayments,
        currency: settings.currency,
      }),
    [suppliers, state.purchases, supplierPayments, settings.currency]
  );

  const totalPayable = useMemo(
    () => supplierPayables.reduce((acc, r) => acc + r.remainingDue, 0),
    [supplierPayables]
  );

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return supplierPayables
      .filter((r) => (showArchived ? true : r.status !== 'archived'))
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          (r.phone ?? '').toLowerCase().includes(q)
      );
  }, [supplierPayables, search, showArchived]);

  const openCustomerModal = (editing?: Customer) => {
    setCustName(editing?.name ?? '');
    setCustPhone(editing?.phone ?? '');
    setCustNote(editing?.note ?? '');
    setCustStatus(editing?.status ?? 'active');
    setCustomerModal({ open: true, editing });
  };

  const submitCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = custName.trim();
    if (!clean) return;
    onSaveCustomer({
      id: customerModal.editing?.id,
      name: clean,
      phone: custPhone.trim() || undefined,
      note: custNote.trim() || undefined,
      status: custStatus,
    });
    setCustomerModal({ open: false });
  };

  const openCreditModal = (customer: Customer, kind: 'credit_given' | 'repayment') => {
    setEntryAmount('');
    setEntryDate(today);
    setEntryMethod('cash');
    setEntryNote('');
    setEntryError(null);
    setCreditModal({ customer, kind });
  };

  const submitCreditEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!creditModal) return;
    const raw = Number(entryAmount.replace(/\s/g, '').replace(',', '.'));
    const rounded = Number.isFinite(raw) ? roundForCurrency(raw, settings.currency) : NaN;
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(entryDate) ||
      !Number.isFinite(raw) ||
      raw <= 0 ||
      raw > 100000000 ||
      !Number.isFinite(rounded) ||
      rounded <= 0
    ) {
      setEntryError(
        settings.locale === 'fr'
          ? 'Veuillez saisir un montant valide supérieur à 0.'
          : settings.locale === 'it'
            ? 'Inserisci un importo valido maggiore di 0.'
            : settings.locale === 'ar'
              ? 'يرجى إدخال مبلغ صحيح أكبر من 0.'
              : 'Please enter a valid amount greater than 0.'
      );
      return;
    }
    setEntryError(null);
    onSaveCreditEntry({
      customer: creditModal.customer,
      kind: creditModal.kind,
      date: entryDate,
      amount: rounded,
      paymentMethod: creditModal.kind === 'repayment' ? entryMethod : undefined,
      note: entryNote.trim() || undefined,
    });
    setCreditModal(null);
  };

  const openSupplierModal = (editing?: Supplier, prefillName?: string) => {
    setSupName(editing?.name ?? prefillName ?? '');
    setSupPhone(editing?.phone ?? '');
    setSupNote(editing?.note ?? '');
    setSupStatus(editing?.status ?? 'active');
    setSupplierModal({ open: true, editing, prefillName });
  };

  const submitSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = supName.trim();
    if (!clean) return;
    onSaveSupplier({
      id: supplierModal.editing?.id,
      name: clean,
      phone: supPhone.trim() || undefined,
      note: supNote.trim() || undefined,
      status: supStatus,
    });
    setSupplierModal({ open: false });
  };

  const submitMerge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mergeSource || !onMergeSuppliers) return;
    const target = mergeTarget.trim();
    if (!target || target.toLowerCase() === mergeSource.name.toLowerCase()) return;
    onMergeSuppliers({
      sourceName: mergeSource.name,
      sourceSupplierId: mergeSource.supplierId,
      targetName: target,
    });
    setMergeSource(null);
    setMergeTarget('');
  };

  const paymentMethodLabel = (m?: PaymentMethod) =>
    m === 'card' ? copy.card : m === 'transfer' ? copy.transfer : copy.cash;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] sm:text-[32px] font-medium tracking-[-0.028em] text-[#111A18] leading-tight">
            {copy.title}
          </h1>
          <p className="mt-1.5 text-sm text-[#606F6A]">{copy.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => (tab === 'customers' ? openCustomerModal() : openSupplierModal())}
          className="min-h-[42px] px-4 livret-btn-primary text-xs sm:text-sm font-medium rounded-[10px] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{tab === 'customers' ? copy.addCustomer : copy.addSupplier}</span>
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricBlock
          label={copy.totalReceivable}
          value={formatMoney(totalReceivable, settings.currency, settings.locale)}
          variant={tab === 'customers' ? 'pine-tint' : 'default'}
          onClick={() => setTab('customers')}
        />
        <MetricBlock
          label={copy.totalPayable}
          value={formatMoney(totalPayable, settings.currency, settings.locale)}
          variant={tab === 'suppliers' ? 'pine-tint' : 'default'}
          onClick={() => setTab('suppliers')}
        />
        <MetricBlock
          label={tab === 'customers' ? copy.activeCustomers : copy.activeSuppliers}
          value={
            tab === 'customers'
              ? String(customers.filter((c) => c.status === 'active').length)
              : String(suppliers.filter((s) => s.status === 'active').length)
          }
          subline={
            tab === 'suppliers'
              ? `${supplierPayables.filter((r) => r.status === 'legacy').length} ${copy.legacyCount}`
              : undefined
          }
        />
      </div>

      {/* Tab & filter controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#ECEFED] border border-[#E1E5E0]/70 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setTab('customers')}
            className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-[9px] inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
              tab === 'customers'
                ? 'bg-white text-[#111A18] shadow-[0_1px_2px_rgba(17,26,24,0.08)]'
                : 'text-[#3F4D49] hover:text-[#111A18]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>
              {copy.customersTab} ({customers.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('suppliers')}
            className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-[9px] inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
              tab === 'suppliers'
                ? 'bg-white text-[#111A18] shadow-[0_1px_2px_rgba(17,26,24,0.08)]'
                : 'text-[#3F4D49] hover:text-[#111A18]'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>
              {copy.suppliersTab} ({supplierPayables.length})
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="min-h-[38px] px-3 text-xs bg-white border border-[#DCE1DC] rounded-[10px] livret-control w-52"
          />
          <label className="inline-flex items-center gap-1.5 text-xs text-[#3F4D49] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded border-[#DCE1DC] accent-[#16423C]"
            />
            <span>{copy.showArchived}</span>
          </label>
        </div>
      </div>

      {/* Customers Tab */}
      {tab === 'customers' && (
        <section className="livret-card overflow-hidden">
          {filteredCustomers.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title={copy.noCustomersTitle}
                description={copy.noCustomersDesc}
                actionLabel={copy.addCustomer}
                onAction={() => openCustomerModal()}
              />
            </div>
          ) : (
            <ul className="divide-y divide-[#ECEFED]">
              {filteredCustomers.map((customer) => {
                const bal = computeCustomerBalance(customer.id, creditEntries, settings.currency);
                const entries = creditEntries
                  .filter((e) => e.customerId === customer.id)
                  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.createdAt < b.createdAt ? 1 : -1));
                const isExpanded = expandedCustomerId === customer.id;
                const waUrl =
                  bal.amountDue > 0
                    ? buildWhatsAppReminderUrl(
                        customer.phone,
                        formatCustomerReminderMessage({
                          customerName: customer.name,
                          amountFormatted: formatMoney(bal.amountDue, settings.currency, settings.locale),
                          storeName: settings.storeName || 'Livret',
                          locale: settings.locale,
                        })
                      )
                    : null;

                return (
                  <li key={customer.id} className="px-4 sm:px-5 py-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setExpandedCustomerId(isExpanded ? null : customer.id)}
                        className="text-start min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-[#111A18] truncate">
                            {customer.name}
                          </span>
                          {customer.status === 'archived' && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#667570] bg-[#F0F2F0] px-2 py-0.5 rounded">
                              <Archive className="w-3 h-3" />
                              {copy.archived}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#667570] mt-0.5">
                          {customer.phone || copy.noPhoneHint}
                          {bal.lastActivityDate
                            ? ` · ${formatDate(bal.lastActivityDate, settings.dateFormat)}`
                            : ''}
                          {customer.note ? ` · ${customer.note}` : ''}
                        </p>
                      </button>

                      <div className="flex items-center gap-3 flex-wrap justify-between sm:justify-end">
                        <div className="text-start sm:text-end">
                          <p
                            className={`font-mono text-sm font-semibold tabular-nums ${
                              bal.amountDue > 0
                                ? 'text-[#9A6012]'
                                : bal.overpayment > 0
                                  ? 'text-[#146C43]'
                                  : 'text-[#667570]'
                            }`}
                          >
                            {bal.amountDue > 0
                              ? formatMoney(bal.amountDue, settings.currency, settings.locale)
                              : bal.overpayment > 0
                                ? `+${formatMoney(bal.overpayment, settings.currency, settings.locale)}`
                                : formatMoney(0, settings.currency, settings.locale)}
                          </p>
                          <p className="text-[11px] text-[#667570]">
                            {bal.amountDue > 0
                              ? copy.balanceDue
                              : bal.overpayment > 0
                                ? copy.overpaid
                                : copy.settled}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => openCreditModal(customer, 'credit_given')}
                            className="min-h-[34px] px-2.5 text-xs font-medium rounded-[9px] border border-[#DCE1DC] bg-white hover:bg-[#F8F9F8] text-[#111A18] transition-colors cursor-pointer"
                          >
                            {copy.giveCredit}
                          </button>
                          <button
                            type="button"
                            onClick={() => openCreditModal(customer, 'repayment')}
                            className="min-h-[34px] px-2.5 text-xs font-medium rounded-[9px] livret-btn-primary cursor-pointer"
                          >
                            {copy.recordRepayment}
                          </button>
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[34px] px-2.5 text-xs font-medium rounded-[9px] border border-[#BFD4CE] bg-[#F2F6F5] hover:bg-[#E4EEEA] text-[#16423C] inline-flex items-center gap-1 transition-colors"
                              title={copy.remindWhatsApp}
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span className="hidden md:inline">{copy.remindWhatsApp}</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openCustomerModal(customer)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-[9px] text-[#606F6A] hover:bg-[#ECEFED] transition-colors cursor-pointer"
                            aria-label={copy.editCustomer}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCustomer(customer)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-[9px] text-[#A62626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                            aria-label={copy.deleteLabel}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 pt-3 border-t border-[#ECEFED] space-y-2">
                        <p className="text-xs font-medium text-[#606F6A]">
                          {copy.history} ({entries.length})
                        </p>
                        {entries.length === 0 ? (
                          <p className="text-xs text-[#606F6A]">—</p>
                        ) : (
                          <ul className="space-y-1.5">
                            {entries.map((entry) => (
                              <li
                                key={entry.id}
                                className="flex items-center justify-between gap-3 text-xs bg-[#F8F9F8] border border-[#E6EAE6] rounded-[10px] px-3 py-2"
                              >
                                <div className="min-w-0">
                                  <span className="font-medium text-[#111A18]">
                                    {entry.kind === 'credit_given'
                                      ? copy.creditGivenLabel
                                      : `${copy.repaymentLabel} · ${paymentMethodLabel(entry.paymentMethod)}`}
                                  </span>
                                  <span className="text-[#606F6A] ms-2">
                                    {formatDate(entry.date, settings.dateFormat)}
                                    {entry.note ? ` · ${entry.note}` : ''}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span
                                    className={`font-mono font-semibold tabular-nums ${
                                      entry.kind === 'credit_given' ? 'text-[#9A6012]' : 'text-[#146C43]'
                                    }`}
                                  >
                                    {entry.kind === 'credit_given' ? '+' : '−'}
                                    {formatMoney(entry.amount, settings.currency, settings.locale)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteCreditEntry(entry)}
                                    className="p-1 text-[#A62626] hover:bg-[#FEF2F2] rounded-md cursor-pointer"
                                    aria-label={copy.deleteLabel}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* Suppliers Tab */}
      {tab === 'suppliers' && (
        <section className="livret-card overflow-hidden">
          {filteredSuppliers.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title={copy.noSuppliersTitle}
                description={copy.noSuppliersDesc}
                actionLabel={copy.addSupplier}
                onAction={() => openSupplierModal()}
              />
            </div>
          ) : (
            <ul className="divide-y divide-[#ECEFED]">
              {filteredSuppliers.map((row) => {
                const dirSupplier = row.supplierId
                  ? suppliers.find((s) => s.id === row.supplierId)
                  : undefined;
                const isExpanded = expandedSupplierKey === row.key;
                return (
                  <li key={row.key} className="px-4 sm:px-5 py-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setExpandedSupplierKey(isExpanded ? null : row.key)}
                        className="text-start min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-[#111A18] truncate">
                            {row.name}
                          </span>
                          {row.status === 'legacy' && (
                            <span className="text-[11px] text-[#784A0D] bg-[#FDF8EE] border border-[#EAD5AE] px-2 py-0.5 rounded">
                              {copy.legacyBadge}
                            </span>
                          )}
                          {row.status === 'archived' && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#667570] bg-[#F0F2F0] px-2 py-0.5 rounded">
                              <Archive className="w-3 h-3" />
                              {copy.archived}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#667570] mt-0.5">
                          {row.purchaseCount} {copy.purchasesCount} · {copy.totalPurchased}{' '}
                          {formatMoney(row.totalPurchased, settings.currency, settings.locale)} ·{' '}
                          {copy.totalPaid}{' '}
                          {formatMoney(row.totalPaid, settings.currency, settings.locale)}
                          {row.phone ? ` · ${row.phone}` : ''}
                        </p>
                      </button>

                      <div className="flex items-center gap-3 flex-wrap justify-between sm:justify-end">
                        <div className="text-start sm:text-end">
                          <p
                            className={`font-mono text-sm font-semibold tabular-nums ${
                              row.remainingDue > 0 ? 'text-[#9A6012]' : 'text-[#667570]'
                            }`}
                          >
                            {formatMoney(row.remainingDue, settings.currency, settings.locale)}
                          </p>
                          <p className="text-[11px] text-[#667570]">
                            {row.remainingDue > 0 ? copy.balanceDue : copy.settled}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {row.status === 'legacy' && (
                            <button
                              type="button"
                              onClick={() => openSupplierModal(undefined, row.name)}
                              className="min-h-[34px] px-2.5 text-xs font-medium rounded-[9px] border border-[#BFD4CE] bg-[#F2F6F5] hover:bg-[#E4EEEA] text-[#16423C] transition-colors cursor-pointer"
                            >
                              {copy.promoteToDir}
                            </button>
                          )}
                          {row.remainingDue > 0 && onOpenLedger && (
                            <button
                              type="button"
                              onClick={onOpenLedger}
                              className="min-h-[34px] px-2.5 text-xs font-medium rounded-[9px] livret-btn-primary cursor-pointer"
                            >
                              {copy.openLedger}
                            </button>
                          )}
                          {onMergeSuppliers && supplierPayables.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                setMergeSource({ name: row.name, supplierId: row.supplierId });
                                const candidate = supplierPayables.find((x) => x.key !== row.key);
                                setMergeTarget(candidate?.name ?? '');
                              }}
                              className="min-h-[34px] px-2.5 text-xs font-medium rounded-[9px] border border-[#DCE1DC] bg-white text-[#3F4D49] hover:bg-[#F8F9F8] inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <GitMerge className="w-3.5 h-3.5" />
                              <span>{copy.mergeInto}</span>
                            </button>
                          )}
                          {dirSupplier && (
                            <>
                              <button
                                type="button"
                                onClick={() => openSupplierModal(dirSupplier)}
                                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-[9px] text-[#606F6A] hover:bg-[#ECEFED] transition-colors cursor-pointer"
                                aria-label={copy.editSupplier}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteSupplier(dirSupplier)}
                                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-[9px] text-[#A62626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                                aria-label={copy.deleteLabel}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 pt-3 border-t border-[#ECEFED] space-y-2">
                        <p className="text-xs font-medium text-[#606F6A]">
                          {copy.history} ({row.payments.length})
                        </p>
                        {row.payments.length === 0 ? (
                          <p className="text-xs text-[#606F6A]">—</p>
                        ) : (
                          <ul className="space-y-1.5">
                            {row.payments.map((sp) => (
                              <li
                                key={sp.id}
                                className="flex items-center justify-between gap-3 text-xs bg-[#F8F9F8] border border-[#E6EAE6] rounded-[10px] px-3 py-2"
                              >
                                <span>
                                  {formatDate(sp.date, settings.dateFormat)} ·{' '}
                                  {paymentMethodLabel(sp.paymentMethod)}
                                  {sp.note ? ` · ${sp.note}` : ''}
                                </span>
                                <span className="font-mono font-semibold text-[#111A18] tabular-nums">
                                  {formatMoney(sp.amount, settings.currency, settings.locale)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* Customer Modal */}
      {customerModal.open && (
        <div className="fixed inset-0 z-50 bg-[#0F1816]/55 backdrop-blur-[3px] flex items-center justify-center p-4 animate-fade-in">
          <form
            onSubmit={submitCustomer}
            className="w-full max-w-md bg-white border border-[#E1E5E0] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_24px_60px_-16px_rgba(15,24,22,0.28)] animate-sheet-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-medium tracking-[-0.015em] text-[#111A18]">
                {customerModal.editing ? copy.editCustomer : copy.addCustomer}
              </h2>
              <button
                type="button"
                onClick={() => setCustomerModal({ open: false })}
                className="p-1.5 rounded-[10px] text-[#606F6A] hover:bg-[#ECEFED] transition-colors cursor-pointer"
                aria-label={copy.cancel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#3F4D49] mb-1">{copy.name}</label>
                <input
                  required
                  maxLength={140}
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4D49] mb-1">{copy.phone}</label>
                <input
                  maxLength={40}
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  placeholder="+33 6 12 34 56 78"
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4D49] mb-1">{copy.note}</label>
                <input
                  maxLength={300}
                  value={custNote}
                  onChange={(e) => setCustNote(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
              {customerModal.editing && (
                <div>
                  <label className="block text-xs font-medium text-[#3F4D49] mb-1">{copy.status}</label>
                  <select
                    value={custStatus}
                    onChange={(e) => setCustStatus(e.target.value as 'active' | 'archived')}
                    className="w-full min-h-[42px] ps-3 text-sm border border-[#DCE1DC] rounded-[10px] bg-white livret-control"
                  >
                    <option value="active">{copy.active}</option>
                    <option value="archived">{copy.archived}</option>
                  </select>
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCustomerModal({ open: false })}
                className="min-h-[40px] px-4 text-xs font-medium text-[#111A18] bg-white border border-[#DCE1DC] hover:bg-[#F8F9F8] rounded-[10px] cursor-pointer"
              >
                {copy.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 text-xs font-medium livret-btn-primary rounded-[10px] cursor-pointer"
              >
                {copy.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Credit / Repayment Modal */}
      {creditModal && (
        <div className="fixed inset-0 z-50 bg-[#0F1816]/55 backdrop-blur-[3px] flex items-center justify-center p-4 animate-fade-in">
          <form
            onSubmit={submitCreditEntry}
            className="w-full max-w-md bg-white border border-[#E1E5E0] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_24px_60px_-16px_rgba(15,24,22,0.28)] animate-sheet-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-medium tracking-[-0.015em] text-[#111A18]">
                {creditModal.kind === 'credit_given' ? copy.giveCredit : copy.recordRepayment} ·{' '}
                {creditModal.customer.name}
              </h2>
              <button
                type="button"
                onClick={() => setCreditModal(null)}
                className="p-1.5 rounded-[10px] text-[#606F6A] hover:bg-[#ECEFED] transition-colors cursor-pointer"
                aria-label={copy.cancel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#3F4D49] mb-1">
                  {copy.amount} ({settings.currency})
                </label>
                <input
                  required
                  type="text"
                  inputMode="decimal"
                  value={entryAmount}
                  onChange={(e) => {
                    setEntryAmount(e.target.value);
                    if (entryError) setEntryError(null);
                  }}
                  className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4D49] mb-1">{copy.date}</label>
                <input
                  required
                  type="date"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
              {creditModal.kind === 'repayment' && (
                <div>
                  <label className="block text-xs font-medium text-[#3F4D49] mb-1">{copy.method}</label>
                  <select
                    value={entryMethod}
                    onChange={(e) => setEntryMethod(e.target.value as 'cash' | 'card' | 'transfer')}
                    className="w-full min-h-[42px] ps-3 text-sm border border-[#DCE1DC] rounded-[10px] bg-white livret-control"
                  >
                    <option value="cash">{copy.cash}</option>
                    <option value="card">{copy.card}</option>
                    <option value="transfer">{copy.transfer}</option>
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-[#3F4D49] mb-1">{copy.note}</label>
                <input
                  maxLength={300}
                  value={entryNote}
                  onChange={(e) => setEntryNote(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
            </div>
            {entryError && (
              <p role="alert" className="text-xs font-medium text-[#A62626] bg-[#FEF2F2] border border-[#F5C6C6] px-3 py-2 rounded-[10px]">
                {entryError}
              </p>
            )}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreditModal(null)}
                className="min-h-[40px] px-4 text-xs font-medium text-[#111A18] bg-white border border-[#DCE1DC] hover:bg-[#F8F9F8] rounded-[10px] cursor-pointer"
              >
                {copy.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 text-xs font-medium livret-btn-primary rounded-[10px] cursor-pointer"
              >
                {copy.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Supplier Modal */}
      {supplierModal.open && (
        <div className="fixed inset-0 z-50 bg-[#0F1816]/55 backdrop-blur-[3px] flex items-center justify-center p-4 animate-fade-in">
          <form
            onSubmit={submitSupplier}
            className="w-full max-w-md bg-white border border-[#E1E5E0] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_24px_60px_-16px_rgba(15,24,22,0.28)] animate-sheet-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-medium tracking-[-0.015em] text-[#111A18]">
                {supplierModal.editing ? copy.editSupplier : copy.addSupplier}
              </h2>
              <button
                type="button"
                onClick={() => setSupplierModal({ open: false })}
                className="p-1.5 rounded-[10px] text-[#606F6A] hover:bg-[#ECEFED] transition-colors cursor-pointer"
                aria-label={copy.cancel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#3F4D49] mb-1">{copy.name}</label>
                <input
                  required
                  maxLength={140}
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4D49] mb-1">{copy.phone}</label>
                <input
                  maxLength={40}
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4D49] mb-1">{copy.note}</label>
                <input
                  maxLength={300}
                  value={supNote}
                  onChange={(e) => setSupNote(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
              {supplierModal.editing && (
                <div>
                  <label className="block text-xs font-medium text-[#3F4D49] mb-1">{copy.status}</label>
                  <select
                    value={supStatus}
                    onChange={(e) => setSupStatus(e.target.value as 'active' | 'archived')}
                    className="w-full min-h-[42px] ps-3 text-sm border border-[#DCE1DC] rounded-[10px] bg-white livret-control"
                  >
                    <option value="active">{copy.active}</option>
                    <option value="archived">{copy.archived}</option>
                  </select>
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSupplierModal({ open: false })}
                className="min-h-[40px] px-4 text-xs font-medium text-[#111A18] bg-white border border-[#DCE1DC] hover:bg-[#F8F9F8] rounded-[10px] cursor-pointer"
              >
                {copy.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 text-xs font-medium livret-btn-primary rounded-[10px] cursor-pointer"
              >
                {copy.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Merge Supplier Modal */}
      {mergeSource && (
        <div className="fixed inset-0 z-50 bg-[#0F1816]/55 backdrop-blur-[3px] flex items-center justify-center p-4 animate-fade-in">
          <form
            onSubmit={submitMerge}
            className="w-full max-w-md bg-white border border-[#E1E5E0] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_24px_60px_-16px_rgba(15,24,22,0.28)] animate-sheet-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-medium tracking-[-0.015em] text-[#111A18]">{copy.mergeTitle}</h2>
              <button
                type="button"
                onClick={() => setMergeSource(null)}
                className="p-1.5 rounded-[10px] text-[#606F6A] hover:bg-[#ECEFED] transition-colors cursor-pointer"
                aria-label={copy.cancel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#606F6A] leading-relaxed">
              <strong className="text-[#111A18]">{mergeSource.name}</strong>{' '}
              <span className="inline-block rtl:rotate-180">→</span>
            </p>
            <select
              required
              value={mergeTarget}
              onChange={(e) => setMergeTarget(e.target.value)}
              className="w-full min-h-[42px] ps-3 text-sm border border-[#DCE1DC] rounded-[10px] bg-white livret-control"
            >
              {supplierPayables
                .filter((x) => x.name.toLowerCase() !== mergeSource.name.toLowerCase())
                .map((x) => (
                  <option key={x.key} value={x.name}>
                    {x.name}
                  </option>
                ))}
            </select>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMergeSource(null)}
                className="min-h-[40px] px-4 text-xs font-medium text-[#111A18] bg-white border border-[#DCE1DC] hover:bg-[#F8F9F8] rounded-[10px] cursor-pointer"
              >
                {copy.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 text-xs font-medium livret-btn-primary rounded-[10px] cursor-pointer"
              >
                {copy.mergeConfirm}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
