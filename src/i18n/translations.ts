import type {
  CashMovementType,
  CurrencyCode,
  DateFormatOption,
  Locale,
  PaymentMethod,
  Provenance,
  StoreActivity,
} from '../types/store';

export const SUPPORTED_LOCALES: Locale[] = ['en', 'fr', 'it', 'ar'];

export const CURRENCY_OPTIONS: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'EUR', label: 'Euro (EUR)', symbol: '€' },
  { code: 'USD', label: 'US Dollar (USD)', symbol: '$' },
  { code: 'GBP', label: 'British Pound (GBP)', symbol: '£' },
  { code: 'CHF', label: 'Swiss Franc (CHF)', symbol: 'CHF' },
  { code: 'CAD', label: 'Canadian Dollar (CAD)', symbol: 'CA$' },
  { code: 'MAD', label: 'Moroccan Dirham (MAD)', symbol: 'DH' },
  { code: 'XOF', label: 'West African CFA (XOF)', symbol: 'CFA' },
];

export const LOCALE_META: Record<Locale, { label: string; native: string; intl: string; dir: 'ltr' | 'rtl' }> = {
  en: { label: 'English', native: 'English', intl: 'en-US', dir: 'ltr' },
  fr: { label: 'French', native: 'Français', intl: 'fr-FR', dir: 'ltr' },
  it: { label: 'Italian', native: 'Italiano', intl: 'it-IT', dir: 'ltr' },
  ar: { label: 'Arabic', native: 'العربية', intl: 'ar-MA-u-nu-latn', dir: 'rtl' },
};

export interface Dictionary {
  appName: string;
  nav: {
    home: string;
    ledger: string;
    stock: string;
    reports: string;
    cash: string;
    settings: string;
    add: string;
  };
  provenance: Record<Provenance, string>;
  payment: Record<PaymentMethod, string>;
  activity: Record<StoreActivity, string>;
  cashType: Record<CashMovementType, string>;
  status: {
    synced: string;
    saving: string;
    offline: string;
    saveError: string;
    loadingStore: string;
    initializing: string;
  };
  actions: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    confirm: string;
    exportCsv: string;
    exportJson: string;
    close: string;
    search: string;
    clearDraft: string;
    newEntry: string;
    viewAll: string;
    addSales: string;
    signIn: string;
    signOut: string;
    deleteAccount: string;
    back: string;
  };
  welcome: {
    navFeatures: string;
    navWorkflow: string;
    navSecurity: string;
    kicker: string;
    headline: string;
    subtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    sendLinkBtn: string;
    sendingBtn: string;
    orDivider: string;
    googleBtn: string;
    linkSentTitle: string;
    linkSentBody: string;
    linkSentHint: string;
    resendBtn: string;
    useDifferentEmail: string;
    confirmEmailTitle: string;
    confirmEmailBody: string;
    confirmEmailBtn: string;
    authNote: string;
    previewLabel: string;
    previewSub: string;
    previewEmptyNote: string;
    benefitsHeading: string;
    benefits: Array<{ index: string; title: string; body: string }>;
    workflowHeading: string;
    workflowSteps: Array<{ step: string; title: string; body: string }>;
    securityHeading: string;
    securityBody: string;
    securityPoints: string[];
    footerNote: string;
    currencyLabel: string;
    languageLabel: string;
  };
  home: {
    greeting: string;
    noEntriesYet: string;
    lastEntry: string;
    shortcuts: { return: string; expense: string; purchase: string; cash: string };
    netSalesToday: string;
    netSales30d: string;
    expectedCash: string;
    expenses30d: string;
    gross: string;
    returns: string;
    entries: string;
    summaries: string;
    cashSublineDefault: string;
    lastCount: string;
    cashWord: string;
    nonCashWord: string;
    chartTitle: string;
    chartSubtitle: string;
    detailedReports: string;
    recentTitle: string;
    recentSubtitle: string;
    recentEmptyTitle: string;
    recentEmptyDesc: string;
    recentEmptyCta: string;
    alertStockTitleOne: string;
    alertStockTitleMany: string;
    alertStockDetail: string;
    alertStockAction: string;
    alertDueTitle: string;
    alertDueDetail: string;
    alertDueAction: string;
    alertCashDiffTitle: string;
    alertCashDiffDetail: string;
    alertCashDiffAction: string;
  };
  ledger: {
    title: string;
    subtitle: string;
    entriesTab: string;
    auditTab: string;
    filters: { all: string; sale: string; return: string; purchase: string; expense: string; cash: string };
    dateScopes: { all: string; today: string; d7: string; d30: string };
    cols: { date: string; type: string; detail: string; amount: string; actions: string };
    emptyTitle: string;
    emptyDesc: string;
    emptyCta: string;
    auditTitle: string;
    auditSubtitle: string;
    auditEmpty: string;
    auditActions: { create: string; update: string; delete: string };
    before: string;
    after: string;
    by: string;
    reason: string;
    typeLabels: { sale: string; return: string; purchase: string; expense: string; cash: string };
  };
  cash: {
    title: string;
    subtitle: string;
    newMovement: string;
    theoreticalBalance: string;
    theoreticalSub: string;
    lastPhysicalCount: string;
    noCountYet: string;
    recordedOn: string;
    lastVariance: string;
    varianceSub: string;
    unbrokenWarn: string;
    breakdownTitle: string;
    breakdownSub: string;
    rows: {
      opening: string;
      sales: string;
      creditRepayments: string;
      returns: string;
      purchases: string;
      expenses: string;
      withdrawals: string;
      total: string;
    };
    countTitle: string;
    countSub: string;
    countedAmountLabel: string;
    countDateLabel: string;
    noteOptional: string;
    estimatedVariance: string;
    saveCountBtn: string;
    historyTitle: string;
    historyEmpty: string;
    invalidCount: string;
  };
  stock: {
    title: string;
    subtitle: string;
    newItem: string;
    honestyBanner: string;
    trackedItems: string;
    lastCheck: string;
    noCheck: string;
    belowThreshold: string;
    checkRestock: string;
    allOk: string;
    lastCountValue: string;
    costedItemsSub: string;
    itemsTab: string;
    historyTab: string;
    filterAll: string;
    filterAlerts: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyDesc: string;
    emptyCta: string;
    lowAlert: string;
    thresholdLabel: string;
    countBtn: string;
    historyEmpty: string;
    modalCreateTitle: string;
    modalEditTitle: string;
    nameLabel: string;
    categoryLabel: string;
    unitLabel: string;
    qtyLabel: string;
    minLabel: string;
    costLabel: string;
    noteLabel: string;
    countModalTitle: string;
    prevQty: string;
    countedQtyLabel: string;
    countDateLabel: string;
    saveCountBtn: string;
  };
  reports: {
    title: string;
    comparedTo: string;
    periods: { today: string; week: string; month: string; custom: string };
    netSales: string;
    grossSales: string;
    purchasesReceived: string;
    operatingExpenses: string;
    vsPrev: string;
    noPrevBase: string;
    marginTitle: string;
    marginAvailableDesc: string;
    marginUnavailableDesc: string;
    configureBtn: string;
    adjustBtn: string;
    hideBtn: string;
    openingStock: string;
    closingStock: string;
    prefillStock: string;
    calcEstimateBtn: string;
    cogs: string;
    cogsFormula: string;
    grossMargin: string;
    grossMarginFormula: string;
    operatingResult: string;
    operatingResultFormula: string;
    chartTitle: string;
    chartSubtitle: string;
    paymentSplitTitle: string;
    paymentSplitSub: string;
    noSalesInPeriod: string;
    unallocated: string;
    expensesByCatTitle: string;
    noExpensesInPeriod: string;
    definitionsTitle: string;
    defs: Array<{ title: string; body: string }>;
  };
  settings: {
    title: string;
    subtitle: string;
    storeSection: string;
    storeName: string;
    ownerName: string;
    activity: string;
    saved: string;
    regionalSection: string;
    regionalSub: string;
    language: string;
    currency: string;
    dateFormat: string;
    timezone: string;
    categoriesSection: string;
    newCategoryPlaceholder: string;
    addBtn: string;
    accountSection: string;
    accountBody: string;
    backupNote: string;
    emailVerifiedLabel: string;
    deleteAccountBtn: string;
  };
  sheet: {
    newEntry: string;
    choosePrompt: string;
    draftRestored: string;
    purchaseNotice: string;
    returnNotice: string;
    movementType: string;
    amountTotal: string;
    amountCounted: string;
    dateLabel: string;
    keypadShow: string;
    keypadHide: string;
    theoreticalLabel: string;
    varianceLabel: string;
    splitToggle: string;
    allCashBtn: string;
    allocated: string;
    unallocated: string;
    paidAmount: string;
    remainingDue: string;
    supplierOptional: string;
    supplierPlaceholder: string;
    categoryLabel: string;
    paymentMethod: string;
    refundMethod: string;
    cashOutHint: string;
    nonCashHint: string;
    noteLabel: string;
    returnReasonLabel: string;
    notePlaceholder: string;
    editReasonLabel: string;
    editReasonPlaceholder: string;
    saveChanges: string;
    titles: Record<'sale' | 'return' | 'purchase' | 'expense' | 'cash', { add: string; edit: string }>;
    shortcuts: Record<'sale' | 'return' | 'purchase' | 'expense' | 'cash', { label: string; desc: string }>;
    errors: {
      invalidAmount: string;
      positiveBreakdown: string;
      breakdownExceeds: string;
      invalidPaid: string;
    };
  };
}

