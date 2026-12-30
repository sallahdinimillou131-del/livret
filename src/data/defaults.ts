import type {
  CurrencyCode,
  DateFormatOption,
  Locale,
  StoreActivity,
  StoreState,
} from '../types/store';

export const DEFAULT_EXPENSE_CATEGORIES: Record<Locale, string[]> = {
  en: ['Rent', 'Utilities', 'Transport', 'Packaging', 'Maintenance', 'Wages', 'Other'],
  fr: ['Loyer', 'Eau & électricité', 'Transport', 'Emballage', 'Entretien', 'Salaires', 'Autre'],
  it: ['Affitto', 'Utenze', 'Trasporti', 'Imballaggi', 'Manutenzione', 'Stipendi', 'Altro'],
  ar: ['الإيجار', 'الماء والكهرباء', 'النقل', 'التغليف', 'الصيانة', 'الأجور', 'أخرى'],
};

export function getDefaultExpenseCategories(locale: Locale = 'en'): string[] {
  const list = DEFAULT_EXPENSE_CATEGORIES[locale] ?? DEFAULT_EXPENSE_CATEGORIES.en;
  return [...list];
}

export interface CreateEmptyStoreStateOptions {
  storeId?: string;
  ownerUid?: string;
  storeName?: string;
  ownerName?: string;
  locale?: Locale;
  currency?: CurrencyCode;
  activity?: StoreActivity;
  dateFormat?: DateFormatOption;
  timezone?: string;
}

export function createEmptyStoreState(options: CreateEmptyStoreStateOptions = {}): StoreState {
  const locale: Locale = options.locale ?? 'en';
  const currency: CurrencyCode = options.currency ?? 'EUR';
  const activity: StoreActivity = options.activity ?? 'grocery';
  const dateFormat: DateFormatOption =
    options.dateFormat ?? (locale === 'en' ? 'YYYY-MM-DD' : 'DD/MM/YYYY');
  const timezone =
    options.timezone ?? (Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');

  return {
    settings: {
      storeId: options.storeId ?? '',
      ownerUid: options.ownerUid,
      storeName: options.storeName ?? '',
      ownerName: options.ownerName ?? '',
      activity,
      locale,
      currency,
      dateFormat,
      timezone,
      expenseCategories: getDefaultExpenseCategories(locale),
      onboardingCompleted: false,
      isDemoMode: false,
      phoneLinked: false,
      profitEstimation: {
        enabled: false,
        openingStockValue: null,
        closingStockValue: null,
      },
      lastLocalSaveAt: '',
    },
    sales: [],
    returns: [],
    purchases: [],
    supplierPayments: [],
    expenses: [],
    cashMovements: [],
    stockItems: [],
    stocktakes: [],
    periodSnapshots: [],
    customers: [],
    creditEntries: [],
    suppliers: [],
    auditLogs: [],
  };
}