export const TRANSLATIONS: Record<Locale, Dictionary> = {
  en: {
    appName: 'Livret',
    nav: {
      home: 'Overview',
      ledger: 'Ledger',
      stock: 'Stock',
      reports: 'Reports',
      cash: 'Cash',
      settings: 'Settings',
      add: 'Add entry',
    },
    provenance: {
      recorded: 'Recorded',
      calculated: 'Calculated',
      estimated: 'Estimated',
      unavailable: 'Unavailable',
    },
    payment: {
      cash: 'Cash',
      card: 'Card',
      transfer: 'Transfer',
      credit: 'Store credit',
    },
    activity: {
      grocery: 'Grocery / Food',
      general_retail: 'General retail',
      bakery_depot: 'Bakery / Depot',
      hardware: 'Hardware',
      other: 'Other retail',
    },
    cashType: {
      opening: 'Opening float',
      deposit: 'Deposit',
      withdrawal: 'Withdrawal',
      owner_draw: 'Owner draw',
      cash_count: 'Physical count',
    },
    status: {
      synced: 'Cloud saved',
      saving: 'Saving…',
      offline: 'Offline',
      saveError: 'Save failed',
      loadingStore: 'Loading your shop…',
      initializing: 'Initializing…',
    },
    actions: {
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      confirm: 'Confirm',
      exportCsv: 'Export CSV',
      exportJson: 'Backup JSON',
      close: 'Close',
      search: 'Search…',
      clearDraft: 'Clear draft',
      newEntry: 'New entry',
      viewAll: 'View all',
      addSales: 'Add sales',
      signIn: 'Sign in',
      signOut: 'Sign out',
      deleteAccount: 'Delete account',
      back: 'Back',
    },
    welcome: {
      navFeatures: 'Overview',
      navWorkflow: 'How it works',
      navSecurity: 'Security',
      kicker: 'Daily management ledger for independent shops',
      headline: 'Know your shop’s daily numbers in under a minute.',
      subtitle:
        'A calm daily shop ledger and cashbook — not a barcode POS. Keep selling the way you already do, and record daily sales summaries, returns, purchases, expenses, cash counts, credit notes, and stocktakes in one private book.',
      emailLabel: 'Work or personal email',
      emailPlaceholder: 'you@yourshop.com',
      sendLinkBtn: 'Send secure sign-in link',
      sendingBtn: 'Sending link…',
      orDivider: 'or',
      googleBtn: 'Continue with Google',
      linkSentTitle: 'Check your inbox',
      linkSentBody: 'We sent a one-time sign-in link to',
      linkSentHint:
        'Open the link in this same browser to enter your shop automatically. On mobile, if your email app opens a different browser, simply re-enter your email when asked — or use Continue with Google.',
      resendBtn: 'Resend link',
      useDifferentEmail: 'Use a different email',
      confirmEmailTitle: 'Confirm your email to finish sign-in',
      confirmEmailBody:
        'You opened this sign-in link on a different browser or device. Re-enter the email address that requested the link to verify ownership.',
      confirmEmailBtn: 'Verify and open Livret',
      authNote:
        'No passwords to create or remember. Your verified email owns one isolated shop stored privately in Cloud Firestore.',
      previewLabel: 'Workspace structure',
      previewSub: 'New accounts start completely empty',
      previewEmptyNote:
        'No pre-filled fake sales or fictional stats. Your dashboard populates only with the figures you record.',
      benefitsHeading: 'Built for the rhythm of a real shop',
      benefits: [
        {
          index: '01',
          title: 'Daily summaries, not checkout receipts',
          body: 'Log one or several sales totals per day with optional payment splits. No barcode scanning or ticket-by-ticket entry required.',
        },
        {
          index: '02',
          title: 'Honest financial separation',
          body: 'Returns reduce net sales while staying visible separately. Merchandise purchases are never mixed into operating expenses.',
        },
        {
          index: '03',
          title: 'Cash reconciliation & periodic stocktakes',
          body: 'Compare expected cash from recorded movements against your physical count, and track manual inventory checks with low-stock thresholds.',
        },
      ],
      workflowHeading: 'Three quiet steps every day',
      workflowSteps: [
        {
          step: 'Step 1',
          title: 'Verify your email once',
          body: 'Click your secure passwordless sign-in link. Your browser remembers your authenticated session automatically.',
        },
        {
          step: 'Step 2',
          title: 'Enter the day’s totals',
          body: 'Record sales, returns, expenses, or purchases directly from your phone or desktop in seconds.',
        },
        {
          step: 'Step 3',
          title: 'Review, reconcile, export',
          body: 'Monitor periods, track edit history in the audit trail, and download clean CSV or JSON backups anytime.',
        },
      ],
      securityHeading: 'Strict single-owner data isolation',
      securityBody:
        'Every account is protected by verified Firebase Authentication and server-enforced Firestore Security Rules. Each shop record carries an immutable owner identifier so one merchant can never read or alter another merchant’s data.',
      securityPoints: [
        'Passwordless email-link verification or Google Sign-In',
        'Persistent authenticated sessions across visits',
        'Private records excluded from offline service-worker caches',
        'Full CSV/JSON export and irreversible account deletion',
      ],
      footerNote: 'Livret — Independent retail management ledger.',
      currencyLabel: 'Default currency',
      languageLabel: 'Language',
    },
    home: {
      greeting: 'Welcome',
      noEntriesYet: 'No entries recorded yet',
      lastEntry: 'Last entry',
      shortcuts: { return: 'Return', expense: 'Expense', purchase: 'Purchase', cash: 'Cash' },
      netSalesToday: 'Net sales (today)',
      netSales30d: 'Net sales (30 days)',
      expectedCash: 'Expected cash',
      expenses30d: 'Expenses (30 days)',
      gross: 'Gross',
      returns: 'Returns',
      entries: 'entries',
      summaries: 'summaries',
      cashSublineDefault: 'From recorded cash movements',
      lastCount: 'Last count',
      cashWord: 'Cash',
      nonCashWord: 'Non-cash',
      chartTitle: 'Last 14 days',
      chartSubtitle: 'Daily net sales (gross sales minus returns)',
      detailedReports: 'Open reports',
      recentTitle: 'Recent entries',
      recentSubtitle: 'Select any row to edit',
      recentEmptyTitle: 'Your ledger is clean and ready',
      recentEmptyDesc: 'Add your first daily sales summary, expense, purchase, or opening cash float to begin tracking.',
      recentEmptyCta: 'Add first entry',
      alertStockTitleOne: '1 item below alert threshold',
      alertStockTitleMany: '{count} items below alert threshold',
      alertStockDetail: '{names} (from your last periodic stocktake).',
      alertStockAction: 'Review stock',
      alertDueTitle: '{amount} remaining due to suppliers',
      alertDueDetail: 'Calculated from purchases not yet paid in full.',
      alertDueAction: 'View purchases',
      alertCashDiffTitle: 'Cash variance detected: {amount}',
      alertCashDiffDetail: 'Recorded during the count on {date}.',
      alertCashDiffAction: 'Open cash',
    },
    ledger: {
      title: 'Ledger',
      subtitle: 'All recorded entries with full edit history and audit trail.',
      entriesTab: 'Entries',
      auditTab: 'Audit history',
      filters: { all: 'All', sale: 'Sales', return: 'Returns', purchase: 'Purchases', expense: 'Expenses', cash: 'Cash' },
      dateScopes: { all: 'All dates', today: 'Today', d7: 'Last 7 days', d30: 'Last 30 days' },
      cols: { date: 'Date', type: 'Type', detail: 'Detail', amount: 'Amount', actions: 'Actions' },
      emptyTitle: 'No entries found',
      emptyDesc: 'Adjust your filters or record your first business entry to populate this ledger.',
      emptyCta: 'Add entry',
      auditTitle: 'Audit history',
      auditSubtitle: 'Every creation, edit, and deletion leaves a timestamped record with before/after values.',
      auditEmpty: 'No activity logged yet.',
      auditActions: { create: 'Created', update: 'Updated', delete: 'Deleted' },
      before: 'Before',
      after: 'After',
      by: 'By',
      reason: 'Reason',
      typeLabels: { sale: 'Sale', return: 'Return', purchase: 'Purchase', expense: 'Expense', cash: 'Cash' },
    },
    cash: {
      title: 'Cash register',
      subtitle: 'Reconcile expected drawer balance against actual physical cash counts.',
      newMovement: 'New movement',
      theoreticalBalance: 'Expected balance',
      theoreticalSub: 'Calculated solely from recorded cash movements.',
      lastPhysicalCount: 'Last physical count',
      noCountYet: 'No physical count recorded',
      recordedOn: 'Recorded on',
      lastVariance: 'Latest variance',
      varianceSub: 'Difference (actual minus expected)',
      unbrokenWarn: 'Note: {count} sales summary(ies) do not include a cash breakdown and are excluded from the expected balance.',
      breakdownTitle: 'Balance breakdown',
      breakdownSub: 'The expected balance never replaces a physical count.',
      rows: {
        opening: 'Opening float & deposits',
        sales: 'Cash sales received',
        creditRepayments: 'Customer credit repayments (cash)',
        returns: 'Cash refunds issued',
        purchases: 'Purchases & supplier payments (cash)',
        expenses: 'Operating expenses in cash',
        withdrawals: 'Withdrawals & owner draws',
        total: 'Expected balance',
      },
      countTitle: 'Record a physical count',
      countSub: 'Enter the exact cash currently in your drawer.',
      countedAmountLabel: 'Counted cash',
      countDateLabel: 'Count date',
      noteOptional: 'Note (optional)',
      estimatedVariance: 'Estimated variance',
      saveCountBtn: 'Save cash count',
      historyTitle: 'Cash movement history',
      historyEmpty: 'No cash movements recorded yet.',
      invalidCount: 'Please enter a valid counted amount (0 or higher).',
    },
    stock: {
      title: 'Periodic stock',
      subtitle: 'Optional manual inventory counts and low-stock reorder thresholds.',
      newItem: 'New item',
      honestyBanner:
        'Quantities reflect your last manual stocktake. They are not real-time because sales are recorded as daily summaries rather than item by item.',
      trackedItems: 'Tracked items',
      lastCheck: 'Last count on',
      noCheck: 'No count yet',
      belowThreshold: 'Below threshold',
      checkRestock: 'Check reorder',
      allOk: 'All items above threshold',
      lastCountValue: 'Last count valuation',
      costedItemsSub: '{costed} / {total} items with unit cost',
      itemsTab: 'Items',
      historyTab: 'Count history',
      filterAll: 'All',
      filterAlerts: 'Alerts',
      searchPlaceholder: 'Search items…',
      emptyTitle: 'No items listed yet',
      emptyDesc: 'Add your priority items to record periodic manual counts and trigger low-stock alerts.',
      emptyCta: 'Add item',
      lowAlert: 'Low stock',
      thresholdLabel: 'Threshold',
      countBtn: 'Count',
      historyEmpty: 'No stocktake counts recorded yet.',
      modalCreateTitle: 'New tracked item',
      modalEditTitle: 'Edit item',
      nameLabel: 'Item name',
      categoryLabel: 'Category',
      unitLabel: 'Unit',
      qtyLabel: 'Last counted qty',
      minLabel: 'Alert threshold',
      costLabel: 'Unit cost',
      noteLabel: 'Note (optional)',
      countModalTitle: 'Record stock count',
      prevQty: 'Previous quantity',
      countedQtyLabel: 'Counted quantity',
      countDateLabel: 'Count date',
      saveCountBtn: 'Save count',
    },
    reports: {
      title: 'Reports',
      comparedTo: 'Compared with',
      periods: { today: 'Today', week: '7 days', month: '30 days', custom: 'Custom' },
      netSales: 'Net sales',
      grossSales: 'Gross sales',
      purchasesReceived: 'Purchases received',
      operatingExpenses: 'Operating expenses',
      vsPrev: 'vs previous period',
      noPrevBase: 'No baseline in previous period',
      marginTitle: 'Gross margin & estimated operating result',
      marginAvailableDesc:
        'Estimated from the opening and closing stock values you provided. This figure is not formal tax or statutory accounting profit.',
      marginUnavailableDesc:
        'To avoid showing misleading profit figures, gross margin remains unavailable until both opening and closing stock values are entered.',
      configureBtn: 'Configure estimate',
      adjustBtn: 'Adjust values',
      hideBtn: 'Hide',
      openingStock: 'Opening stock',
      closingStock: 'Closing stock',
      prefillStock: 'Prefill from latest count',
      calcEstimateBtn: 'Calculate estimate',
      cogs: 'Cost of goods sold',
      cogsFormula: 'Opening stock + Purchases − Closing stock',
      grossMargin: 'Estimated gross margin',
      grossMarginFormula: 'Net sales − Cost of goods sold',
      operatingResult: 'Estimated operating result',
      operatingResultFormula: 'Gross margin − Recorded expenses',
      chartTitle: 'Net sales vs operating expenses',
      chartSubtitle: 'Merchandise purchases are excluded here so they are never confused with operating expenses.',
      paymentSplitTitle: 'Sales payment split',
      paymentSplitSub: 'Optional payment method breakdown of gross sales.',
      noSalesInPeriod: 'No sales recorded in this period.',
      unallocated: 'Unallocated',
      expensesByCatTitle: 'Expenses by category',
      noExpensesInPeriod: 'No expenses recorded in this period.',
      definitionsTitle: 'Indicator definitions',
      defs: [
        { title: 'Net sales (Calculated)', body: 'Total recorded sales summaries minus returns entered separately.' },
        { title: 'Purchases (Recorded)', body: 'Merchandise received. Tracked separately from expenses; only cash paid affects the drawer.' },
        { title: 'Expenses (Recorded)', body: 'Operating costs (rent, utilities, help…). Split between cash and non-cash.' },
        { title: 'Estimated result (Estimated)', body: 'Shown only when opening and closing stock values are provided. Not legal accounting.' },
      ],
    },
    settings: {
      title: 'Settings',
      subtitle: 'Shop profile, regional preferences, account access, and data exports.',
      storeSection: 'Shop & owner',
      storeName: 'Shop name',
      ownerName: 'Owner name',
      activity: 'Activity type',
      saved: 'Saved.',
      regionalSection: 'Language, currency & timezone',
      regionalSub: 'Reports and today’s date follow your shop’s configured timezone.',
      language: 'Language',
      currency: 'Currency',
      dateFormat: 'Date format',
      timezone: 'Timezone',
      categoriesSection: 'Expense categories',
      newCategoryPlaceholder: 'New category (e.g. Insurance)',
      addBtn: 'Add',
      accountSection: 'Account, persistence & exports',
      accountBody: 'Signed in privately via Cloud Firestore.',
      backupNote:
        'JSON backup (v2) exports 12 data collections (sales, returns, purchases, supplier payments, expenses, cash movements, stock items, stocktakes, period valuations, customers, credit entries, suppliers). Shop settings and audit history are excluded. CSV exports ledger rows only.',
      emailVerifiedLabel: 'Verified email',
      deleteAccountBtn: 'Delete account & data',
    },
    sheet: {
      newEntry: 'New entry',
      choosePrompt: 'Select the type of entry to add to your ledger.',
      draftRestored: 'Unsaved draft restored.',
      purchaseNotice: 'Merchandise purchases are tracked separately and never counted as operating expenses.',
      returnNotice: 'This return is deducted from net sales while remaining visible independently.',
      movementType: 'Movement type',
      amountTotal: 'Total amount',
      amountCounted: 'Counted cash',
      dateLabel: 'Date',
      keypadShow: 'Keypad',
      keypadHide: 'Hide keypad',
      theoreticalLabel: 'Expected balance',
      varianceLabel: 'Variance',
      splitToggle: 'Break down by payment method (optional)',
      allCashBtn: 'All cash',
      allocated: 'Allocated',
      unallocated: 'Unallocated',
      paidAmount: 'Amount paid',
      remainingDue: 'Balance due',
      supplierOptional: 'Supplier (optional)',
      supplierPlaceholder: 'Supplier name',
      categoryLabel: 'Category',
      paymentMethod: 'Payment method',
      refundMethod: 'Refund method',
      cashOutHint: 'Cash outflow (affects drawer)',
      nonCashHint: 'Non-cash expense',
      noteLabel: 'Note / description (optional)',
      returnReasonLabel: 'Return reason (optional)',
      notePlaceholder: 'Optional reference or note…',
      editReasonLabel: 'Reason for edit (saved in audit trail)',
      editReasonPlaceholder: 'e.g. Corrected after receipt check',
      saveChanges: 'Save changes',
      titles: {
        sale: { add: 'Add sales summary', edit: 'Edit sales summary' },
        return: { add: 'Record return', edit: 'Edit return' },
        purchase: { add: 'Add purchase', edit: 'Edit purchase' },
        expense: { add: 'Add expense', edit: 'Edit expense' },
        cash: { add: 'Cash movement', edit: 'Edit cash movement' },
      },
      shortcuts: {
        sale: { label: 'Daily sales', desc: 'Summarized total with optional payment split' },
        expense: { label: 'Expense', desc: 'Rent, utilities, transport, help (cash or non-cash)' },
        purchase: { label: 'Merchandise purchase', desc: 'Total received, amount paid, and balance due' },
        return: { label: 'Customer return', desc: 'Recorded separately from gross sales' },
        cash: { label: 'Cash movement', desc: 'Deposit, withdrawal, owner draw, or physical count' },
      },
      errors: {
        invalidAmount: 'Please enter a valid amount.',
        positiveBreakdown: 'Payment breakdown amounts must be zero or positive.',
        breakdownExceeds: 'The payment breakdown exceeds the total sales amount.',
        invalidPaid: 'Paid amount must be between 0 and the total purchase amount.',
      },
    },
  },

  fr: {
    appName: 'Livret',
    nav: {
      home: 'Accueil',
      ledger: 'Registre',
      stock: 'Stock',
      reports: 'Rapports',
      cash: 'Caisse',
      settings: 'Paramètres',
      add: 'Ajouter',
    },
    provenance: {
      recorded: 'Enregistré',
      calculated: 'Calculé',
      estimated: 'Estimé',
      unavailable: 'Indisponible',
    },
    payment: {
      cash: 'Espèces',
      card: 'Carte',
      transfer: 'Virement',
      credit: 'Crédit client',
    },
    activity: {
      grocery: 'Épicerie / Alimentation',
      general_retail: 'Commerce général',
      bakery_depot: 'Boulangerie / Dépôt',
      hardware: 'Quincaillerie',
      other: 'Autre commerce',
    },
    cashType: {
      opening: 'Fond de caisse',
      deposit: 'Dépôt',
      withdrawal: 'Retrait',
      owner_draw: 'Prélèvement gérant',
      cash_count: 'Comptage réel',
    },
    status: {
      synced: 'Cloud sauvegardé',
      saving: 'Enregistrement…',
      offline: 'Hors ligne',
      saveError: 'Échec de sauvegarde',
      loadingStore: 'Chargement de votre boutique…',
      initializing: 'Initialisation…',
    },
    actions: {
      save: 'Enregistrer',
      cancel: 'Annuler',
      delete: 'Supprimer',
      edit: 'Modifier',
      confirm: 'Confirmer',
      exportCsv: 'Exporter CSV',
      exportJson: 'Sauvegarde JSON',
      close: 'Fermer',
      search: 'Rechercher…',
      clearDraft: 'Effacer le brouillon',
      newEntry: 'Nouvelle saisie',
      viewAll: 'Tout voir',
      addSales: 'Ajouter des ventes',
      signIn: 'Se connecter',
      signOut: 'Se déconnecter',
      deleteAccount: 'Supprimer le compte',
      back: 'Retour',
    },
    welcome: {
      navFeatures: 'Aperçu',
      navWorkflow: 'Fonctionnement',
      navSecurity: 'Sécurité',
      kicker: 'Carnet de gestion quotidien pour commerçants indépendants',
      headline: 'Suivez les chiffres clés de votre boutique en moins d’une minute.',
      subtitle:
        'Un carnet de gestion et livre de caisse quotidien — pas une caisse à code-barres. Continuez à vendre comme d’habitude et notez ventes résumées, retours, achats, dépenses, caisse, crédits clients et inventaires dans un espace privé.',
      emailLabel: 'Adresse e-mail',
      emailPlaceholder: 'vous@votreboutique.com',
      sendLinkBtn: 'Envoyer un lien de connexion sécurisé',
      sendingBtn: 'Envoi du lien…',
      orDivider: 'ou',
      googleBtn: 'Continuer avec Google',
      linkSentTitle: 'Vérifiez votre boîte mail',
      linkSentBody: 'Nous avons envoyé un lien de connexion unique à',
      linkSentHint:
        'Ouvrez le lien dans ce même navigateur pour accéder automatiquement à votre boutique. Sur mobile, si votre messagerie ouvre un autre navigateur, ressaisissez simplement votre e-mail — ou utilisez Continuer avec Google.',
      resendBtn: 'Renvoyer le lien',
      useDifferentEmail: 'Utiliser un autre e-mail',
      confirmEmailTitle: 'Confirmez votre e-mail',
      confirmEmailBody:
        'Vous avez ouvert ce lien sur un autre appareil ou navigateur. Saisissez à nouveau l’adresse e-mail utilisée pour vérifier votre identité.',
      confirmEmailBtn: 'Vérifier et ouvrir Livret',
      authNote:
        'Aucun mot de passe à créer ni à retenir. Votre e-mail vérifié possède une boutique isolée dans Cloud Firestore.',
      previewLabel: 'Structure de l’espace',
      previewSub: 'Chaque nouveau compte démarre entièrement vide',
      previewEmptyNote:
        'Aucune donnée fictive pré-remplie. Votre tableau de bord affiche uniquement les chiffres que vous enregistrez.',
      benefitsHeading: 'Conçu pour le rythme d’un vrai commerce',
      benefits: [
        {
          index: '01',
          title: 'Des résumés quotidiens, pas un logiciel de caisse',
          body: 'Enregistrez un ou plusieurs totaux de ventes par jour avec ventilation optionnelle, sans saisir chaque ticket.',
        },
        {
          index: '02',
          title: 'Une séparation financière honnête',
          body: 'Les retours réduisent les ventes nettes tout en restant visibles à part. Les achats de marchandises ne sont jamais confondus avec les dépenses.',
        },
        {
          index: '03',
          title: 'Rapprochement de caisse et inventaire périodique',
          body: 'Comparez le solde espèces attendu avec votre comptage physique et suivez vos relevés de stock avec seuils d’alerte.',
        },
      ],
      workflowHeading: 'Trois étapes simples au quotidien',
      workflowSteps: [
        {
          step: 'Étape 1',
          title: 'Vérifiez votre e-mail une seule fois',
          body: 'Cliquez sur votre lien de connexion sans mot de passe. Votre session authentifiée reste mémorisée.',
        },
        {
          step: 'Étape 2',
          title: 'Saisissez vos totaux du jour',
          body: 'Enregistrez ventes, retours, dépenses ou achats depuis votre téléphone ou ordinateur en quelques secondes.',
        },
        {
          step: 'Étape 3',
          title: 'Suivez, rapprochez, exportez',
          body: 'Consultez vos périodes, l’historique des modifications et téléchargez vos exports CSV ou JSON à tout moment.',
        },
      ],
      securityHeading: 'Isolation stricte des données par propriétaire',
      securityBody:
        'Chaque compte est protégé par Firebase Authentication vérifié et des règles de sécurité Firestore côté serveur. Chaque document porte un identifiant propriétaire immuable.',
      securityPoints: [
        'Connexion sans mot de passe par lien e-mail ou Google',
        'Session authentifiée persistante d’une visite à l’autre',
        'Données privées exclues du cache hors ligne du service worker',
        'Export CSV/JSON complet et suppression irréversible du compte',
      ],
      footerNote: 'Livret — Carnet de gestion pour commerce indépendant.',
      currencyLabel: 'Devise par défaut',
      languageLabel: 'Langue',
    },
    home: {
      greeting: 'Bonjour',
      noEntriesYet: 'Aucune saisie enregistrée',
      lastEntry: 'Dernière saisie',
      shortcuts: { return: 'Retour', expense: 'Dépense', purchase: 'Achat', cash: 'Caisse' },
      netSalesToday: 'Ventes nettes (aujourd’hui)',
      netSales30d: 'Ventes nettes (30 jours)',
      expectedCash: 'Caisse attendue',
      expenses30d: 'Dépenses (30 jours)',
      gross: 'Brut',
      returns: 'Retours',
      entries: 'saisies',
      summaries: 'résumés',
      cashSublineDefault: 'Basé sur les mouvements espèces',
      lastCount: 'Dernier comptage',
      cashWord: 'Espèces',
      nonCashWord: 'Hors esp.',
      chartTitle: '14 derniers jours',
      chartSubtitle: 'Ventes nettes journalières (brut moins retours)',
      detailedReports: 'Ouvrir les rapports',
      recentTitle: 'Saisies récentes',
      recentSubtitle: 'Touchez une ligne pour modifier',
      recentEmptyTitle: 'Votre registre est propre et prêt',
      recentEmptyDesc: 'Ajoutez votre premier résumé de ventes, dépense, achat ou fond de caisse pour commencer.',
      recentEmptyCta: 'Première saisie',
      alertStockTitleOne: '1 article sous le seuil d’alerte',
      alertStockTitleMany: '{count} articles sous le seuil d’alerte',
      alertStockDetail: '{names} (d’après le dernier inventaire périodique).',
      alertStockAction: 'Vérifier le stock',
      alertDueTitle: '{amount} restant dû aux fournisseurs',
      alertDueDetail: 'Calculé sur les achats non intégralement réglés.',
      alertDueAction: 'Voir les achats',
      alertCashDiffTitle: 'Écart de caisse constaté : {amount}',
      alertCashDiffDetail: 'Lors du comptage du {date}.',
      alertCashDiffAction: 'Ouvrir la caisse',
    },
    ledger: {
      title: 'Registre',
      subtitle: 'Toutes vos écritures avec historique complet des modifications.',
      entriesTab: 'Écritures',
      auditTab: 'Historique',
      filters: { all: 'Tout', sale: 'Ventes', return: 'Retours', purchase: 'Achats', expense: 'Dépenses', cash: 'Caisse' },
      dateScopes: { all: 'Toutes dates', today: 'Aujourd’hui', d7: '7 derniers jours', d30: '30 derniers jours' },
      cols: { date: 'Date', type: 'Type', detail: 'Détail', amount: 'Montant', actions: 'Actions' },
      emptyTitle: 'Aucune écriture trouvée',
      emptyDesc: 'Modifiez vos filtres ou ajoutez votre première saisie pour alimenter le registre.',
      emptyCta: 'Ajouter une saisie',
      auditTitle: 'Historique des modifications',
      auditSubtitle: 'Chaque création, modification ou suppression laisse une trace horodatée avant/après.',
      auditEmpty: 'Aucune modification enregistrée pour l’instant.',
      auditActions: { create: 'Création', update: 'Modification', delete: 'Suppression' },
      before: 'Avant',
      after: 'Après',
      by: 'Par',
      reason: 'Motif',
      typeLabels: { sale: 'Vente', return: 'Retour', purchase: 'Achat', expense: 'Dépense', cash: 'Caisse' },
    },
    cash: {
      title: 'Caisse',
      subtitle: 'Rapprochez le solde théorique du comptage physique réel.',
      newMovement: 'Nouveau mouvement',
      theoreticalBalance: 'Solde théorique attendu',
      theoreticalSub: 'Calculé uniquement sur les mouvements espèces saisis.',
      lastPhysicalCount: 'Dernier comptage réel',
      noCountYet: 'Aucun comptage enregistré',
      recordedOn: 'Effectué le',
      lastVariance: 'Dernier écart constaté',
      varianceSub: 'Différence (réel moins théorique)',
      unbrokenWarn: 'Note : {count} résumé(s) de ventes ne précisent pas la part espèces et sont exclus du solde théorique.',
      breakdownTitle: 'Décomposition du solde attendu',
      breakdownSub: 'Le solde théorique ne remplace jamais un comptage physique.',
      rows: {
        opening: 'Fond de caisse et dépôts',
        sales: 'Ventes encaissées en espèces',
        creditRepayments: 'Remboursements crédit clients (espèces)',
        returns: 'Retours remboursés en espèces',
        purchases: 'Achats & paiements fournisseurs (espèces)',
        expenses: 'Dépenses d’exploitation en espèces',
        withdrawals: 'Retraits & prélèvements gérant',
        total: 'Solde théorique',
      },
      countTitle: 'Effectuer un comptage réel',
      countSub: 'Saisissez le montant réellement présent dans la caisse.',
      countedAmountLabel: 'Espèces comptées',
      countDateLabel: 'Date du comptage',
      noteOptional: 'Note (optionnel)',
      estimatedVariance: 'Écart estimé',
      saveCountBtn: 'Enregistrer le comptage',
      historyTitle: 'Historique des mouvements de caisse',
      historyEmpty: 'Aucun mouvement enregistré.',
      invalidCount: 'Saisissez un montant compté valide (0 ou plus).',
    },
    stock: {
      title: 'Stock périodique',
      subtitle: 'Inventaires manuels optionnels et alertes de seuil bas.',
      newItem: 'Nouvel article',
      honestyBanner:
        'Les quantités correspondent à votre dernier inventaire manuel. Elles ne sont pas temps réel car les ventes sont saisies par résumé.',
      trackedItems: 'Articles suivis',
      lastCheck: 'Dernier relevé le',
      noCheck: 'Aucun relevé',
      belowThreshold: 'Sous le seuil',
      checkRestock: 'Réassort à vérifier',
      allOk: 'Aucun seuil dépassé',
      lastCountValue: 'Valeur du dernier comptage',
      costedItemsSub: '{costed} / {total} articles avec coût unitaire',
      itemsTab: 'Articles',
      historyTab: 'Relevés',
      filterAll: 'Tous',
      filterAlerts: 'Alertes',
      searchPlaceholder: 'Rechercher un article…',
      emptyTitle: 'Aucun article enregistré',
      emptyDesc: 'Ajoutez vos articles prioritaires pour suivre leurs inventaires manuels et alertes de réassort.',
      emptyCta: 'Ajouter un article',
      lowAlert: 'Seuil bas',
      thresholdLabel: 'Seuil',
      countBtn: 'Relever',
      historyEmpty: 'Aucun relevé enregistré.',
      modalCreateTitle: 'Nouvel article suivi',
      modalEditTitle: 'Modifier l’article',
      nameLabel: 'Nom de l’article',
      categoryLabel: 'Famille',
      unitLabel: 'Unité',
      qtyLabel: 'Qté relevée',
      minLabel: 'Seuil alerte',
      costLabel: 'Coût unitaire',
      noteLabel: 'Note (optionnel)',
      countModalTitle: 'Relever le stock',
      prevQty: 'Quantité précédente',
      countedQtyLabel: 'Quantité comptée',
      countDateLabel: 'Date du relevé',
      saveCountBtn: 'Enregistrer le relevé',
    },
    reports: {
      title: 'Rapports',
      comparedTo: 'Comparé au',
      periods: { today: 'Aujourd’hui', week: '7 jours', month: '30 jours', custom: 'Personnalisé' },
      netSales: 'Ventes nettes',
      grossSales: 'Ventes brutes',
      purchasesReceived: 'Achats reçus',
      operatingExpenses: 'Dépenses d’exploitation',
      vsPrev: 'vs période précédente',
      noPrevBase: 'Pas de base sur la période précédente',
      marginTitle: 'Marge brute & résultat d’exploitation estimé',
      marginAvailableDesc:
        'Estimation calculée à partir des stocks initial et final saisis. Ne constitue pas un bénéfice comptable ou fiscal.',
      marginUnavailableDesc:
        'La marge brute reste indisponible tant que la valeur du stock initial et du stock final n’est pas renseignée.',
      configureBtn: 'Configurer l’estimation',
      adjustBtn: 'Ajuster les valeurs',
      hideBtn: 'Masquer',
      openingStock: 'Stock initial',
      closingStock: 'Stock final',
      prefillStock: 'Pré-remplir avec le dernier relevé',
      calcEstimateBtn: 'Calculer l’estimation',
      cogs: 'Coût des marchandises vendues',
      cogsFormula: 'Stock initial + Achats − Stock final',
      grossMargin: 'Marge brute estimée',
      grossMarginFormula: 'Ventes nettes − Coût des marchandises vendues',
      operatingResult: 'Résultat d’exploitation estimé',
      operatingResultFormula: 'Marge brute − Dépenses enregistrées',
      chartTitle: 'Ventes nettes vs dépenses d’exploitation',
      chartSubtitle: 'Les achats de marchandises sont exclus ici afin de ne pas les confondre avec les charges courantes.',
      paymentSplitTitle: 'Répartition des ventes',
      paymentSplitSub: 'Ventilation optionnelle des ventes brutes par mode de paiement.',
      noSalesInPeriod: 'Aucune vente enregistrée sur cette période.',
      unallocated: 'Non ventilé',
      expensesByCatTitle: 'Dépenses par catégorie',
      noExpensesInPeriod: 'Aucune dépense enregistrée sur cette période.',
      definitionsTitle: 'Définition des indicateurs',
      defs: [
        { title: 'Ventes nettes (Calculé)', body: 'Total des résumés de ventes moins les retours saisis séparément.' },
        { title: 'Achats (Enregistré)', body: 'Marchandises reçues. Suivis à part ; seule la part espèces impacte la caisse.' },
        { title: 'Dépenses (Enregistré)', body: 'Charges courantes (loyer, énergie, aide…). Séparées espèces / hors espèces.' },
        { title: 'Résultat estimé (Estimé)', body: 'Affiché uniquement si les stocks initial et final sont saisis.' },
      ],
    },
    settings: {
      title: 'Paramètres',
      subtitle: 'Boutique, préférences régionales, compte et exports.',
      storeSection: 'Boutique & propriétaire',
      storeName: 'Nom de la boutique',
      ownerName: 'Nom du propriétaire',
      activity: 'Type d’activité',
      saved: 'Enregistré.',
      regionalSection: 'Langue, devise et fuseau horaire',
      regionalSub: 'Les rapports et la date du jour suivent le fuseau horaire choisi.',
      language: 'Langue',
      currency: 'Devise',
      dateFormat: 'Format de date',
      timezone: 'Fuseau horaire',
      categoriesSection: 'Catégories de dépenses',
      newCategoryPlaceholder: 'Nouvelle catégorie (ex. Assurance)',
      addBtn: 'Ajouter',
      accountSection: 'Compte, sauvegarde et export',
      accountBody: 'Connecté en mode privé via Cloud Firestore.',
      backupNote:
        'La sauvegarde JSON (v2) inclut 12 collections (ventes, retours, achats, règlements fournisseurs, dépenses, caisse, stock, inventaires, valorisations, clients, crédits, fournisseurs). Les paramètres boutique et le journal d’audit sont exclus. Le CSV exporte uniquement le registre.',
      emailVerifiedLabel: 'E-mail vérifié',
      deleteAccountBtn: 'Supprimer mon compte',
    },
    sheet: {
      newEntry: 'Nouvelle saisie',
      choosePrompt: 'Choisissez le type d’enregistrement à ajouter à votre registre.',
      draftRestored: 'Brouillon automatique restauré.',
      purchaseNotice: 'Les achats de marchandises sont suivis séparément et jamais comptés comme dépenses d’exploitation.',
      returnNotice: 'Ce retour est déduit des ventes nettes tout en restant visible séparément.',
      movementType: 'Type de mouvement',
      amountTotal: 'Montant total',
      amountCounted: 'Espèces comptées',
      dateLabel: 'Date',
      keypadShow: 'Pavé',
      keypadHide: 'Masquer pavé',
      theoreticalLabel: 'Solde théorique',
      varianceLabel: 'Écart constaté',
      splitToggle: 'Ventiler par mode de paiement (optionnel)',
      allCashBtn: 'Tout espèces',
      allocated: 'Réparti',
      unallocated: 'Non ventilé',
      paidAmount: 'Montant payé',
      remainingDue: 'Reste à payer',
      supplierOptional: 'Fournisseur (optionnel)',
      supplierPlaceholder: 'Nom du fournisseur',
      categoryLabel: 'Catégorie',
      paymentMethod: 'Mode de paiement',
      refundMethod: 'Mode de remboursement',
      cashOutHint: 'Sortie espèces (caisse)',
      nonCashHint: 'Dépense hors espèces',
      noteLabel: 'Note / description (optionnel)',
      returnReasonLabel: 'Motif du retour (optionnel)',
      notePlaceholder: 'Référence ou note facultative…',
      editReasonLabel: 'Motif de la modification (conservé dans l’historique)',
      editReasonPlaceholder: 'Ex. Correction après vérification',
      saveChanges: 'Enregistrer la modification',
      titles: {
        sale: { add: 'Ajouter des ventes', edit: 'Modifier les ventes' },
        return: { add: 'Enregistrer un retour', edit: 'Modifier le retour' },
        purchase: { add: 'Ajouter un achat', edit: 'Modifier l’achat' },
        expense: { add: 'Ajouter une dépense', edit: 'Modifier la dépense' },
        cash: { add: 'Mouvement de caisse', edit: 'Modifier le mouvement' },
      },
      shortcuts: {
        sale: { label: 'Ventes du jour', desc: 'Montant total résumé, ventilation optionnelle' },
        expense: { label: 'Dépense', desc: 'Loyer, énergie, transport, aide (espèces ou non)' },
        purchase: { label: 'Achat marchandise', desc: 'Total reçu, montant payé et reste dû' },
        return: { label: 'Retour client', desc: 'Enregistré séparément des ventes brutes' },
        cash: { label: 'Mouvement de caisse', desc: 'Dépôt, retrait, prélèvement ou comptage réel' },
      },
      errors: {
        invalidAmount: 'Veuillez saisir un montant valide.',
        positiveBreakdown: 'Les montants de répartition doivent être positifs.',
        breakdownExceeds: 'La somme de la répartition dépasse le montant total des ventes.',
        invalidPaid: 'Le montant payé doit être compris entre 0 et le total de l’achat.',
      },
    },
  },

  it: {
    appName: 'Livret',
    nav: {
      home: 'Panoramica',
      ledger: 'Registro',
      stock: 'Scorte',
      reports: 'Report',
      cash: 'Cassa',
      settings: 'Impostazioni',
      add: 'Aggiungi',
    },
    provenance: {
      recorded: 'Registrato',
      calculated: 'Calcolato',
      estimated: 'Stimato',
      unavailable: 'Non disponibile',
    },
    payment: {
      cash: 'Contanti',
      card: 'Carta',
      transfer: 'Bonifico',
      credit: 'Credito cliente',
    },
    activity: {
      grocery: 'Alimentari / Negozio',
      general_retail: 'Commercio generale',
      bakery_depot: 'Panetteria / Deposito',
      hardware: 'Ferramenta',
      other: 'Altra attività',
    },
    cashType: {
      opening: 'Fondo cassa',
      deposit: 'Versamento',
      withdrawal: 'Prelievo',
      owner_draw: 'Prelievo titolare',
      cash_count: 'Conteggio reale',
    },
    status: {
      synced: 'Salvato nel cloud',
      saving: 'Salvataggio…',
      offline: 'Offline',
      saveError: 'Errore di salvataggio',
      loadingStore: 'Caricamento negozio…',
      initializing: 'Inizializzazione…',
    },
    actions: {
      save: 'Salva',
      cancel: 'Annulla',
      delete: 'Elimina',
      edit: 'Modifica',
      confirm: 'Conferma',
      exportCsv: 'Esporta CSV',
      exportJson: 'Backup JSON',
      close: 'Chiudi',
      search: 'Cerca…',
      clearDraft: 'Cancella bozza',
      newEntry: 'Nuova voce',
      viewAll: 'Vedi tutto',
      addSales: 'Aggiungi vendite',
      signIn: 'Accedi',
      signOut: 'Esci',
      deleteAccount: 'Elimina account',
      back: 'Indietro',
    },
    welcome: {
      navFeatures: 'Panoramica',
      navWorkflow: 'Come funziona',
      navSecurity: 'Sicurezza',
      kicker: 'Registro quotidiano per negozi indipendenti',
      headline: 'Conosci i numeri del tuo negozio in meno di un minuto.',
      subtitle:
        'Un registro quotidiano e libro di cassa per negozi — non un POS a codice a barre. Continua a vendere come già fai e registra vendite riassunte, resi, acquisti, spese, cassa, crediti clienti e inventari in un unico registro riservato.',
      emailLabel: 'Indirizzo e-mail',
      emailPlaceholder: 'tu@tuonegozio.it',
      sendLinkBtn: 'Invia link di accesso sicuro',
      sendingBtn: 'Invio in corso…',
      orDivider: 'oppure',
      googleBtn: 'Continua con Google',
      linkSentTitle: 'Controlla la tua casella e-mail',
      linkSentBody: 'Abbiamo inviato un link di accesso monouso a',
      linkSentHint:
        'Apri il link in questo stesso browser per entrare automaticamente. Su mobile, se l’app e-mail apre un altro browser, reinserisci la tua e-mail quando richiesto — oppure usa Continua con Google.',
      resendBtn: 'Invia di nuovo',
      useDifferentEmail: 'Usa un’altra e-mail',
      confirmEmailTitle: 'Conferma la tua e-mail',
      confirmEmailBody:
        'Hai aperto questo link su un altro browser o dispositivo. Inserisci di nuovo l’indirizzo e-mail richiesto per verificare la titolarità.',
      confirmEmailBtn: 'Verifica e apri Livret',
      authNote:
        'Nessuna password da creare o ricordare. La tua e-mail verificata gestisce un negozio isolato in Cloud Firestore.',
      previewLabel: 'Struttura dello spazio',
      previewSub: 'Ogni nuovo account parte completamente vuoto',
      previewEmptyNote:
        'Nessuna vendita finta o dato di esempio precaricato. La dashboard mostra solo i dati che registri tu.',
      benefitsHeading: 'Pensato per il ritmo di un vero negozio',
      benefits: [
        {
          index: '01',
          title: 'Riepiloghi giornalieri, non scontrini singoli',
          body: 'Registra uno o più totali di vendita al giorno con ripartizione opzionale dei pagamenti, senza scansioni.',
        },
        {
          index: '02',
          title: 'Separazione finanziaria trasparente',
          body: 'I resi riducono le vendite nette restando visibili a parte. Gli acquisti merce non sono mai confusi con le spese operative.',
        },
        {
          index: '03',
          title: 'Riconciliazione cassa e inventario periodico',
          body: 'Confronta il saldo contanti atteso con il conteggio fisico e monitora le scorte manuali con soglie minime.',
        },
      ],
      workflowHeading: 'Tre semplici passaggi ogni giorno',
      workflowSteps: [
        {
          step: 'Passo 1',
          title: 'Verifica la tua e-mail una volta',
          body: 'Apri il link di accesso senza password. Il browser mantiene la sessione autenticata automaticamente.',
        },
        {
          step: 'Passo 2',
          title: 'Inserisci i totali della giornata',
          body: 'Registra vendite, resi, spese o acquisti da telefono o computer in pochi secondi.',
        },
        {
          step: 'Passo 3',
          title: 'Controlla, riconcilia, esporta',
          body: 'Analizza i periodi, verifica la cronologia modifiche e scarica backup CSV o JSON quando vuoi.',
        },
      ],
      securityHeading: 'Isolamento rigoroso dei dati per proprietario',
      securityBody:
        'Ogni account è protetto da Firebase Authentication verificata e regole di sicurezza Firestore lato server. Ogni documento riporta un identificativo proprietario immutabile.',
      securityPoints: [
        'Accesso senza password tramite link e-mail o Google',
        'Sessione autenticata persistente tra le visite',
        'Dati privati esclusi dalla cache offline del service worker',
        'Esportazione CSV/JSON completa ed eliminazione irreversibile dell’account',
      ],
      footerNote: 'Livret — Registro di gestione per negozi indipendenti.',
      currencyLabel: 'Valuta predefinita',
      languageLabel: 'Lingua',
    },
    home: {
      greeting: 'Benvenuto',
      noEntriesYet: 'Nessuna registrazione presente',
      lastEntry: 'Ultima voce',
      shortcuts: { return: 'Reso', expense: 'Spesa', purchase: 'Acquisto', cash: 'Cassa' },
      netSalesToday: 'Vendite nette (oggi)',
      netSales30d: 'Vendite nette (30 giorni)',
      expectedCash: 'Cassa attesa',
      expenses30d: 'Spese (30 giorni)',
      gross: 'Lordo',
      returns: 'Resi',
      entries: 'voci',
      summaries: 'riepiloghi',
      cashSublineDefault: 'Dai movimenti in contanti',
      lastCount: 'Ultimo conteggio',
      cashWord: 'Contanti',
      nonCashWord: 'Non cont.',
      chartTitle: 'Ultimi 14 giorni',
      chartSubtitle: 'Vendite nette giornaliere (lordo meno resi)',
      detailedReports: 'Apri report',
      recentTitle: 'Voci recenti',
      recentSubtitle: 'Tocca una riga per modificare',
      recentEmptyTitle: 'Il tuo registro è pulito e pronto',
      recentEmptyDesc: 'Aggiungi il primo riepilogo vendite, una spesa, un acquisto o il fondo cassa iniziale.',
      recentEmptyCta: 'Prima registrazione',
      alertStockTitleOne: '1 articolo sotto soglia minima',
      alertStockTitleMany: '{count} articoli sotto soglia minima',
      alertStockDetail: '{names} (dall’ultimo inventario periodico).',
      alertStockAction: 'Controlla scorte',
      alertDueTitle: '{amount} ancora dovuto ai fornitori',
      alertDueDetail: 'Calcolato sugli acquisti non ancora saldati.',
      alertDueAction: 'Vedi acquisti',
      alertCashDiffTitle: 'Differenza di cassa rilevata: {amount}',
      alertCashDiffDetail: 'Registrata durante il conteggio del {date}.',
      alertCashDiffAction: 'Apri cassa',
    },
    ledger: {
      title: 'Registro',
      subtitle: 'Tutte le registrazioni con cronologia completa delle modifiche.',
      entriesTab: 'Voci',
      auditTab: 'Cronologia',
      filters: { all: 'Tutto', sale: 'Vendite', return: 'Resi', purchase: 'Acquisti', expense: 'Spese', cash: 'Cassa' },
      dateScopes: { all: 'Tutte le date', today: 'Oggi', d7: 'Ultimi 7 giorni', d30: 'Ultimi 30 giorni' },
      cols: { date: 'Data', type: 'Tipo', detail: 'Dettaglio', amount: 'Importo', actions: 'Azioni' },
      emptyTitle: 'Nessuna voce trovata',
      emptyDesc: 'Modifica i filtri o registra la prima operazione per alimentare il registro.',
      emptyCta: 'Aggiungi voce',
      auditTitle: 'Cronologia modifiche',
      auditSubtitle: 'Ogni creazione, modifica o eliminazione lascia traccia con valori prima e dopo.',
      auditEmpty: 'Nessuna modifica registrata finora.',
      auditActions: { create: 'Creazione', update: 'Modifica', delete: 'Eliminazione' },
      before: 'Prima',
      after: 'Dopo',
      by: 'Da',
      reason: 'Motivo',
      typeLabels: { sale: 'Vendita', return: 'Reso', purchase: 'Acquisto', expense: 'Spesa', cash: 'Cassa' },
    },
    cash: {
      title: 'Cassa',
      subtitle: 'Confronta il saldo teorico con il conteggio fisico reale.',
      newMovement: 'Nuovo movimento',
      theoreticalBalance: 'Saldo teorico atteso',
      theoreticalSub: 'Calcolato solo dai movimenti in contanti registrati.',
      lastPhysicalCount: 'Ultimo conteggio reale',
      noCountYet: 'Nessun conteggio registrato',
      recordedOn: 'Effettuato il',
      lastVariance: 'Ultima differenza',
      varianceSub: 'Differenza (reale meno teorico)',
      unbrokenWarn: 'Nota: {count} riepilogo/i vendite non specificano i contanti e sono esclusi dal saldo teorico.',
      breakdownTitle: 'Dettaglio saldo atteso',
      breakdownSub: 'Il saldo teorico non sostituisce mai un conteggio fisico.',
      rows: {
        opening: 'Fondo cassa e versamenti',
        sales: 'Vendite incassate in contanti',
        creditRepayments: 'Rimborsi credito clienti (contanti)',
        returns: 'Resi rimborsati in contanti',
        purchases: 'Acquisti e pagamenti fornitori (contanti)',
        expenses: 'Spese operative in contanti',
        withdrawals: 'Prelievi e ritiri titolare',
        total: 'Saldo teorico',
      },
      countTitle: 'Registra conteggio fisico',
      countSub: 'Inserisci i contanti effettivamente presenti in cassa.',
      countedAmountLabel: 'Contanti contati',
      countDateLabel: 'Data conteggio',
      noteOptional: 'Nota (opzionale)',
      estimatedVariance: 'Differenza stimata',
      saveCountBtn: 'Salva conteggio',
      historyTitle: 'Storico movimenti di cassa',
      historyEmpty: 'Nessun movimento registrato.',
      invalidCount: 'Inserisci un importo valido (0 o superiore).',
    },
    stock: {
      title: 'Scorte periodiche',
      subtitle: 'Inventari manuali opzionali e soglie di riordino.',
      newItem: 'Nuovo articolo',
      honestyBanner:
        'Le quantità riflettono l’ultimo inventario manuale. Non sono in tempo reale perché le vendite vengono registrate come riepiloghi.',
      trackedItems: 'Articoli seguiti',
      lastCheck: 'Ultimo rilevamento',
      noCheck: 'Nessun rilevamento',
      belowThreshold: 'Sotto soglia',
      checkRestock: 'Riordino da verificare',
      allOk: 'Tutte le soglie rispettate',
      lastCountValue: 'Valore ultimo conteggio',
      costedItemsSub: '{costed} / {total} articoli con costo unitario',
      itemsTab: 'Articoli',
      historyTab: 'Rilevamenti',
      filterAll: 'Tutti',
      filterAlerts: 'Avvisi',
      searchPlaceholder: 'Cerca articolo…',
      emptyTitle: 'Nessun articolo presente',
      emptyDesc: 'Aggiungi gli articoli principali per tracciare conteggi manuali e avvisi di scorta bassa.',
      emptyCta: 'Aggiungi articolo',
      lowAlert: 'Scorta bassa',
      thresholdLabel: 'Soglia',
      countBtn: 'Rileva',
      historyEmpty: 'Nessun rilevamento registrato.',
      modalCreateTitle: 'Nuovo articolo',
      modalEditTitle: 'Modifica articolo',
      nameLabel: 'Nome articolo',
      categoryLabel: 'Categoria',
      unitLabel: 'Unità',
      qtyLabel: 'Qtà rilevata',
      minLabel: 'Soglia avviso',
      costLabel: 'Costo unitario',
      noteLabel: 'Nota (opzionale)',
      countModalTitle: 'Rileva scorta',
      prevQty: 'Quantità precedente',
      countedQtyLabel: 'Quantità contata',
      countDateLabel: 'Data rilevamento',
      saveCountBtn: 'Salva rilevamento',
    },
    reports: {
      title: 'Report',
      comparedTo: 'Confrontato con',
      periods: { today: 'Oggi', week: '7 giorni', month: '30 giorni', custom: 'Personalizzato' },
      netSales: 'Vendite nette',
      grossSales: 'Vendite lorde',
      purchasesReceived: 'Acquisti ricevuti',
      operatingExpenses: 'Spese operative',
      vsPrev: 'vs periodo precedente',
      noPrevBase: 'Nessuna base nel periodo precedente',
      marginTitle: 'Margine lordo e risultato operativo stimato',
      marginAvailableDesc:
        'Stima calcolata dai valori di magazzino iniziale e finale inseriti. Non costituisce utile contabile o fiscale.',
      marginUnavailableDesc:
        'Il margine lordo resta non disponibile finché non vengono inseriti i valori di scorta iniziale e finale.',
      configureBtn: 'Configura stima',
      adjustBtn: 'Modifica valori',
      hideBtn: 'Nascondi',
      openingStock: 'Scorta iniziale',
      closingStock: 'Scorta finale',
      prefillStock: 'Usa ultimo conteggio',
      calcEstimateBtn: 'Calcola stima',
      cogs: 'Costo del venduto',
      cogsFormula: 'Scorta iniziale + Acquisti − Scorta finale',
      grossMargin: 'Margine lordo stimato',
      grossMarginFormula: 'Vendite nette − Costo del venduto',
      operatingResult: 'Risultato operativo stimato',
      operatingResultFormula: 'Margine lordo − Spese registrate',
      chartTitle: 'Vendite nette vs spese operative',
      chartSubtitle: 'Gli acquisti merce sono esclusi per non confonderli con le spese operative.',
      paymentSplitTitle: 'Ripartizione pagamenti',
      paymentSplitSub: 'Suddivisione opzionale delle vendite lorde per metodo.',
      noSalesInPeriod: 'Nessuna vendita in questo periodo.',
      unallocated: 'Non ripartito',
      expensesByCatTitle: 'Spese per categoria',
      noExpensesInPeriod: 'Nessuna spesa in questo periodo.',
      definitionsTitle: 'Definizione degli indicatori',
      defs: [
        { title: 'Vendite nette (Calcolato)', body: 'Totale vendite registrate meno i resi inseriti separatamente.' },
        { title: 'Acquisti (Registrato)', body: 'Merce ricevuta. Tracciati a parte; solo i contanti incidono sulla cassa.' },
        { title: 'Spese (Registrato)', body: 'Costi operativi (affitto, utenze, aiuto…). Contanti e non contanti separati.' },
        { title: 'Risultato stimato (Stimato)', body: 'Mostrato solo se sono inseriti i valori di scorta iniziale e finale.' },
      ],
    },
    settings: {
      title: 'Impostazioni',
      subtitle: 'Negozio, preferenze regionali, account ed esportazioni.',
      storeSection: 'Negozio e titolare',
      storeName: 'Nome negozio',
      ownerName: 'Nome titolare',
      activity: 'Tipo di attività',
      saved: 'Salvato.',
      regionalSection: 'Lingua, valuta e fuso orario',
      regionalSub: 'Report e data odierna seguono il fuso orario impostato.',
      language: 'Lingua',
      currency: 'Valuta',
      dateFormat: 'Formato data',
      timezone: 'Fuso orario',
      categoriesSection: 'Categorie di spesa',
      newCategoryPlaceholder: 'Nuova categoria (es. Assicurazione)',
      addBtn: 'Aggiungi',
      accountSection: 'Account, salvataggio ed export',
      accountBody: 'Connesso in modalità privata tramite Cloud Firestore.',
      backupNote:
        'Il backup JSON (v2) include 12 raccolte (vendite, resi, acquisti, pagamenti fornitori, spese, cassa, stock, inventari, valutazioni, clienti, crediti, fornitori). Impostazioni negozio e cronologia audit sono escluse. Il CSV esporta solo il registro.',
      emailVerifiedLabel: 'E-mail verificata',
      deleteAccountBtn: 'Elimina account e dati',
    },
    sheet: {
      newEntry: 'Nuova voce',
      choosePrompt: 'Scegli il tipo di registrazione da aggiungere al registro.',
      draftRestored: 'Bozza automatica ripristinata.',
      purchaseNotice: 'Gli acquisti merce sono tracciati separatamente e mai conteggiati come spese operative.',
      returnNotice: 'Questo reso viene detratto dalle vendite nette restando visibile a parte.',
      movementType: 'Tipo movimento',
      amountTotal: 'Importo totale',
      amountCounted: 'Contanti contati',
      dateLabel: 'Data',
      keypadShow: 'Tastierino',
      keypadHide: 'Nascondi tastierino',
      theoreticalLabel: 'Saldo teorico',
      varianceLabel: 'Differenza',
      splitToggle: 'Ripartisci per metodo di pagamento (opzionale)',
      allCashBtn: 'Tutto contanti',
      allocated: 'Ripartito',
      unallocated: 'Non ripartito',
      paidAmount: 'Importo pagato',
      remainingDue: 'Residuo dovuto',
      supplierOptional: 'Fornitore (opzionale)',
      supplierPlaceholder: 'Nome fornitore',
      categoryLabel: 'Categoria',
      paymentMethod: 'Metodo di pagamento',
      refundMethod: 'Metodo di rimborso',
      cashOutHint: 'Uscita contanti (cassa)',
      nonCashHint: 'Spesa non in contanti',
      noteLabel: 'Nota / descrizione (opzionale)',
      returnReasonLabel: 'Motivo del reso (opzionale)',
      notePlaceholder: 'Riferimento o nota facoltativa…',
      editReasonLabel: 'Motivo della modifica (salvato in cronologia)',
      editReasonPlaceholder: 'Es. Correzione dopo verifica',
      saveChanges: 'Salva modifiche',
      titles: {
        sale: { add: 'Aggiungi vendite', edit: 'Modifica vendite' },
        return: { add: 'Registra reso', edit: 'Modifica reso' },
        purchase: { add: 'Aggiungi acquisto', edit: 'Modifica acquisto' },
        expense: { add: 'Aggiungi spesa', edit: 'Modifica spesa' },
        cash: { add: 'Movimento cassa', edit: 'Modifica movimento' },
      },
      shortcuts: {
        sale: { label: 'Vendite del giorno', desc: 'Totale riassunto con ripartizione opzionale' },
        expense: { label: 'Spesa', desc: 'Affitto, utenze, trasporti, aiuto (contanti o non)' },
        purchase: { label: 'Acquisto merce', desc: 'Totale ricevuto, pagato e residuo dovuto' },
        return: { label: 'Reso cliente', desc: 'Registrato separatamente dalle vendite lorde' },
        cash: { label: 'Movimento cassa', desc: 'Versamento, prelievo, ritiro o conteggio reale' },
      },
      errors: {
        invalidAmount: 'Inserisci un importo valido.',
        positiveBreakdown: 'Gli importi di ripartizione devono essere positivi.',
        breakdownExceeds: 'La somma ripartita supera il totale delle vendite.',
        invalidPaid: 'L’importo pagato deve essere compreso tra 0 e il totale.',
      },
    },
  },

  ar: {
    appName: 'Livret',
    nav: {
      home: 'الرئيسية',
      ledger: 'السجل',
      stock: 'المخزون',
      reports: 'التقارير',
      cash: 'الصندوق',
      settings: 'الإعدادات',
      add: 'إضافة عملية',
    },
    provenance: {
      recorded: 'مسجّل',
      calculated: 'محسوب',
      estimated: 'تقديري',
      unavailable: 'غير متاح',
    },
    payment: {
      cash: 'نقداً',
      card: 'بطاقة',
      transfer: 'تحويل بنكي',
      credit: 'آجل للزبون',
    },
    activity: {
      grocery: 'بقالة / مواد غذائية',
      general_retail: 'تجارة عامة',
      bakery_depot: 'مخبزة / مستودع',
      hardware: 'لوازم البناء والأدوات',
      other: 'تجارة أخرى',
    },
    cashType: {
      opening: 'رصيد افتتاحي',
      deposit: 'إيداع',
      withdrawal: 'سحب',
      owner_draw: 'مسحوبات المالك',
      cash_count: 'جرد فعلي',
    },
    status: {
      synced: 'تم الحفظ سحابياً',
      saving: 'جارٍ الحفظ…',
      offline: 'دون اتصال',
      saveError: 'فشل الحفظ',
      loadingStore: 'جارٍ تحميل متجرك…',
      initializing: 'جارٍ التهيئة…',
    },
    actions: {
      save: 'حفظ',
      cancel: 'إلغاء',
      delete: 'حذف',
      edit: 'تعديل',
      confirm: 'تأكيد',
      exportCsv: 'تصدير CSV',
      exportJson: 'نسخة احتياطية JSON',
      close: 'إغلاق',
      search: 'بحث…',
      clearDraft: 'مسح المسودة',
      newEntry: 'عملية جديدة',
      viewAll: 'عرض الكل',
      addSales: 'إضافة مبيعات',
      signIn: 'تسجيل الدخول',
      signOut: 'تسجيل الخروج',
      deleteAccount: 'حذف الحساب',
      back: 'رجوع',
    },
    welcome: {
      navFeatures: 'نظرة عامة',
      navWorkflow: 'طريقة العمل',
      navSecurity: 'الأمان',
      kicker: 'دفتر التسيير اليومي للتجار المستقلين',
      headline: 'تعرّف على أرقام متجرك اليومية في أقل من دقيقة.',
      subtitle:
        'دفتر تسيير يومي وكتاب صندوق هادئ — وليس نظام كاشير بالباركود. استمر في البيع كما اعتدت، وسجّل ملخصات المبيعات اليومية والمرتجعات والمشتريات والمصاريف وجرد الصندوق والديون والمخزون في سجل واحد خاص بك.',
      emailLabel: 'البريد الإلكتروني',
      emailPlaceholder: 'you@yourshop.com',
      sendLinkBtn: 'إرسال رابط دخول آمن',
      sendingBtn: 'جارٍ إرسال الرابط…',
      orDivider: 'أو',
      googleBtn: 'المتابعة باستخدام Google',
      linkSentTitle: 'تحقّق من بريدك الإلكتروني',
      linkSentBody: 'أرسلنا رابط دخول صالحاً لمرة واحدة إلى',
      linkSentHint:
        'افتح الرابط في نفس هذا المتصفح للدخول تلقائياً إلى متجرك. على الهاتف، إذا فتح تطبيق البريد متصفحاً آخر، يكفي إعادة إدخال بريدك عند الطلب — أو استخدام المتابعة عبر Google.',
      resendBtn: 'إعادة إرسال الرابط',
      useDifferentEmail: 'استخدام بريد إلكتروني آخر',
      confirmEmailTitle: 'أكّد بريدك الإلكتروني لإتمام الدخول',
      confirmEmailBody:
        'فتحت هذا الرابط على متصفح أو جهاز مختلف. أعد إدخال عنوان البريد الإلكتروني الذي طلب الرابط للتحقق من ملكيته.',
      confirmEmailBtn: 'تحقّق وافتح Livret',
      authNote:
        'دون الحاجة إلى إنشاء كلمة مرور أو تذكّرها. يمنحك بريدك الإلكتروني المؤكّد متجراً مستقلاً ومحفوظاً بخصوصية في Cloud Firestore.',
      previewLabel: 'بنية مساحة العمل',
      previewSub: 'كل حساب جديد يبدأ فارغاً تماماً',
      previewEmptyNote:
        'لا توجد مبيعات وهمية أو إحصاءات جاهزة. تعرض لوحة التحكم فقط الأرقام التي تسجّلها بنفسك.',
      benefitsHeading: 'مصمّم على إيقاع المتجر الحقيقي',
      benefits: [
        {
          index: '01',
          title: 'ملخصات يومية وليست فواتير فردية',
          body: 'سجّل إجمالي مبيعات واحد أو أكثر يومياً مع تقسيم اختياري حسب طريقة الدفع، دون مسح الباركود أو إدخال كل تذكرة على حدة.',
        },
        {
          index: '02',
          title: 'فصل مالي واضح وصادق',
          body: 'المرتجعات تخفّض صافي المبيعات مع بقائها ظاهرة بشكل منفصل. ومشتريات البضائع لا تُخلط أبداً مع المصاريف الجارية.',
        },
        {
          index: '03',
          title: 'مطابقة الصندوق والجرد الدوري',
          body: 'قارن الرصيد النقدي المتوقع من العمليات المسجّلة بالجرد الفعلي للصندوق، وتابع جرد المخزون اليدوي مع عتبات التنبيه.',
        },
      ],
      workflowHeading: 'ثلاث خطوات بسيطة كل يوم',
      workflowSteps: [
        {
          step: 'الخطوة 1',
          title: 'أكّد بريدك الإلكتروني مرة واحدة',
          body: 'اضغط على رابط الدخول الآمن دون كلمة مرور، وسيحتفظ المتصفح بجلستك تلقائياً.',
        },
        {
          step: 'الخطوة 2',
          title: 'أدخل مجاميع اليوم',
          body: 'سجّل المبيعات أو المرتجعات أو المصاريف أو المشتريات من هاتفك أو حاسوبك في ثوانٍ.',
        },
        {
          step: 'الخطوة 3',
          title: 'تابع وطابق وصدّر بياناتك',
          body: 'راجع الفترات وسجل التعديلات، وحمّل نسخاً احتياطية نظيفة بصيغة CSV أو JSON في أي وقت.',
        },
      ],
      securityHeading: 'عزل تام للبيانات لكل مالك متجر',
      securityBody:
        'كل حساب محمي بمصادقة Firebase الموثّقة وقواعد أمان Firestore المفروضة من الخادم. يحمل كل سجل معرف مالك ثابتاً يمنع أي تاجر آخر من قراءة بياناتك أو تعديلها.',
      securityPoints: [
        'دخول دون كلمة مرور عبر رابط البريد الإلكتروني أو Google',
        'جلسة موثّقة مستمرة بين الزيارات',
        'استثناء البيانات الخاصة من ذاكرة التخزين المؤقت دون اتصال',
        'تصدير كامل بصيغتي CSV و JSON وحذف نهائي للحساب عند الرغبة',
      ],
      footerNote: 'Livret — دفتر التسيير اليومي للتجارة المستقلة.',
      currencyLabel: 'العملة الافتراضية',
      languageLabel: 'اللغة',
    },
    home: {
      greeting: 'مرحباً',
      noEntriesYet: 'لا توجد عمليات مسجّلة بعد',
      lastEntry: 'آخر عملية',
      shortcuts: { return: 'مرتجع', expense: 'مصروف', purchase: 'شراء', cash: 'صندوق' },
      netSalesToday: 'صافي المبيعات (اليوم)',
      netSales30d: 'صافي المبيعات (30 يوماً)',
      expectedCash: 'النقد المتوقع',
      expenses30d: 'المصاريف (30 يوماً)',
      gross: 'الإجمالي',
      returns: 'المرتجعات',
      entries: 'عمليات',
      summaries: 'ملخصات',
      cashSublineDefault: 'بناءً على الحركات النقدية المسجّلة',
      lastCount: 'آخر جرد',
      cashWord: 'نقداً',
      nonCashWord: 'غير نقدي',
      chartTitle: 'آخر 14 يوماً',
      chartSubtitle: 'صافي المبيعات اليومية (الإجمالي ناقص المرتجعات)',
      detailedReports: 'فتح التقارير',
      recentTitle: 'أحدث العمليات',
      recentSubtitle: 'اختر أي سطر للتعديل',
      recentEmptyTitle: 'سجلك نظيف وجاهز للبدء',
      recentEmptyDesc: 'أضف أول ملخص مبيعات يومي أو مصروف أو شراء أو رصيد افتتاحي للصندوق لبدء التتبع.',
      recentEmptyCta: 'إضافة أول عملية',
      alertStockTitleOne: 'منتج واحد تحت عتبة التنبيه',
      alertStockTitleMany: '{count} منتجات تحت عتبة التنبيه',
      alertStockDetail: '{names} (من آخر جرد دوري للمخزون).',
      alertStockAction: 'مراجعة المخزون',
      alertDueTitle: '{amount} متبقٍ مستحق للموردين',
      alertDueDetail: 'محسوب من المشتريات التي لم تُسدَّد بالكامل بعد.',
      alertDueAction: 'عرض المشتريات',
      alertCashDiffTitle: 'تم رصد فرق في الصندوق: {amount}',
      alertCashDiffDetail: 'مسجّل أثناء جرد يوم {date}.',
      alertCashDiffAction: 'فتح الصندوق',
    },
    ledger: {
      title: 'السجل',
      subtitle: 'جميع العمليات المسجّلة مع التاريخ الكامل للتعديلات وسجل التدقيق.',
      entriesTab: 'العمليات',
      auditTab: 'سجل التعديلات',
      filters: { all: 'الكل', sale: 'المبيعات', return: 'المرتجعات', purchase: 'المشتريات', expense: 'المصاريف', cash: 'الصندوق' },
      dateScopes: { all: 'كل التواريخ', today: 'اليوم', d7: 'آخر 7 أيام', d30: 'آخر 30 يوماً' },
      cols: { date: 'التاريخ', type: 'النوع', detail: 'التفاصيل', amount: 'المبلغ', actions: 'إجراءات' },
      emptyTitle: 'لم يتم العثور على عمليات',
      emptyDesc: 'عدّل عوامل التصفية أو سجّل أول عملية لملء هذا السجل.',
      emptyCta: 'إضافة عملية',
      auditTitle: 'سجل التعديلات',
      auditSubtitle: 'كل إضافة أو تعديل أو حذف يترك أثراً مؤرخاً بالقيم قبل وبعد التغيير.',
      auditEmpty: 'لا توجد أي تعديلات مسجّلة حتى الآن.',
      auditActions: { create: 'إضافة', update: 'تعديل', delete: 'حذف' },
      before: 'قبل',
      after: 'بعد',
      by: 'بواسطة',
      reason: 'السبب',
      typeLabels: { sale: 'مبيعات', return: 'مرتجع', purchase: 'شراء', expense: 'مصروف', cash: 'صندوق' },
    },
    cash: {
      title: 'الصندوق',
      subtitle: 'طابق الرصيد المتوقع نظرياً مع الجرد الفعلي للنقد الموجود في الصندوق.',
      newMovement: 'حركة جديدة',
      theoreticalBalance: 'الرصيد المتوقع',
      theoreticalSub: 'محسوب فقط من الحركات النقدية المسجّلة.',
      lastPhysicalCount: 'آخر جرد فعلي',
      noCountYet: 'لم يُسجَّل أي جرد فعلي بعد',
      recordedOn: 'سُجّل في',
      lastVariance: 'آخر فرق مسجّل',
      varianceSub: 'الفرق (الفعلي ناقص المتوقع)',
      unbrokenWarn: 'ملاحظة: {count} ملخص مبيعات لا يتضمن تقسيم الدفع النقدي، ولذلك استُبعد من الرصيد المتوقع.',
      breakdownTitle: 'تفاصيل الرصيد المتوقع',
      breakdownSub: 'الرصيد المتوقع لا يُغني أبداً عن الجرد الفعلي للصندوق.',
      rows: {
        opening: 'الرصيد الافتتاحي والإيداعات',
        sales: 'المبيعات المقبوضة نقداً',
        creditRepayments: 'تحصيل ديون الزبائن (نقداً)',
        returns: 'المرتجعات المستردة نقداً',
        purchases: 'المشتريات وأداءات الموردين (نقداً)',
        expenses: 'المصاريف الجارية نقداً',
        withdrawals: 'السحوبات ومسحوبات المالك',
        total: 'الرصيد المتوقع',
      },
      countTitle: 'تسجيل جرد فعلي',
      countSub: 'أدخل المبلغ النقدي الموجود فعلياً في الصندوق الآن.',
      countedAmountLabel: 'المبلغ المحسوب',
      countDateLabel: 'تاريخ الجرد',
      noteOptional: 'ملاحظة (اختياري)',
      estimatedVariance: 'الفرق التقديري',
      saveCountBtn: 'حفظ جرد الصندوق',
      historyTitle: 'سجل حركات الصندوق',
      historyEmpty: 'لا توجد حركات صندوق مسجّلة بعد.',
      invalidCount: 'يرجى إدخال مبلغ صحيح (0 أو أكثر).',
    },
    stock: {
      title: 'المخزون الدوري',
      subtitle: 'جرد يدوي اختياري مع عتبات تنبيه لإعادة التزود.',
      newItem: 'منتج جديد',
      honestyBanner:
        'الكميات المعروضة تعكس آخر جرد يدوي. وهي ليست فورية لأن المبيعات تُسجّل كملخصات يومية لا بالقطعة.',
      trackedItems: 'المنتجات المتابعة',
      lastCheck: 'آخر جرد في',
      noCheck: 'لا يوجد جرد بعد',
      belowThreshold: 'تحت العتبة',
      checkRestock: 'تحقّق من التزود',
      allOk: 'كل المنتجات فوق العتبة',
      lastCountValue: 'قيمة آخر جرد',
      costedItemsSub: '{costed} / {total} منتجات لها تكلفة وحدة',
      itemsTab: 'المنتجات',
      historyTab: 'سجل الجرد',
      filterAll: 'الكل',
      filterAlerts: 'التنبيهات',
      searchPlaceholder: 'البحث عن منتج…',
      emptyTitle: 'لا توجد منتجات مضافة بعد',
      emptyDesc: 'أضف منتجاتك الأساسية لتسجيل الجرد اليدوي الدوري وتفعيل تنبيهات نفاد المخزون.',
      emptyCta: 'إضافة منتج',
      lowAlert: 'مخزون منخفض',
      thresholdLabel: 'العتبة',
      countBtn: 'جرد',
      historyEmpty: 'لا توجد عمليات جرد مسجّلة بعد.',
      modalCreateTitle: 'منتج جديد للمتابعة',
      modalEditTitle: 'تعديل المنتج',
      nameLabel: 'اسم المنتج',
      categoryLabel: 'الفئة',
      unitLabel: 'الوحدة',
      qtyLabel: 'آخر كمية محصاة',
      minLabel: 'عتبة التنبيه',
      costLabel: 'تكلفة الوحدة',
      noteLabel: 'ملاحظة (اختياري)',
      countModalTitle: 'تسجيل جرد المخزون',
      prevQty: 'الكمية السابقة',
      countedQtyLabel: 'الكمية المحصاة',
      countDateLabel: 'تاريخ الجرد',
      saveCountBtn: 'حفظ الجرد',
    },
    reports: {
      title: 'التقارير',
      comparedTo: 'مقارنةً مع',
      periods: { today: 'اليوم', week: '7 أيام', month: '30 يوماً', custom: 'مخصّص' },
      netSales: 'صافي المبيعات',
      grossSales: 'إجمالي المبيعات',
      purchasesReceived: 'المشتريات المستلمة',
      operatingExpenses: 'المصاريف الجارية',
      vsPrev: 'مقابل الفترة السابقة',
      noPrevBase: 'لا توجد بيانات مرجعية في الفترة السابقة',
      marginTitle: 'الهامش الإجمالي ونتيجة التشغيل التقديرية',
      marginAvailableDesc:
        'تقدير محسوب من قيمتي مخزون بداية ونهاية الفترة اللتين أدخلتهما. لا يُعدّ ربحاً محاسبياً أو ضريبياً رسمياً.',
      marginUnavailableDesc:
        'لتجنّب عرض أرقام أرباح مضللة، يبقى الهامش الإجمالي غير متاح حتى تُدخل قيمتا مخزون البداية والنهاية.',
      configureBtn: 'إعداد التقدير',
      adjustBtn: 'تعديل القيم',
      hideBtn: 'إخفاء',
      openingStock: 'مخزون بداية الفترة',
      closingStock: 'مخزون نهاية الفترة',
      prefillStock: 'التعبئة من آخر جرد',
      calcEstimateBtn: 'حساب التقدير',
      cogs: 'تكلفة البضاعة المباعة',
      cogsFormula: 'مخزون البداية + المشتريات − مخزون النهاية',
      grossMargin: 'الهامش الإجمالي التقديري',
      grossMarginFormula: 'صافي المبيعات − تكلفة البضاعة المباعة',
      operatingResult: 'نتيجة التشغيل التقديرية',
      operatingResultFormula: 'الهامش الإجمالي − المصاريف المسجّلة',
      chartTitle: 'صافي المبيعات مقابل المصاريف الجارية',
      chartSubtitle: 'مشتريات البضائع مستبعدة هنا حتى لا تختلط مع المصاريف الجارية.',
      paymentSplitTitle: 'توزيع المبيعات حسب طريقة الدفع',
      paymentSplitSub: 'تقسيم اختياري لإجمالي المبيعات حسب وسيلة الدفع.',
      noSalesInPeriod: 'لا توجد مبيعات مسجّلة في هذه الفترة.',
      unallocated: 'غير موزّع',
      expensesByCatTitle: 'المصاريف حسب الفئة',
      noExpensesInPeriod: 'لا توجد مصاريف مسجّلة في هذه الفترة.',
      definitionsTitle: 'تعريف المؤشرات',
      defs: [
        { title: 'صافي المبيعات (محسوب)', body: 'مجموع ملخصات المبيعات المسجّلة ناقص المرتجعات المسجّلة بشكل منفصل.' },
        { title: 'المشتريات (مسجّل)', body: 'البضائع المستلمة. تُتابع بشكل مستقل عن المصاريف؛ فقط الجزء المدفوع نقداً يؤثر في الصندوق.' },
        { title: 'المصاريف (مسجّل)', body: 'تكاليف التشغيل الجارية (إيجار، فواتير، عمالة…). موزّعة بين نقدي وغير نقدي.' },
        { title: 'النتيجة التقديرية (تقديري)', body: 'تظهر فقط عند إدخال قيمتي مخزون البداية والنهاية. ليست محاسبة قانونية.' },
      ],
    },
    settings: {
      title: 'الإعدادات',
      subtitle: 'بيانات المتجر والتفضيلات الإقليمية والوصول إلى الحساب وتصدير البيانات.',
      storeSection: 'المتجر والمالك',
      storeName: 'اسم المتجر',
      ownerName: 'اسم المالك',
      activity: 'نوع النشاط',
      saved: 'تم الحفظ.',
      regionalSection: 'اللغة والعملة والمنطقة الزمنية',
      regionalSub: 'تعتمد التقارير وتاريخ اليوم على المنطقة الزمنية المحددة لمتجرك.',
      language: 'اللغة',
      currency: 'العملة',
      dateFormat: 'صيغة التاريخ',
      timezone: 'المنطقة الزمنية',
      categoriesSection: 'فئات المصاريف',
      newCategoryPlaceholder: 'فئة جديدة (مثال: التأمين)',
      addBtn: 'إضافة',
      accountSection: 'الحساب والحفظ والتصدير',
      accountBody: 'تم تسجيل الدخول بخصوصية عبر Cloud Firestore.',
      backupNote:
        'النسخة الاحتياطية JSON (v2) تصدّر 12 مجموعة بيانات (المبيعات، المرتجعات، المشتريات، أداءات الموردين، المصاريف، حركات الصندوق، المخزون، الجرد، تقييمات الفترات، الزبائن، الديون، الموردين). تُستثنى إعدادات المتجر وسجل التدقيق. أما CSV فيصدّر سطور السجل فقط.',
      emailVerifiedLabel: 'البريد الإلكتروني المؤكّد',
      deleteAccountBtn: 'حذف الحساب والبيانات',
    },
    sheet: {
      newEntry: 'عملية جديدة',
      choosePrompt: 'اختر نوع العملية لإضافتها إلى السجل.',
      draftRestored: 'تم استرجاع المسودة غير المحفوظة.',
      purchaseNotice: 'تُتابع مشتريات البضائع بشكل مستقل ولا تُحتسب أبداً ضمن المصاريف الجارية.',
      returnNotice: 'يُخصم هذا المرتجع من صافي المبيعات مع بقائه ظاهراً بشكل منفصل.',
      movementType: 'نوع الحركة',
      amountTotal: 'المبلغ الإجمالي',
      amountCounted: 'المبلغ المحسوب نقداً',
      dateLabel: 'التاريخ',
      keypadShow: 'لوحة الأرقام',
      keypadHide: 'إخفاء اللوحة',
      theoreticalLabel: 'الرصيد المتوقع',
      varianceLabel: 'الفرق',
      splitToggle: 'تقسيم حسب طريقة الدفع (اختياري)',
      allCashBtn: 'الكل نقداً',
      allocated: 'موزّع',
      unallocated: 'غير موزّع',
      paidAmount: 'المبلغ المدفوع',
      remainingDue: 'المتبقي المستحق',
      supplierOptional: 'المورد (اختياري)',
      supplierPlaceholder: 'اسم المورد',
      categoryLabel: 'الفئة',
      paymentMethod: 'طريقة الدفع',
      refundMethod: 'طريقة الاسترجاع',
      cashOutHint: 'خروج نقدي (يؤثر في الصندوق)',
      nonCashHint: 'مصروف غير نقدي',
      noteLabel: 'ملاحظة / وصف (اختياري)',
      returnReasonLabel: 'سبب المرتجع (اختياري)',
      notePlaceholder: 'مرجع أو ملاحظة اختيارية…',
      editReasonLabel: 'سبب التعديل (يُحفظ في سجل التعديلات)',
      editReasonPlaceholder: 'مثال: تصحيح بعد مراجعة الوصل',
      saveChanges: 'حفظ التعديلات',
      titles: {
        sale: { add: 'إضافة ملخص مبيعات', edit: 'تعديل ملخص المبيعات' },
        return: { add: 'تسجيل مرتجع', edit: 'تعديل المرتجع' },
        purchase: { add: 'إضافة شراء', edit: 'تعديل الشراء' },
        expense: { add: 'إضافة مصروف', edit: 'تعديل المصروف' },
        cash: { add: 'حركة صندوق', edit: 'تعديل حركة الصندوق' },
      },
      shortcuts: {
        sale: { label: 'مبيعات اليوم', desc: 'إجمالي ملخص مع تقسيم اختياري لطريقة الدفع' },
        expense: { label: 'مصروف', desc: 'إيجار، ماء وكهرباء، نقل، عمالة (نقداً أو غير نقدي)' },
        purchase: { label: 'شراء بضاعة', desc: 'الإجمالي المستلم، المدفوع، والمتبقي المستحق' },
        return: { label: 'مرتجع زبون', desc: 'يُسجّل بشكل منفصل عن إجمالي المبيعات' },
        cash: { label: 'حركة صندوق', desc: 'إيداع، سحب، مسحوبات المالك أو جرد فعلي' },
      },
      errors: {
        invalidAmount: 'يرجى إدخال مبلغ صحيح.',
        positiveBreakdown: 'يجب أن تكون مبالغ التقسيم صفراً أو موجبة.',
        breakdownExceeds: 'مجموع التقسيم يتجاوز المبلغ الإجمالي للمبيعات.',
        invalidPaid: 'يجب أن يكون المبلغ المدفوع بين 0 وإجمالي الشراء.',
      },
    },
  },
};

export function getDictionary(locale: Locale): Dictionary {
  return TRANSLATIONS[locale] ?? TRANSLATIONS.en;
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  locale: Locale = 'en',
  compact = false
): string {
  const intlLocale = LOCALE_META[locale]?.intl ?? 'en-US';
  const zeroDecimal = currency === 'XOF';
  try {
    return new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency,
      minimumFractionDigits: zeroDecimal || (compact && Number.isInteger(amount)) ? 0 : 2,
      maximumFractionDigits: zeroDecimal || compact ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(zeroDecimal ? 0 : 2)} ${currency}`;
  }
}

export function formatDate(isoDate: string, format: DateFormatOption = 'YYYY-MM-DD'): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.slice(0, 10).split('-');
  if (!y || !m || !d) return isoDate;
  if (format === 'MM/DD/YYYY') return `${m}/${d}/${y}`;
  if (format === 'YYYY-MM-DD') return `${y}-${m}-${d}`;
  return `${d}/${m}/${y}`;
}

export function formatDateShort(isoDate: string, locale: Locale = 'en'): string {
  const intlLocale = LOCALE_META[locale]?.intl ?? 'en-US';
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat(intlLocale, {
    day: '2-digit',
    month: 'short',
  }).format(dt);
}

export function formatDateTime(isoString: string, format: DateFormatOption = 'YYYY-MM-DD'): string {
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return isoString;
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const min = String(dt.getMinutes()).padStart(2, '0');
  return `${formatDate(`${yyyy}-${mm}-${dd}`, format)} · ${hh}:${min}`;
}

export function getTodayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function shiftDaysISO(baseISO: string, deltaDays: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function daysBetween(startISO: string, endISO: string): number {
  const [y1, m1, d1] = startISO.split('-').map(Number);
  const [y2, m2, d2] = endISO.split('-').map(Number);
  const a = new Date(y1, m1 - 1, d1).getTime();
  const b = new Date(y2, m2 - 1, d2).getTime();
  return Math.max(1, Math.round((b - a) / (1000 * 60 * 60 * 24)) + 1);
}
