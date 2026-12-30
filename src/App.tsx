import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Boxes,
  ClipboardList,
  Home,
  Loader2,
  Plus,
  Settings,
  Users,
  Wallet,
  WifiOff,
} from 'lucide-react';
import { LivretLogo, LivretSymbol } from './components/brand/LivretLogo';
import {
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, testConnection } from './lib/firebase';
import {
  ConcurrencyConflictError,
  checkMyAccessStatus,
  cloudDeleteAccountAndData,
  cloudDeleteRecord,
  cloudImportStockItems,
  cloudMergeSupplierPurchases,
  cloudRecordStocktake,
  cloudRestoreBackup,
  cloudSavePeriodSnapshot,
  cloudSaveRecord,
  cloudSaveStockItem,
  cloudUpdateStoreSettings,
  ensureUserAndStore,
  isPermissionDeniedError,
  loadCloudStoreStateWithMeta,
  loadOlderCloudRecords,
  type AccessCheckStatus,
  type CloudCursorMap,
  type EnsureStoreParams,
} from './services/firestoreService';
import {
  buildVersionedBackupJson,
  type LivretBackupPayload,
  type ParsedStockCsvRow,
} from './utils/backup';
import {
  offlineQueue,
  summarizeQueue,
  type OfflineQueueCollection,
  type OfflineQueuedMutation,
} from './services/offlineQueue';
import type {
  AppView,
  CashMovementType,
  CreditEntry,
  CurrencyCode,
  Customer,
  Locale,
  PaymentMethod,
  ProfitEstimationConfig,
  PurchaseRecord,
  QuickEntryDraft,
  QuickEntryType,
  StockItem,
  StoreSettings,
  StoreState,
  Supplier,
  SupplierPayment,
} from './types/store';
import { createEmptyStoreState } from './data/defaults';
import { formatMoney, getDictionary } from './i18n/translations';
import {
  CURRENCY_DECIMALS,
  buildLedgerCsv,
  computeExpectedCash,
  computeStockAlerts,
  diffMoney,
  generateId,
  getLocalDateISO,
  triggerDownload,
} from './utils/calculations';
import { WelcomeScreen } from './components/WelcomeScreen';
import { QuickEntrySheet, type EditableRecord } from './components/QuickEntrySheet';
import { ConfirmDialog, ToastNotification } from './components/ui/Primitives';
import { HomeView } from './components/views/HomeView';
import { LedgerView } from './components/views/LedgerView';
import { ContactsView } from './components/views/ContactsView';
import { CashView } from './components/views/CashView';
import { StockView } from './components/views/StockView';
import { ReportsView } from './components/views/ReportsView';
import { SettingsView } from './components/views/SettingsView';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { AccessGateScreen } from './components/AccessGateScreen';

const DRAFT_KEY = 'livret_draft_v2';
const PREFS_KEY = 'livret_ui_prefs_v2';
const EMAIL_LINK_PENDING_KEY = 'livret_email_signin_pending';

interface UiPrefs {
  locale: Locale;
  currency: CurrencyCode;
}

const VALID_LOCALES: Locale[] = ['en', 'fr', 'it', 'ar'];
const VALID_CURRENCIES: CurrencyCode[] = ['EUR', 'USD', 'MAD', 'GBP', 'XOF', 'CAD', 'CHF'];

function loadUiPrefs(): UiPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UiPrefs>;
      return {
        locale: parsed.locale && VALID_LOCALES.includes(parsed.locale) ? parsed.locale : 'en',
        currency: parsed.currency && VALID_CURRENCIES.includes(parsed.currency) ? parsed.currency : 'EUR',
      };
    }
  } catch {
    // Ignore storage read failure
  }
  return { locale: 'en', currency: 'EUR' };
}

function saveUiPrefs(prefs: UiPrefs) {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota failure
  }
}

function loadInitialDraft(): QuickEntryDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (raw) return JSON.parse(raw) as QuickEntryDraft;
  } catch {
    // Ignore storage error
  }
  return null;
}

function readPendingEmailLink(): { email: string; locale?: Locale; currency?: CurrencyCode } | null {
  try {
    const raw = window.localStorage.getItem(EMAIL_LINK_PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { email?: unknown; locale?: unknown; currency?: unknown };
    if (typeof parsed.email === 'string' && parsed.email.includes('@')) {
      return {
        email: parsed.email,
        locale:
          typeof parsed.locale === 'string' && VALID_LOCALES.includes(parsed.locale as Locale)
            ? (parsed.locale as Locale)
            : undefined,
        currency:
          typeof parsed.currency === 'string' && VALID_CURRENCIES.includes(parsed.currency as CurrencyCode)
            ? (parsed.currency as CurrencyCode)
            : undefined,
      };
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

function cleanAuthUrl() {
  try {
    window.history.replaceState({}, document.title, window.location.pathname);
  } catch {
    // Ignore history restrictions
  }
}

const APP_MESSAGES: Record<
  Locale,
  {
    cloudLoadError: string;
    offlineSaveBlocked: string;
    conflictReloaded: string;
    saveError: string;
    signedOut: string;
    signOutError: string;
    accountDeleted: string;
    reloginBeforeDelete: string;
    dataDeletedNeedRelogin: string;
    deleteFailed: string;
    saved: string;
    updated: string;
    deleted: string;
    csvExported: string;
    jsonExported: string;
    marginEnabled: string;
    marginHidden: string;
    deleteEntryTitle: string;
    deleteEntryDesc: string;
    deleteItemTitle: string;
    deleteItemDesc: string;
    deleteAccountTitle: string;
    deleteAccountDesc: string;
    offlineBanner: string;
    mainNavLabel: string;
    mobileNavLabel: string;
    emailLinkInvalid: string;
  }
> = {
  en: {
    cloudLoadError: 'Could not load your shop from Cloud Firestore. Check your connection and try again.',
    offlineSaveBlocked: 'Internet connection required to save to the cloud. Your draft is preserved.',
    conflictReloaded: 'This record was updated in another session. Latest data has been reloaded.',
    saveError: 'Cloud save failed. Your entry has not been lost.',
    signedOut: 'Signed out.',
    signOutError: 'Could not sign out. Please try again.',
    accountDeleted: 'Your account and shop data have been deleted.',
    reloginBeforeDelete: 'For your security, sign in again before deleting your account. No data was deleted.',
    dataDeletedNeedRelogin: 'Shop data deleted. Sign in again to finish deleting your auth account.',
    deleteFailed: 'Delete failed. Check your connection.',
    saved: 'Saved to cloud.',
    updated: 'Updated in cloud.',
    deleted: 'Deleted from cloud.',
    csvExported: 'CSV export downloaded.',
    jsonExported: 'JSON backup downloaded.',
    marginEnabled: 'Margin estimate enabled.',
    marginHidden: 'Margin estimate hidden.',
    deleteEntryTitle: 'Delete this entry?',
    deleteEntryDesc: 'The entry will be removed from your ledger and logged in your audit history.',
    deleteItemTitle: 'Delete this stock item?',
    deleteItemDesc: 'This item will be removed from your periodic stock list.',
    deleteAccountTitle: 'Delete account and all shop data?',
    deleteAccountDesc:
      'This permanently deletes every entry, stock item, audit record, and shop setting for your account. Download a CSV or JSON backup first.',
    offlineBanner:
      'Offline — new/edited sales, returns, purchases, supplier payments, expenses & cash movements queue locally. Stock, contacts, credit, settings, backups & deletes require internet.',
    mainNavLabel: 'Primary navigation',
    mobileNavLabel: 'Mobile navigation',
    emailLinkInvalid: 'This sign-in link has expired or is invalid. Request a new link below.',
  },
  fr: {
    cloudLoadError: 'Impossible de charger votre boutique depuis Cloud Firestore. Vérifiez votre connexion.',
    offlineSaveBlocked: 'Connexion requise pour enregistrer dans le cloud. Votre brouillon est conservé.',
    conflictReloaded: 'Cet enregistrement a été modifié dans une autre session. Les dernières données ont été rechargées.',
    saveError: 'Échec de sauvegarde cloud. Votre saisie est conservée.',
    signedOut: 'Vous êtes déconnecté.',
    signOutError: 'Erreur lors de la déconnexion.',
    accountDeleted: 'Votre compte et vos données ont été supprimés.',
    reloginBeforeDelete: 'Par sécurité, reconnectez-vous avant de supprimer votre compte. Aucune donnée n’a été supprimée.',
    dataDeletedNeedRelogin: 'Données supprimées. Reconnectez-vous pour finaliser la suppression du compte.',
    deleteFailed: 'La suppression a échoué. Vérifiez votre connexion.',
    saved: 'Enregistré dans le cloud.',
    updated: 'Mis à jour dans le cloud.',
    deleted: 'Supprimé du cloud.',
    csvExported: 'Export CSV téléchargé.',
    jsonExported: 'Sauvegarde JSON téléchargée.',
    marginEnabled: 'Estimation de marge activée.',
    marginHidden: 'Estimation masquée.',
    deleteEntryTitle: 'Supprimer cette écriture ?',
    deleteEntryDesc: 'L’écriture sera retirée du registre et tracée dans l’historique.',
    deleteItemTitle: 'Supprimer cet article ?',
    deleteItemDesc: 'Cet article sera retiré de votre liste de stock périodique.',
    deleteAccountTitle: 'Supprimer le compte et toutes les données ?',
    deleteAccountDesc:
      'Cette action supprime définitivement toutes vos écritures, articles, relevés et paramètres. Téléchargez un export CSV ou JSON avant.',
    offlineBanner:
      'Hors ligne — ventes, retours, achats, règlements fournisseurs, dépenses et caisse sont mis en file locale. Stock, contacts, crédits, paramètres, sauvegardes et suppressions nécessitent internet.',
    mainNavLabel: 'Navigation principale',
    mobileNavLabel: 'Navigation mobile',
    emailLinkInvalid: 'Ce lien de connexion a expiré ou est invalide. Demandez un nouveau lien.',
  },
  it: {
    cloudLoadError: 'Impossibile caricare il negozio da Cloud Firestore. Controlla la connessione.',
    offlineSaveBlocked: 'Connessione richiesta per salvare nel cloud. La bozza è conservata.',
    conflictReloaded: 'Questa registrazione è stata modificata in un’altra sessione. Dati aggiornati ricaricati.',
    saveError: 'Salvataggio cloud non riuscito. La tua bozza è conservata.',
    signedOut: 'Disconnessione effettuata.',
    signOutError: 'Errore durante la disconnessione.',
    accountDeleted: 'Il tuo account e tutti i dati sono stati eliminati.',
    reloginBeforeDelete: 'Per sicurezza, accedi di nuovo prima di eliminare l’account. Nessun dato è stato eliminato.',
    dataDeletedNeedRelogin: 'Dati eliminati. Accedi di nuovo per completare la rimozione dell’account.',
    deleteFailed: 'Eliminazione non riuscita. Controlla la connessione.',
    saved: 'Salvato nel cloud.',
    updated: 'Aggiornato nel cloud.',
    deleted: 'Eliminato dal cloud.',
    csvExported: 'Esportazione CSV scaricata.',
    jsonExported: 'Backup JSON scaricato.',
    marginEnabled: 'Stima del margine attivata.',
    marginHidden: 'Stima del margine nascosta.',
    deleteEntryTitle: 'Eliminare questa registrazione?',
    deleteEntryDesc: 'La registrazione verrà rimossa dal registro e tracciata nella cronologia.',
    deleteItemTitle: 'Eliminare questo articolo?',
    deleteItemDesc: 'Questo articolo verrà rimosso dall’elenco delle giacenze periodiche.',
    deleteAccountTitle: 'Eliminare account e tutti i dati?',
    deleteAccountDesc:
      'Questa azione elimina definitivamente tutte le registrazioni, articoli e impostazioni. Scarica prima un backup CSV o JSON.',
    offlineBanner:
      'Offline — vendite, resi, acquisti, pagamenti fornitori, spese e cassa vengono messi in coda locale. Stock, contatti, crediti, impostazioni, backup ed eliminazioni richiedono internet.',
    mainNavLabel: 'Navigazione principale',
    mobileNavLabel: 'Navigazione mobile',
    emailLinkInvalid: 'Questo link di accesso è scaduto o non valido. Richiedine uno nuovo.',
  },
  ar: {
    cloudLoadError: 'تعذّر تحميل متجرك من Cloud Firestore. تحقّق من الاتصال وحاول مجدداً.',
    offlineSaveBlocked: 'يلزم الاتصال بالإنترنت للحفظ سحابياً. تم الاحتفاظ بمسودتك.',
    conflictReloaded: 'تم تعديل هذا السجل في جلسة أخرى. تم تحديث البيانات بأحدث نسخة.',
    saveError: 'فشل الحفظ السحابي. لم تُفقد عمليتك.',
    signedOut: 'تم تسجيل الخروج.',
    signOutError: 'تعذّر تسجيل الخروج. يرجى المحاولة مجدداً.',
    accountDeleted: 'تم حذف حسابك وبيانات متجرك.',
    reloginBeforeDelete: 'لأمانك، سجّل الدخول مجدداً قبل حذف حسابك. لم تُحذف أي بيانات.',
    dataDeletedNeedRelogin: 'تم حذف بيانات المتجر. سجّل الدخول مجدداً لإتمام حذف حساب المصادقة.',
    deleteFailed: 'فشل الحذف. تحقّق من اتصالك بالإنترنت.',
    saved: 'تم الحفظ سحابياً.',
    updated: 'تم التحديث سحابياً.',
    deleted: 'تم الحذف من السحابة.',
    csvExported: 'تم تنزيل ملف CSV.',
    jsonExported: 'تم تنزيل النسخة الاحتياطية JSON.',
    marginEnabled: 'تم تفعيل تقدير الهامش.',
    marginHidden: 'تم إخفاء تقدير الهامش.',
    deleteEntryTitle: 'حذف هذه العملية؟',
    deleteEntryDesc: 'ستتم إزالة العملية من سجلك وتوثيقها في سجل التعديلات.',
    deleteItemTitle: 'حذف هذا المنتج من المخزون؟',
    deleteItemDesc: 'ستتم إزالة هذا المنتج من قائمة المخزون الدوري.',
    deleteAccountTitle: 'حذف الحساب وجميع بيانات المتجر؟',
    deleteAccountDesc:
      'يؤدي هذا الإجراء إلى الحذف النهائي لكل العمليات والمنتجات وسجل التعديلات وإعدادات متجرك. يُنصح بتنزيل نسخة احتياطية CSV أو JSON أولاً.',
    offlineBanner:
      'دون اتصال — تُحفظ المبيعات والمرتجعات والمشتريات وأداءات الموردين والمصاريف وحركات الصندوق محلياً بانتظار المزامنة. أما المخزون والزبائن والموردون والديون والإعدادات والنسخ الاحتياطي والحذف فتتطلب اتصالاً بالإنترنت.',
    mainNavLabel: 'القائمة الرئيسية',
    mobileNavLabel: 'تنقّل الهاتف',
    emailLinkInvalid: 'رابط الدخول هذا منتهي الصلاحية أو غير صالح. اطلب رابطاً جديداً أدناه.',
  },
};

export default function App() {
  const isOnline = useOnlineStatus();
  const initialPrefs = useMemo(() => loadUiPrefs(), []);

  const [uiLocale, setUiLocale] = useState<Locale>(initialPrefs.locale);
  const [uiCurrency, setUiCurrency] = useState<CurrencyCode>(initialPrefs.currency);

  // Auth & Cloud lifecycle (no demo mode, genuine empty states only)
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [mode, setMode] = useState<'welcome' | 'loading_cloud' | 'access_denied' | 'load_error' | 'cloud'>('welcome');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [accessDeniedStatus, setAccessDeniedStatus] = useState<Exclude<AccessCheckStatus, 'owner' | 'active'>>('not_authorized');
  const [accessDeniedEmail, setAccessDeniedEmail] = useState('');
  const [isAppOwner, setIsAppOwner] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(false);
  const [truncatedCollections, setTruncatedCollections] = useState<string[]>([]);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const pageCursorsRef = useRef<CloudCursorMap>({});
  const [queuedMutations, setQueuedMutations] = useState<OfflineQueuedMutation[]>([]);
  const [isSyncingQueue, setIsSyncingQueue] = useState(false);
  const [confirmEmailPending, setConfirmEmailPending] = useState(false);
  const [emailLinkError, setEmailLinkError] = useState<string | null>(null);
  const pendingAuthParamsRef = useRef<EnsureStoreParams | undefined>(undefined);
  const handledEmailLinkRef = useRef(false);
  const lastUidRef = useRef<string | null>(null);
  const loadRequestIdRef = useRef(0);

  const [state, setState] = useState<StoreState>(() =>
    createEmptyStoreState({ locale: initialPrefs.locale, currency: initialPrefs.currency })
  );
  const [draft, setDraft] = useState<QuickEntryDraft | null>(() => loadInitialDraft());
  const [activeView, setActiveView] = useState<AppView>('home');

  const [isSaving, setIsSaving] = useState(false);
  const [saveStateLabel, setSaveStateLabel] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetInitialType, setSheetInitialType] = useState<QuickEntryType | null>(null);
  const [editingRecord, setEditingRecord] = useState<EditableRecord | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<EditableRecord | null>(null);
  const [deleteStockTarget, setDeleteStockTarget] = useState<StockItem | null>(null);
  const [pendingEntityDelete, setPendingEntityDelete] = useState<
    | { kind: 'supplier_payment'; item: SupplierPayment }
    | { kind: 'customer'; item: Customer }
    | { kind: 'credit_entry'; item: CreditEntry }
    | { kind: 'supplier'; item: Supplier }
    | null
  >(null);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);

  const [toast, setToast] = useState<{ message: string; tone?: 'neutral' | 'success' | 'error' } | null>(
    null
  );

  const showToast = useCallback(
    (message: string, tone: 'neutral' | 'success' | 'error' = 'success') => {
      setToast({ message, tone });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Startup Firestore connectivity probe
  useEffect(() => {
    void testConnection();
  }, []);

  // Complete passwordless Email-Link verification when returning from inbox
  useEffect(() => {
    if (handledEmailLinkRef.current) return;
    if (!isSignInWithEmailLink(auth, window.location.href)) return;
    handledEmailLinkRef.current = true;

    const pending = readPendingEmailLink();
    if (!pending) {
      // Opened on a different browser/device: require explicit email confirmation before verifying
      setConfirmEmailPending(true);
      return;
    }

    pendingAuthParamsRef.current = {
      locale: pending.locale ?? uiLocale,
      currency: pending.currency ?? uiCurrency,
    };
    setMode('loading_cloud');
    setEmailLinkError(null);

    void (async () => {
      try {
        await signInWithEmailLink(auth, pending.email, window.location.href);
        try {
          window.localStorage.removeItem(EMAIL_LINK_PENDING_KEY);
        } catch {
          // Ignore storage error
        }
        cleanAuthUrl();
      } catch {
        cleanAuthUrl();
        try {
          window.localStorage.removeItem(EMAIL_LINK_PENDING_KEY);
        } catch {
          // Ignore storage error
        }
        setEmailLinkError(APP_MESSAGES[pending.locale ?? uiLocale].emailLinkInvalid);
        setMode('welcome');
      }
    })();
  }, [uiLocale, uiCurrency]);

  const loadAuthenticatedWorkspace = useCallback(
    async (user: User, params?: EnsureStoreParams) => {
      const requestId = ++loadRequestIdRef.current;
      const isStale = () =>
        loadRequestIdRef.current !== requestId || lastUidRef.current !== user.uid;

      setMode('loading_cloud');
      setCloudError(null);
      setConfirmEmailPending(false);
      setEmailLinkError(null);
      setCheckingAccess(true);

      try {
        // Gate workspace access against the owner-controlled manual allowlist BEFORE reading or creating any workspace data.
        const access = await checkMyAccessStatus(user);
        if (isStale()) return;

        if (!access.allowed) {
          const deniedStatus: Exclude<AccessCheckStatus, 'owner' | 'active'> =
            access.status === 'owner' || access.status === 'active'
              ? 'not_authorized'
              : access.status;
          setIsAppOwner(false);
          setAccessDeniedEmail(access.email);
          setAccessDeniedStatus(deniedStatus);
          setMode('access_denied');
          return;
        }

        setIsAppOwner(access.isOwner);
        const effectiveParams: EnsureStoreParams = params ?? {
          locale: uiLocale,
          currency: uiCurrency,
        };
        const { settings } = await ensureUserAndStore(user, effectiveParams);
        if (isStale()) return;

        const {
          state: loaded,
          truncatedCollections: truncated,
          cursors,
        } = await loadCloudStoreStateWithMeta(settings.storeId, user.uid, settings);
        if (isStale()) return;

        await offlineQueue.recoverStuckSyncingItems(user.uid);
        if (isStale()) return;

        const pendingForUser = await offlineQueue.list(user.uid);
        if (isStale()) return;

        const localPrefs = loadUiPrefs();
        const effectiveLocale: Locale =
          localPrefs.locale === 'ar' ? 'ar' : loaded.settings.locale;
        const effectiveState: StoreState =
          effectiveLocale === loaded.settings.locale
            ? loaded
            : {
                ...loaded,
                settings: {
                  ...loaded.settings,
                  locale: effectiveLocale,
                },
              };

        setState(effectiveState);
        setTruncatedCollections(truncated);
        pageCursorsRef.current = cursors;
        setQueuedMutations(pendingForUser);
        setUiLocale(effectiveLocale);
        setUiCurrency(loaded.settings.currency);
        saveUiPrefs({ locale: effectiveLocale, currency: loaded.settings.currency });
        setActiveView('home');
        setMode('cloud');
        setSaveStateLabel(
          pendingForUser.length > 0
            ? effectiveLocale === 'fr'
              ? `${pendingForUser.length} en attente`
              : effectiveLocale === 'it'
                ? `${pendingForUser.length} in attesa`
                : effectiveLocale === 'ar'
                  ? `${pendingForUser.length} بانتظار المزامنة`
                  : `${pendingForUser.length} pending sync`
            : getDictionary(effectiveLocale).status.synced
        );
      } catch (err) {
        if (isStale()) return;
        if (isPermissionDeniedError(err)) {
          setIsAppOwner(false);
          setAccessDeniedEmail((user.email ?? '').trim().toLowerCase());
          setAccessDeniedStatus('not_authorized');
          setMode('access_denied');
          return;
        }
        setCloudError(APP_MESSAGES[uiLocale].cloudLoadError);
        setMode('load_error');
      } finally {
        if (!isStale()) setCheckingAccess(false);
      }
    },
    [uiLocale, uiCurrency]
  );

  // Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setAuthReady(true);

      if (!user) {
        loadRequestIdRef.current += 1;
        if (lastUidRef.current) {
          lastUidRef.current = null;
          setDraft(null);
          setTruncatedCollections([]);
          setIsAppOwner(false);
          setAccessDeniedEmail('');
          setAccessDeniedStatus('not_authorized');
          try {
            window.localStorage.removeItem(DRAFT_KEY);
          } catch {
            // Ignore storage error
          }
        }
        setMode('welcome');
        return;
      }

      if (lastUidRef.current && lastUidRef.current !== user.uid) {
        setDraft(null);
        setTruncatedCollections([]);
        setIsAppOwner(false);
        setAccessDeniedEmail('');
        setAccessDeniedStatus('not_authorized');
        try {
          window.localStorage.removeItem(DRAFT_KEY);
        } catch {
          // Ignore storage error
        }
      }
      lastUidRef.current = user.uid;

      const params = pendingAuthParamsRef.current;
      pendingAuthParamsRef.current = undefined;
      await loadAuthenticatedWorkspace(user, params);
    });
    return () => unsubscribe();
    // Subscribe once; initial prefs are captured cleanly at mount / via pendingAuthParamsRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-verify manual allowlist access when a non-owner cloud tab regains focus or connectivity
  useEffect(() => {
    if (mode !== 'cloud' || !currentUser || isAppOwner) return;
    let cancelled = false;
    let checking = false;

    const recheckAccess = async () => {
      if (cancelled || checking || !navigator.onLine) return;
      if (lastUidRef.current !== currentUser.uid) return;
      checking = true;
      try {
        const access = await checkMyAccessStatus(currentUser);
        if (cancelled || lastUidRef.current !== currentUser.uid) return;
        if (!access.allowed) {
          const deniedStatus: Exclude<AccessCheckStatus, 'owner' | 'active'> =
            access.status === 'owner' || access.status === 'active'
              ? 'not_authorized'
              : access.status;
          setIsAppOwner(false);
          setTruncatedCollections([]);
          setState(createEmptyStoreState({ locale: uiLocale, currency: uiCurrency }));
          setAccessDeniedEmail(access.email);
          setAccessDeniedStatus(deniedStatus);
          setMode('access_denied');
        }
      } catch (err) {
        if (cancelled || lastUidRef.current !== currentUser.uid) return;
        if (isPermissionDeniedError(err)) {
          setIsAppOwner(false);
          setTruncatedCollections([]);
          setState(createEmptyStoreState({ locale: uiLocale, currency: uiCurrency }));
          setAccessDeniedEmail((currentUser.email ?? '').trim().toLowerCase());
          setAccessDeniedStatus('not_authorized');
          setMode('access_denied');
        }
      } finally {
        checking = false;
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void recheckAccess();
      }
    };
    const onOnline = () => {
      void recheckAccess();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
    };
  }, [mode, currentUser, isAppOwner, uiLocale, uiCurrency]);

  const activeLocale: Locale = mode === 'cloud' ? state.settings.locale : uiLocale;
  const activeCurrency: CurrencyCode = mode === 'cloud' ? state.settings.currency : uiCurrency;
  const t = getDictionary(activeLocale);
  const msg = APP_MESSAGES[activeLocale];

  useEffect(() => {
    document.documentElement.lang = activeLocale;
    document.documentElement.dir = activeLocale === 'ar' ? 'rtl' : 'ltr';
  }, [activeLocale]);

  const handleSaveDraft = useCallback((next: QuickEntryDraft | null) => {
    setDraft(next);
    try {
      if (next) window.localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
      else window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore storage error
    }
  }, []);

  const handleWelcomeLocaleChange = (next: Locale) => {
    setUiLocale(next);
    saveUiPrefs({ locale: next, currency: uiCurrency });
  };

  const handleWelcomeCurrencyChange = (next: CurrencyCode) => {
    setUiCurrency(next);
    saveUiPrefs({ locale: uiLocale, currency: next });
  };

  // --- Passwordless Email-Link Handlers ---
  const handleSendEmailLink = async (email: string, params: EnsureStoreParams) => {
    const actionCodeSettings = {
      url: `${window.location.origin}${window.location.pathname}`,
      handleCodeInApp: true,
    };
    await sendSignInLinkToEmail(auth, email, actionCodeSettings);
    try {
      window.localStorage.setItem(
        EMAIL_LINK_PENDING_KEY,
        JSON.stringify({ email, locale: params.locale, currency: params.currency })
      );
    } catch {
      // Ignore storage error; cross-device confirmation prompt handles missing storage
    }
  };

  const handleCompleteCrossDeviceEmailLink = async (email: string, params: EnsureStoreParams) => {
    pendingAuthParamsRef.current = params;
    await signInWithEmailLink(auth, email, window.location.href);
    try {
      window.localStorage.removeItem(EMAIL_LINK_PENDING_KEY);
    } catch {
      // Ignore storage error
    }
    setConfirmEmailPending(false);
    cleanAuthUrl();
  };

  const handleCancelCrossDeviceEmailLink = () => {
    setConfirmEmailPending(false);
    setEmailLinkError(null);
    cleanAuthUrl();
  };

  const performSignOut = async () => {
    try {
      const uid = currentUser?.uid;
      setConfirmSignOutOpen(false);
      await signOut(auth);
      loadRequestIdRef.current += 1;
      lastUidRef.current = null;
      if (uid) {
        await offlineQueue.clearOwner(uid);
      }
      setQueuedMutations([]);
      handleSaveDraft(null);
      setActiveView('home');
      setState(createEmptyStoreState({ locale: uiLocale, currency: uiCurrency }));
      setMode('welcome');
      showToast(msg.signedOut);
    } catch {
      showToast(msg.signOutError, 'error');
    }
  };

  const handleSignOut = async () => {
    if (mode === 'cloud' && queuedMutations.length > 0) {
      setConfirmSignOutOpen(true);
      return;
    }
    await performSignOut();
  };

  const confirmDeleteAccount = async () => {
    if (!currentUser || mode !== 'cloud') return;
    setIsSaving(true);
    try {
      const uid = currentUser.uid;
      const res = await cloudDeleteAccountAndData(currentUser, state.settings.storeId);
      setDeleteAccountOpen(false);
      if (!res.dataDeleted && res.requiresRecentLogin) {
        showToast(msg.reloginBeforeDelete, 'neutral');
        return;
      }
      await offlineQueue.clearOwner(uid);
      setQueuedMutations([]);
      handleSaveDraft(null);
      setState(createEmptyStoreState({ locale: uiLocale, currency: uiCurrency }));
      if (res.requiresRecentLogin) {
        await signOut(auth);
        setMode('welcome');
        showToast(msg.dataDeletedNeedRelogin, 'neutral');
      } else {
        setMode('welcome');
        showToast(msg.accountDeleted);
      }
    } catch {
      showToast(msg.deleteFailed, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const cashInfo = useMemo(
    () =>
      computeExpectedCash(
        state.sales,
        state.returns,
        state.purchases,
        state.expenses,
        state.cashMovements,
        undefined,
        state.settings.currency,
        state.supplierPayments ?? [],
        state.creditEntries ?? []
      ),
    [state]
  );

  const stockAlertsCount = useMemo(
    () => computeStockAlerts(state.stockItems).length,
    [state.stockItems]
  );

  const openQuickAdd = (type?: QuickEntryType) => {
    setEditingRecord(null);
    setSheetInitialType(type ?? null);
    setSheetOpen(true);
  };

  const openEditRecord = (record: EditableRecord) => {
    setEditingRecord(record);
    setSheetInitialType(record.kind);
    setSheetOpen(true);
  };

  const refreshCloudFromServer = async () => {
    if (!currentUser || mode !== 'cloud') return;
    const {
      state: reloaded,
      truncatedCollections: truncated,
      cursors,
    } = await loadCloudStoreStateWithMeta(
      state.settings.storeId,
      currentUser.uid,
      state.settings
    );
    setState(reloaded);
    setTruncatedCollections(truncated);
    pageCursorsRef.current = cursors;
  };

  const handleLoadOlderRecords = async () => {
    if (!currentUser || mode !== 'cloud' || isLoadingOlder) return;
    const cursors = pageCursorsRef.current;
    if (Object.keys(cursors).length === 0) return;
    setIsLoadingOlder(true);
    try {
      const res = await loadOlderCloudRecords({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        currentState: state,
        cursors,
      });
      setState(res.state);
      setTruncatedCollections(res.truncatedCollections);
      pageCursorsRef.current = res.cursors;
      showToast(
        state.settings.locale === 'fr'
          ? 'Écritures plus anciennes chargées.'
          : state.settings.locale === 'it'
            ? 'Registrazioni precedenti caricate.'
            : state.settings.locale === 'ar'
              ? 'تم تحميل العمليات الأقدم.'
              : 'Older records loaded.',
        'neutral'
      );
    } catch {
      showToast(
        state.settings.locale === 'fr'
          ? 'Impossible de charger les écritures plus anciennes.'
          : state.settings.locale === 'it'
            ? 'Impossibile caricare le registrazioni precedenti.'
            : state.settings.locale === 'ar'
              ? 'تعذّر تحميل العمليات الأقدم.'
              : 'Could not load older records.',
        'error'
      );
    } finally {
      setIsLoadingOlder(false);
    }
  };

  const handleCloudMutationError = async (err: unknown) => {
    if (err instanceof ConcurrencyConflictError) {
      await refreshCloudFromServer();
      setSheetOpen(false);
      setSaveStateLabel(t.status.synced);
      showToast(msg.conflictReloaded, 'neutral');
      return;
    }
    if (isPermissionDeniedError(err) && currentUser) {
      try {
        const access = await checkMyAccessStatus(currentUser);
        if (!access.allowed) {
          const deniedStatus: Exclude<AccessCheckStatus, 'owner' | 'active'> =
            access.status === 'owner' || access.status === 'active'
              ? 'not_authorized'
              : access.status;
          setIsAppOwner(false);
          setAccessDeniedEmail(access.email);
          setAccessDeniedStatus(deniedStatus);
          setMode('access_denied');
          return;
        }
      } catch {
        // Fall through to standard error toast if access probe fails
      }
    }
    setSaveStateLabel(t.status.saveError);
    showToast(msg.saveError, 'error');
  };

  const queueSummary = useMemo(() => summarizeQueue(queuedMutations), [queuedMutations]);

  const flushOfflineQueue = async (forceRetry = false) => {
    if (!currentUser || mode !== 'cloud' || !isOnline || isSyncingQueue) return;
    const currentList = await offlineQueue.list(currentUser.uid);
    if (currentList.length === 0) {
      setQueuedMutations([]);
      return;
    }
    setIsSyncingQueue(true);
    try {
      const res = await offlineQueue.flush(
        currentUser.uid,
        async (item) => {
          try {
            await cloudSaveRecord({
              storeId: item.storeId,
              ownerUid: item.ownerUid,
              actor: item.actor,
              collectionName: item.collectionName,
              docId: item.docId,
              isUpdate: item.isUpdate,
              expectedUpdatedAt: item.expectedUpdatedAt,
              data: item.data,
              audit: item.audit,
            });
            return { outcome: 'synced' };
          } catch (err) {
            if (err instanceof ConcurrencyConflictError) {
              return { outcome: 'conflict', error: err.message };
            }
            if (isPermissionDeniedError(err)) {
              return {
                outcome: 'auth_blocked',
                error: err instanceof Error ? err.message : 'permission-denied',
              };
            }
            return {
              outcome: 'failed',
              error: err instanceof Error ? err.message : String(err),
            };
          }
        },
        { forceRetry }
      );
      setQueuedMutations(res.remaining);
      if (res.authBlocked) {
        showToast(
          state.settings.locale === 'fr'
            ? 'Synchronisation suspendue : vérifiez votre autorisation d’accès. Vos écritures locales restent conservées.'
            : state.settings.locale === 'it'
              ? 'Sincronizzazione sospesa: verifica l’autorizzazione di accesso. Le voci locali restano conservate.'
              : state.settings.locale === 'ar'
                ? 'توقّفت المزامنة: تعذّر التحقق من صلاحية الحساب. سجلاتك المحلية محفوظة بأمان.'
                : 'Sync paused: account access denied. Your queued local records remain safely preserved.',
          'error'
        );
        try {
          const access = await checkMyAccessStatus(currentUser);
          if (!access.allowed) {
            const deniedStatus: Exclude<AccessCheckStatus, 'owner' | 'active'> =
              access.status === 'owner' || access.status === 'active'
                ? 'not_authorized'
                : access.status;
            setIsAppOwner(false);
            setAccessDeniedEmail(access.email);
            setAccessDeniedStatus(deniedStatus);
            setMode('access_denied');
          }
        } catch {
          // Keep user on screen with preserved local queue
        }
        return;
      }
      if (res.syncedCount > 0) {
        await refreshCloudFromServer();
        showToast(
          state.settings.locale === 'fr'
            ? `${res.syncedCount} écriture(s) hors ligne synchronisée(s).`
            : state.settings.locale === 'it'
              ? `${res.syncedCount} registrazione/i offline sincronizzata/e.`
              : state.settings.locale === 'ar'
                ? `تمت مزامنة ${res.syncedCount} عملية محفوظة محلياً.`
                : `${res.syncedCount} offline record(s) synced.`,
          'neutral'
        );
      }
      if (res.conflictCount > 0) {
        showToast(
          state.settings.locale === 'fr'
            ? `${res.conflictCount} conflit(s) nécessitent une vérification manuelle.`
            : state.settings.locale === 'it'
              ? `${res.conflictCount} conflitto/i richiede revisione manuale.`
              : state.settings.locale === 'ar'
                ? `هناك ${res.conflictCount} تعارض يحتاج مراجعة يدوية.`
                : `${res.conflictCount} conflict(s) require manual review.`,
          'error'
        );
      }
      setSaveStateLabel(
        res.remaining.length === 0
          ? t.status.synced
          : state.settings.locale === 'fr'
            ? `${res.remaining.length} en attente`
            : state.settings.locale === 'it'
              ? `${res.remaining.length} in attesa`
              : state.settings.locale === 'ar'
                ? `${res.remaining.length} بانتظار المزامنة`
                : `${res.remaining.length} pending sync`
      );
    } finally {
      setIsSyncingQueue(false);
    }
  };

  // Automatically replay queued offline writes when connectivity returns
  useEffect(() => {
    if (isOnline && mode === 'cloud' && currentUser && queuedMutations.some((m) => m.status === 'pending')) {
      void flushOfflineQueue(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline, mode, currentUser]);

  const queueMutationOffline = async (params: {
    collectionName: OfflineQueueCollection;
    docId: string;
    isUpdate: boolean;
    expectedUpdatedAt?: string;
    data: Record<string, unknown>;
    audit: OfflineQueuedMutation['audit'];
  }) => {
    if (!currentUser) return;
    const idempotencyKey = `${params.collectionName}_${params.docId}_${params.isUpdate ? 'upd' : 'new'}_${Date.now()}`;
    await offlineQueue.enqueue({
      idempotencyKey,
      storeId: state.settings.storeId,
      ownerUid: currentUser.uid,
      actor: state.settings.ownerName,
      collectionName: params.collectionName,
      docId: params.docId,
      isUpdate: params.isUpdate,
      expectedUpdatedAt: params.expectedUpdatedAt,
      data: params.data,
      audit: params.audit,
    });
    const nextList = await offlineQueue.list(currentUser.uid);
    setQueuedMutations(nextList);
    handleSaveDraft(null);
    setSheetOpen(false);
    showToast(
      state.settings.locale === 'fr'
        ? 'Enregistré localement hors ligne — sera synchronisé dès la reconnexion.'
        : state.settings.locale === 'it'
          ? 'Salvato localmente offline — verrà sincronizzato al ripristino della rete.'
          : state.settings.locale === 'ar'
            ? 'تم الحفظ محلياً دون اتصال — ستتم المزامنة تلقائياً عند عودة الشبكة.'
            : 'Saved offline — queued to sync when back online.',
      'neutral'
    );
  };

  const requireOnlineCloud = (): boolean => {
    if (!currentUser || mode !== 'cloud') return false;
    if (!isOnline) {
      showToast(msg.offlineSaveBlocked, 'error');
      return false;
    }
    return true;
  };

  // --- Cloud CRUD: Sales ---
  const handleSubmitSale = async (payload: {
    id?: string;
    date: string;
    totalAmount: number;
    hasBreakdown: boolean;
    breakdown: { cash: number; card: number; transfer: number; credit: number };
    note?: string;
    editReason?: string;
  }) => {
    if (isSaving || !currentUser || mode !== 'cloud') return;
    const existing = payload.id ? state.sales.find((s) => s.id === payload.id) : undefined;
    const docId = existing ? existing.id : generateId('sale');
    const fmt = (n: number) => formatMoney(n, state.settings.currency, state.settings.locale);

    const data: Record<string, unknown> = {
      kind: 'sale',
      date: payload.date,
      totalAmount: payload.totalAmount,
      hasBreakdown: payload.hasBreakdown,
      breakdown: payload.breakdown,
      note: payload.note || undefined,
    };

    if (!isOnline) {
      await queueMutationOffline({
        collectionName: 'dailySummaries',
        docId,
        isUpdate: Boolean(existing),
        expectedUpdatedAt: existing?.updatedAt,
        data,
        audit: {
          entityType: 'sale',
          summary: existing
            ? `${t.ledger.typeLabels.sale} (${payload.date})`
            : payload.note
            ? `${t.ledger.typeLabels.sale} · ${payload.note}`
            : t.ledger.typeLabels.sale,
          before: existing ? fmt(existing.totalAmount) : undefined,
          after: fmt(payload.totalAmount),
          reason: payload.editReason,
        },
      });
      return;
    }

    setIsSaving(true);
    setSaveStateLabel(t.status.saving);
    try {
      const { updatedAt, auditLog } = await cloudSaveRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'dailySummaries',
        docId,
        isUpdate: Boolean(existing),
        expectedUpdatedAt: existing?.updatedAt,
        data,
        audit: {
          entityType: 'sale',
          summary: existing
            ? `${t.ledger.typeLabels.sale} (${payload.date})`
            : payload.note
            ? `${t.ledger.typeLabels.sale} · ${payload.note}`
            : t.ledger.typeLabels.sale,
          before: existing ? fmt(existing.totalAmount) : undefined,
          after: fmt(payload.totalAmount),
          reason: payload.editReason,
        },
      });
      const savedSale = {
        id: docId,
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        kind: 'sale' as const,
        date: payload.date,
        totalAmount: payload.totalAmount,
        hasBreakdown: payload.hasBreakdown,
        breakdown: payload.breakdown,
        note: payload.note || undefined,
        createdBy: existing?.createdBy ?? state.settings.ownerName,
        createdAt: existing?.createdAt ?? updatedAt,
        updatedAt,
      };
      setState((prev) => ({
        ...prev,
        sales: existing
          ? prev.sales.map((s) => (s.id === docId ? savedSale : s))
          : [savedSale, ...prev.sales],
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      handleSaveDraft(null);
      setSaveStateLabel(t.status.synced);
      setSheetOpen(false);
      showToast(existing ? msg.updated : msg.saved);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  // --- Cloud CRUD: Returns ---
  const handleSubmitReturn = async (payload: {
    id?: string;
    date: string;
    amount: number;
    refundMethod: PaymentMethod;
    reason?: string;
    editReason?: string;
  }) => {
    if (isSaving || !currentUser || mode !== 'cloud') return;
    const existing = payload.id ? state.returns.find((r) => r.id === payload.id) : undefined;
    const docId = existing ? existing.id : generateId('ret');
    const fmt = (n: number) => formatMoney(n, state.settings.currency, state.settings.locale);

    const data: Record<string, unknown> = {
      kind: 'return',
      date: payload.date,
      amount: payload.amount,
      refundMethod: payload.refundMethod,
      reason: payload.reason || undefined,
    };

    if (!isOnline) {
      await queueMutationOffline({
        collectionName: 'returns',
        docId,
        isUpdate: Boolean(existing),
        expectedUpdatedAt: existing?.updatedAt,
        data,
        audit: {
          entityType: 'return',
          summary: `${t.ledger.typeLabels.return} (${payload.date})`,
          before: existing ? fmt(existing.amount) : undefined,
          after: `${fmt(payload.amount)} · ${t.payment[payload.refundMethod]}`,
          reason: payload.editReason,
        },
      });
      return;
    }

    setIsSaving(true);
    setSaveStateLabel(t.status.saving);
    try {
      const { updatedAt, auditLog } = await cloudSaveRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'returns',
        docId,
        isUpdate: Boolean(existing),
        expectedUpdatedAt: existing?.updatedAt,
        data,
        audit: {
          entityType: 'return',
          summary: `${t.ledger.typeLabels.return} (${payload.date})`,
          before: existing ? fmt(existing.amount) : undefined,
          after: `${fmt(payload.amount)} · ${t.payment[payload.refundMethod]}`,
          reason: payload.editReason,
        },
      });
      const savedReturn = {
        id: docId,
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        kind: 'return' as const,
        date: payload.date,
        amount: payload.amount,
        refundMethod: payload.refundMethod,
        reason: payload.reason || undefined,
        createdBy: existing?.createdBy ?? state.settings.ownerName,
        createdAt: existing?.createdAt ?? updatedAt,
        updatedAt,
      };
      setState((prev) => ({
        ...prev,
        returns: existing
          ? prev.returns.map((r) => (r.id === docId ? savedReturn : r))
          : [savedReturn, ...prev.returns],
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      handleSaveDraft(null);
      setSaveStateLabel(t.status.synced);
      setSheetOpen(false);
      showToast(existing ? msg.updated : msg.saved);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  // --- Cloud CRUD: Purchases ---
  const handleSubmitPurchase = async (payload: {
    id?: string;
    date: string;
    totalAmount: number;
    paidAmount: number;
    paymentMethod: PaymentMethod;
    supplier?: string;
    note?: string;
    editReason?: string;
  }) => {
    if (isSaving || !currentUser || mode !== 'cloud') return;
    const existing = payload.id ? state.purchases.find((p) => p.id === payload.id) : undefined;
    const docId = existing ? existing.id : generateId('pur');
    const decimals = CURRENCY_DECIMALS[state.settings.currency] ?? 2;
    const fmt = (n: number) => formatMoney(n, state.settings.currency, state.settings.locale);
    const due = Math.max(0, diffMoney(payload.totalAmount, payload.paidAmount, decimals));

    const data: Record<string, unknown> = {
      kind: 'purchase',
      date: payload.date,
      totalAmount: payload.totalAmount,
      paidAmount: payload.paidAmount,
      paymentMethod: payload.paymentMethod,
      supplier: payload.supplier || undefined,
      note: payload.note || undefined,
    };

    if (!isOnline) {
      await queueMutationOffline({
        collectionName: 'purchases',
        docId,
        isUpdate: Boolean(existing),
        expectedUpdatedAt: existing?.updatedAt,
        data,
        audit: {
          entityType: 'purchase',
          summary: payload.supplier
            ? `${t.ledger.typeLabels.purchase} · ${payload.supplier}`
            : `${t.ledger.typeLabels.purchase} (${payload.date})`,
          before: existing ? `${fmt(existing.totalAmount)} / ${fmt(existing.paidAmount)}` : undefined,
          after: `${fmt(payload.totalAmount)} / ${fmt(payload.paidAmount)} (${t.sheet.remainingDue}: ${fmt(due)})`,
          reason: payload.editReason,
        },
      });
      return;
    }

    setIsSaving(true);
    setSaveStateLabel(t.status.saving);
    try {
      const { updatedAt, auditLog } = await cloudSaveRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'purchases',
        docId,
        isUpdate: Boolean(existing),
        expectedUpdatedAt: existing?.updatedAt,
        data,
        audit: {
          entityType: 'purchase',
          summary: payload.supplier
            ? `${t.ledger.typeLabels.purchase} · ${payload.supplier}`
            : `${t.ledger.typeLabels.purchase} (${payload.date})`,
          before: existing ? `${fmt(existing.totalAmount)} / ${fmt(existing.paidAmount)}` : undefined,
          after: `${fmt(payload.totalAmount)} / ${fmt(payload.paidAmount)} (${t.sheet.remainingDue}: ${fmt(due)})`,
          reason: payload.editReason,
        },
      });
      const savedPurchase = {
        id: docId,
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        kind: 'purchase' as const,
        date: payload.date,
        totalAmount: payload.totalAmount,
        paidAmount: payload.paidAmount,
        paymentMethod: payload.paymentMethod,
        supplier: payload.supplier || undefined,
        note: payload.note || undefined,
        createdBy: existing?.createdBy ?? state.settings.ownerName,
        createdAt: existing?.createdAt ?? updatedAt,
        updatedAt,
      };
      setState((prev) => ({
        ...prev,
        purchases: existing
          ? prev.purchases.map((p) => (p.id === docId ? savedPurchase : p))
          : [savedPurchase, ...prev.purchases],
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      handleSaveDraft(null);
      setSaveStateLabel(t.status.synced);
      setSheetOpen(false);
      showToast(existing ? msg.updated : msg.saved);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  // --- Cloud CRUD: Expenses ---
  const handleSubmitExpense = async (payload: {
    id?: string;
    date: string;
    amount: number;
    category: string;
    paymentMethod: PaymentMethod;
    isCash: boolean;
    description?: string;
    editReason?: string;
  }) => {
    if (isSaving || !currentUser || mode !== 'cloud') return;
    const existing = payload.id ? state.expenses.find((e) => e.id === payload.id) : undefined;
    const docId = existing ? existing.id : generateId('exp');
    const fmt = (n: number) => formatMoney(n, state.settings.currency, state.settings.locale);

    const data: Record<string, unknown> = {
      kind: 'expense',
      date: payload.date,
      amount: payload.amount,
      category: payload.category,
      paymentMethod: payload.paymentMethod,
      isCash: payload.paymentMethod === 'cash',
      description: payload.description || undefined,
    };

    if (!isOnline) {
      await queueMutationOffline({
        collectionName: 'expenses',
        docId,
        isUpdate: Boolean(existing),
        expectedUpdatedAt: existing?.updatedAt,
        data,
        audit: {
          entityType: 'expense',
          summary: `${t.ledger.typeLabels.expense} · ${payload.category}`,
          before: existing ? fmt(existing.amount) : undefined,
          after: `${fmt(payload.amount)} · ${payload.paymentMethod === 'cash' ? t.home.cashWord : t.home.nonCashWord}`,
          reason: payload.editReason,
        },
      });
      return;
    }

    setIsSaving(true);
    setSaveStateLabel(t.status.saving);
    try {
      const { updatedAt, auditLog } = await cloudSaveRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'expenses',
        docId,
        isUpdate: Boolean(existing),
        expectedUpdatedAt: existing?.updatedAt,
        data,
        audit: {
          entityType: 'expense',
          summary: `${t.ledger.typeLabels.expense} · ${payload.category}`,
          before: existing ? fmt(existing.amount) : undefined,
          after: `${fmt(payload.amount)} · ${payload.paymentMethod === 'cash' ? t.home.cashWord : t.home.nonCashWord}`,
          reason: payload.editReason,
        },
      });
      const savedExpense = {
        id: docId,
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        kind: 'expense' as const,
        date: payload.date,
        amount: payload.amount,
        category: payload.category,
        paymentMethod: payload.paymentMethod,
        isCash: payload.paymentMethod === 'cash',
        description: payload.description || undefined,
        createdBy: existing?.createdBy ?? state.settings.ownerName,
        createdAt: existing?.createdAt ?? updatedAt,
        updatedAt,
      };
      setState((prev) => ({
        ...prev,
        expenses: existing
          ? prev.expenses.map((e) => (e.id === docId ? savedExpense : e))
          : [savedExpense, ...prev.expenses],
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      handleSaveDraft(null);
      setSaveStateLabel(t.status.synced);
      setSheetOpen(false);
      showToast(existing ? msg.updated : msg.saved);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  // --- Cloud CRUD: Cash Movements ---
  const handleSubmitCash = async (payload: {
    id?: string;
    date: string;
    movementType: CashMovementType;
    amount: number;
    note?: string;
    editReason?: string;
  }) => {
    if (isSaving || !currentUser || mode !== 'cloud') return;
    const existing = payload.id
      ? state.cashMovements.find((c) => c.id === payload.id)
      : undefined;
    const docId = existing ? existing.id : generateId('cash');
    const fmt = (n: number) => formatMoney(n, state.settings.currency, state.settings.locale);

    const expectedAtCount =
      payload.movementType === 'cash_count'
        ? existing?.expectedAtCount ??
          computeExpectedCash(
            state.sales,
            state.returns,
            state.purchases,
            state.expenses,
            state.cashMovements,
            payload.date,
            state.settings.currency,
            state.supplierPayments ?? [],
            state.creditEntries ?? []
          ).expected
        : undefined;
    const data: Record<string, unknown> = {
      kind: 'cash',
      movementType: payload.movementType,
      date: payload.date,
      amount: payload.amount,
      expectedAtCount,
      note: payload.note || undefined,
    };

    if (!isOnline) {
      await queueMutationOffline({
        collectionName: 'cashMovements',
        docId,
        isUpdate: Boolean(existing),
        expectedUpdatedAt: existing?.updatedAt,
        data,
        audit: {
          entityType: 'cash',
          summary: `${t.ledger.typeLabels.cash} · ${t.cashType[payload.movementType]}`,
          before: existing ? fmt(existing.amount) : undefined,
          after: fmt(payload.amount),
          reason: payload.editReason,
        },
      });
      return;
    }

    setIsSaving(true);
    setSaveStateLabel(t.status.saving);
    try {
      const { updatedAt, auditLog } = await cloudSaveRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'cashMovements',
        docId,
        isUpdate: Boolean(existing),
        expectedUpdatedAt: existing?.updatedAt,
        data,
        audit: {
          entityType: 'cash',
          summary: `${t.ledger.typeLabels.cash} · ${t.cashType[payload.movementType]}`,
          before: existing ? fmt(existing.amount) : undefined,
          after: fmt(payload.amount),
          reason: payload.editReason,
        },
      });
      const savedCash = {
        id: docId,
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        kind: 'cash' as const,
        movementType: payload.movementType,
        date: payload.date,
        amount: payload.amount,
        expectedAtCount,
        note: payload.note || undefined,
        createdBy: existing?.createdBy ?? state.settings.ownerName,
        createdAt: existing?.createdAt ?? updatedAt,
        updatedAt,
      };
      setState((prev) => ({
        ...prev,
        cashMovements: existing
          ? prev.cashMovements.map((c) => (c.id === docId ? savedCash : c))
          : [savedCash, ...prev.cashMovements],
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      handleSaveDraft(null);
      setSaveStateLabel(t.status.synced);
      setSheetOpen(false);
      showToast(existing ? msg.updated : msg.saved);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveCashCount = (params: { date: string; countedAmount: number; note?: string }) => {
    void handleSubmitCash({
      date: params.date,
      movementType: 'cash_count',
      amount: params.countedAmount,
      note: params.note || t.cashType.cash_count,
    });
  };

  const confirmDeleteRecord = async () => {
    if (!deleteTarget || isSaving || !requireOnlineCloud() || !currentUser) return;
    const rec = deleteTarget;
    const fmt = (n: number) => formatMoney(n, state.settings.currency, state.settings.locale);
    const val = rec.kind === 'sale' || rec.kind === 'purchase' ? rec.totalAmount : rec.amount;
    const collectionMap = {
      sale: 'dailySummaries',
      return: 'returns',
      purchase: 'purchases',
      expense: 'expenses',
      cash: 'cashMovements',
    } as const;

    setIsSaving(true);
    try {
      const { auditLog } = await cloudDeleteRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: collectionMap[rec.kind],
        docId: rec.id,
        entityType: rec.kind,
        summary: `${t.ledger.typeLabels[rec.kind]} (${rec.date})`,
        before: fmt(val),
      });
      setState((prev) => ({
        ...prev,
        sales: rec.kind === 'sale' ? prev.sales.filter((s) => s.id !== rec.id) : prev.sales,
        returns: rec.kind === 'return' ? prev.returns.filter((r) => r.id !== rec.id) : prev.returns,
        purchases: rec.kind === 'purchase' ? prev.purchases.filter((p) => p.id !== rec.id) : prev.purchases,
        expenses: rec.kind === 'expense' ? prev.expenses.filter((e) => e.id !== rec.id) : prev.expenses,
        cashMovements:
          rec.kind === 'cash' ? prev.cashMovements.filter((c) => c.id !== rec.id) : prev.cashMovements,
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      setDeleteTarget(null);
      showToast(msg.deleted);
    } catch {
      showToast(msg.deleteFailed, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddOrUpdateStockItem = async (item: {
    id?: string;
    name: string;
    category: string;
    unit: string;
    lastCountedQty: number;
    lastCountDate: string;
    minThreshold: number;
    unitCost?: number;
    note?: string;
  }) => {
    if (isSaving || !requireOnlineCloud() || !currentUser) return;
    const existing = item.id ? state.stockItems.find((i) => i.id === item.id) : undefined;
    const itemId = existing ? existing.id : generateId('stk');

    setIsSaving(true);
    try {
      const { updatedAt, auditLog } = await cloudSaveStockItem({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        itemId,
        isUpdate: Boolean(existing),
        expectedUpdatedAt: existing?.updatedAt,
        item,
        before: existing ? `${existing.lastCountedQty} ${existing.unit}` : undefined,
      });
      const savedItem: StockItem = {
        id: itemId,
        storeId: state.settings.storeId,
        name: item.name.trim().slice(0, 140),
        category: (item.category.trim() || 'Other').slice(0, 80),
        unit: (item.unit.trim() || 'units').slice(0, 40),
        lastCountedQty: item.lastCountedQty,
        lastCountDate: item.lastCountDate,
        minThreshold: item.minThreshold,
        unitCost: item.unitCost,
        note: item.note,
        updatedAt,
      };
      setState((prev) => ({
        ...prev,
        stockItems: existing
          ? prev.stockItems.map((i) => (i.id === itemId ? savedItem : i))
          : [...prev.stockItems, savedItem],
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      showToast(existing ? msg.updated : msg.saved);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRecordStocktake = async (params: {
    itemId: string;
    countedQty: number;
    date: string;
    note?: string;
  }) => {
    const target = state.stockItems.find((i) => i.id === params.itemId);
    if (!target || isSaving || !requireOnlineCloud() || !currentUser) return;

    setIsSaving(true);
    try {
      const { stocktakeId, previousQty, updatedAt, auditLog } = await cloudRecordStocktake({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        item: target,
        countedQty: params.countedQty,
        date: params.date,
        note: params.note,
        expectedUpdatedAt: target.updatedAt,
      });
      const newStocktake = {
        id: stocktakeId,
        storeId: state.settings.storeId,
        itemId: target.id,
        itemName: target.name,
        date: params.date,
        previousQty,
        countedQty: params.countedQty,
        unit: target.unit,
        note: params.note,
        createdBy: state.settings.ownerName,
        createdAt: updatedAt,
      };
      setState((prev) => ({
        ...prev,
        stockItems: prev.stockItems.map((i) =>
          i.id === target.id
            ? { ...i, lastCountedQty: params.countedQty, lastCountDate: params.date, updatedAt }
            : i
        ),
        stocktakes: [newStocktake, ...prev.stocktakes],
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      showToast(msg.saved);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDeleteStockItem = async () => {
    if (!deleteStockTarget || isSaving || !requireOnlineCloud() || !currentUser) return;
    const target = deleteStockTarget;

    setIsSaving(true);
    try {
      const { auditLog } = await cloudDeleteRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'stockItems',
        docId: target.id,
        entityType: 'stock_item',
        summary: target.name,
        before: `${target.lastCountedQty} ${target.unit}`,
      });
      setState((prev) => ({
        ...prev,
        stockItems: prev.stockItems.filter((i) => i.id !== target.id),
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      setDeleteStockTarget(null);
      showToast(msg.deleted);
    } catch {
      showToast(msg.deleteFailed, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateSettings = async (partial: Partial<StoreSettings>): Promise<boolean> => {
    if (!requireOnlineCloud() || !currentUser) return false;
    setIsSaving(true);
    setSaveStateLabel(t.status.saving);
    try {
      await cloudUpdateStoreSettings(state.settings.storeId, currentUser.uid, partial);
      setState((prev) => {
        const nextSettings = {
          ...prev.settings,
          ...partial,
          lastLocalSaveAt: new Date().toISOString(),
        };
        if (partial.locale) setUiLocale(partial.locale);
        if (partial.currency) setUiCurrency(partial.currency);
        saveUiPrefs({ locale: nextSettings.locale, currency: nextSettings.currency });
        return { ...prev, settings: nextSettings };
      });
      setSaveStateLabel(getDictionary(partial.locale ?? state.settings.locale).status.synced);
      return true;
    } catch {
      setSaveStateLabel(t.status.saveError);
      showToast(msg.saveError, 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateEstimation = (cfg: ProfitEstimationConfig) => {
    void handleUpdateSettings({ profitEstimation: cfg });
    showToast(cfg.enabled ? msg.marginEnabled : msg.marginHidden);
  };

  const handleSavePeriodSnapshot = async (snapshot: {
    id: string;
    start: string;
    end: string;
    openingStockValue: number;
    closingStockValue: number;
  }) => {
    if (isSaving || !requireOnlineCloud() || !currentUser) return;
    const exists = Boolean((state.periodSnapshots ?? []).some((s) => s.id === snapshot.id));
    setIsSaving(true);
    setSaveStateLabel(t.status.saving);
    try {
      const { snapshot: saved, auditLog } = await cloudSavePeriodSnapshot({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        snapshotId: snapshot.id,
        start: snapshot.start,
        end: snapshot.end,
        openingStockValue: snapshot.openingStockValue,
        closingStockValue: snapshot.closingStockValue,
        exists,
      });
      setState((prev) => {
        const list = prev.periodSnapshots ?? [];
        return {
          ...prev,
          periodSnapshots: exists
            ? list.map((s) => (s.id === saved.id ? saved : s))
            : [saved, ...list],
          auditLogs: [auditLog, ...prev.auditLogs],
        };
      });
      setSaveStateLabel(t.status.synced);
      showToast(msg.marginEnabled);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeletePeriodSnapshot = async (snapshotId: string) => {
    if (isSaving || !requireOnlineCloud() || !currentUser) return;
    setIsSaving(true);
    try {
      const { auditLog } = await cloudDeleteRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'periodSnapshots',
        docId: snapshotId,
        entityType: 'period_snapshot',
        summary: `Stock valuation (${snapshotId})`,
      });
      setState((prev) => ({
        ...prev,
        periodSnapshots: (prev.periodSnapshots ?? []).filter((s) => s.id !== snapshotId),
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      showToast(msg.marginHidden);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRecordSupplierPayment = async (payload: {
    purchase: PurchaseRecord;
    date: string;
    amount: number;
    paymentMethod: PaymentMethod;
    note?: string;
  }) => {
    if (isSaving || !requireOnlineCloud() || !currentUser) return;
    const docId = generateId('spay');
    const fmt = (n: number) => formatMoney(n, state.settings.currency, state.settings.locale);
    setIsSaving(true);
    setSaveStateLabel(t.status.saving);
    try {
      const data: Record<string, unknown> = {
        kind: 'supplier_payment',
        purchaseId: payload.purchase.id,
        supplierName: payload.purchase.supplier || undefined,
        date: payload.date,
        amount: payload.amount,
        paymentMethod: payload.paymentMethod,
        note: payload.note || undefined,
      };
      const { updatedAt, auditLog } = await cloudSaveRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'supplierPayments',
        docId,
        isUpdate: false,
        data,
        audit: {
          entityType: 'supplier_payment',
          summary: `${payload.purchase.supplier || t.ledger.typeLabels.purchase} (${payload.date})`,
          after: fmt(payload.amount),
          reason: payload.note,
        },
      });
      const savedPayment: SupplierPayment = {
        id: docId,
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        kind: 'supplier_payment',
        purchaseId: payload.purchase.id,
        supplierName: payload.purchase.supplier || undefined,
        date: payload.date,
        amount: payload.amount,
        paymentMethod: payload.paymentMethod,
        note: payload.note || undefined,
        createdBy: state.settings.ownerName,
        createdAt: updatedAt,
        updatedAt,
      };
      setState((prev) => ({
        ...prev,
        supplierPayments: [savedPayment, ...(prev.supplierPayments ?? [])],
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      setSaveStateLabel(t.status.synced);
      showToast(msg.saved);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSupplierPayment = async (payment: SupplierPayment) => {
    if (isSaving || !requireOnlineCloud() || !currentUser) return;
    const fmt = (n: number) => formatMoney(n, state.settings.currency, state.settings.locale);
    setIsSaving(true);
    try {
      const { auditLog } = await cloudDeleteRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'supplierPayments',
        docId: payment.id,
        entityType: 'supplier_payment',
        summary: `${payment.supplierName || t.ledger.typeLabels.purchase} (${payment.date})`,
        before: fmt(payment.amount),
      });
      setState((prev) => ({
        ...prev,
        supplierPayments: (prev.supplierPayments ?? []).filter((sp) => sp.id !== payment.id),
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      showToast(msg.deleted);
    } catch {
      showToast(msg.deleteFailed, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // --- Cloud CRUD: Customers & Credit Book (Phase 5) ---
  const handleSaveCustomer = async (payload: {
    id?: string;
    name: string;
    phone?: string;
    note?: string;
    status: 'active' | 'archived';
  }) => {
    if (isSaving || !requireOnlineCloud() || !currentUser) return;
    const existing = payload.id ? (state.customers ?? []).find((c) => c.id === payload.id) : undefined;
    const docId = existing ? existing.id : generateId('cust');
    setIsSaving(true);
    try {
      const data: Record<string, unknown> = {
        name: payload.name.trim().slice(0, 140),
        phone: payload.phone || undefined,
        note: payload.note || undefined,
        status: payload.status,
      };
      const { updatedAt, auditLog } = await cloudSaveRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'customers',
        docId,
        isUpdate: Boolean(existing),
        expectedUpdatedAt: existing?.updatedAt,
        data,
        audit: {
          entityType: 'customer',
          summary: payload.name.trim(),
          before: existing?.name,
          after: payload.name.trim(),
        },
      });
      const savedCustomer: Customer = {
        id: docId,
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        name: payload.name.trim().slice(0, 140),
        phone: payload.phone || undefined,
        note: payload.note || undefined,
        status: payload.status,
        createdBy: existing?.createdBy ?? state.settings.ownerName,
        createdAt: existing?.createdAt ?? updatedAt,
        updatedAt,
      };
      setState((prev) => ({
        ...prev,
        customers: existing
          ? (prev.customers ?? []).map((c) => (c.id === docId ? savedCustomer : c))
          : [savedCustomer, ...(prev.customers ?? [])],
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      setSaveStateLabel(t.status.synced);
      showToast(existing ? msg.updated : msg.saved);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCustomer = async (customer: Customer) => {
    if (isSaving || !requireOnlineCloud() || !currentUser) return;
    setIsSaving(true);
    try {
      const { auditLog } = await cloudDeleteRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'customers',
        docId: customer.id,
        entityType: 'customer',
        summary: customer.name,
        before: customer.name,
      });
      setState((prev) => ({
        ...prev,
        customers: (prev.customers ?? []).filter((c) => c.id !== customer.id),
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      setSaveStateLabel(t.status.synced);
      showToast(msg.deleted);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveCreditEntry = async (payload: {
    customer: Customer;
    kind: 'credit_given' | 'repayment';
    date: string;
    amount: number;
    paymentMethod?: 'cash' | 'card' | 'transfer';
    note?: string;
  }) => {
    if (isSaving || !requireOnlineCloud() || !currentUser) return;
    const docId = generateId('crd');
    const fmt = (n: number) => formatMoney(n, state.settings.currency, state.settings.locale);
    setIsSaving(true);
    try {
      const data: Record<string, unknown> = {
        customerId: payload.customer.id,
        kind: payload.kind,
        date: payload.date,
        amount: payload.amount,
        paymentMethod: payload.kind === 'repayment' ? payload.paymentMethod ?? 'cash' : undefined,
        note: payload.note || undefined,
      };
      const { updatedAt, auditLog } = await cloudSaveRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'creditEntries',
        docId,
        isUpdate: false,
        data,
        audit: {
          entityType: 'credit_entry',
          summary: `${payload.customer.name} · ${payload.kind === 'repayment' ? 'Repayment' : 'Credit'} (${payload.date})`,
          after: fmt(payload.amount),
          reason: payload.note,
        },
      });
      const savedEntry: CreditEntry = {
        id: docId,
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        customerId: payload.customer.id,
        kind: payload.kind,
        date: payload.date,
        amount: payload.amount,
        paymentMethod: payload.kind === 'repayment' ? payload.paymentMethod ?? 'cash' : undefined,
        note: payload.note || undefined,
        createdBy: state.settings.ownerName,
        createdAt: updatedAt,
        updatedAt,
      };
      setState((prev) => ({
        ...prev,
        creditEntries: [savedEntry, ...(prev.creditEntries ?? [])],
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      setSaveStateLabel(t.status.synced);
      showToast(msg.saved);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCreditEntry = async (entry: CreditEntry) => {
    if (isSaving || !requireOnlineCloud() || !currentUser) return;
    const fmt = (n: number) => formatMoney(n, state.settings.currency, state.settings.locale);
    setIsSaving(true);
    try {
      const { auditLog } = await cloudDeleteRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'creditEntries',
        docId: entry.id,
        entityType: 'credit_entry',
        summary: `${entry.kind} (${entry.date})`,
        before: fmt(entry.amount),
      });
      setState((prev) => ({
        ...prev,
        creditEntries: (prev.creditEntries ?? []).filter((c) => c.id !== entry.id),
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      setSaveStateLabel(t.status.synced);
      showToast(msg.deleted);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  // --- Cloud CRUD: Suppliers & Merge (Phase 6) ---
  const handleSaveSupplier = async (payload: {
    id?: string;
    name: string;
    phone?: string;
    note?: string;
    status: 'active' | 'archived';
  }) => {
    if (isSaving || !requireOnlineCloud() || !currentUser) return;
    const existing = payload.id ? (state.suppliers ?? []).find((s) => s.id === payload.id) : undefined;
    const docId = existing ? existing.id : generateId('sup');
    setIsSaving(true);
    try {
      const data: Record<string, unknown> = {
        name: payload.name.trim().slice(0, 140),
        phone: payload.phone || undefined,
        note: payload.note || undefined,
        status: payload.status,
      };
      const { updatedAt, auditLog } = await cloudSaveRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'suppliers',
        docId,
        isUpdate: Boolean(existing),
        expectedUpdatedAt: existing?.updatedAt,
        data,
        audit: {
          entityType: 'supplier',
          summary: payload.name.trim(),
          before: existing?.name,
          after: payload.name.trim(),
        },
      });
      const savedSupplier: Supplier = {
        id: docId,
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        name: payload.name.trim().slice(0, 140),
        phone: payload.phone || undefined,
        note: payload.note || undefined,
        status: payload.status,
        createdBy: existing?.createdBy ?? state.settings.ownerName,
        createdAt: existing?.createdAt ?? updatedAt,
        updatedAt,
      };
      setState((prev) => ({
        ...prev,
        suppliers: existing
          ? (prev.suppliers ?? []).map((s) => (s.id === docId ? savedSupplier : s))
          : [savedSupplier, ...(prev.suppliers ?? [])],
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      setSaveStateLabel(t.status.synced);
      showToast(existing ? msg.updated : msg.saved);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSupplier = async (supplier: Supplier) => {
    if (isSaving || !requireOnlineCloud() || !currentUser) return;
    setIsSaving(true);
    try {
      const { auditLog } = await cloudDeleteRecord({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        collectionName: 'suppliers',
        docId: supplier.id,
        entityType: 'supplier',
        summary: supplier.name,
        before: supplier.name,
      });
      setState((prev) => ({
        ...prev,
        suppliers: (prev.suppliers ?? []).filter((s) => s.id !== supplier.id),
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
      setSaveStateLabel(t.status.synced);
      showToast(msg.deleted);
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleMergeSuppliers = async (params: {
    sourceName: string;
    sourceSupplierId?: string;
    targetName: string;
  }) => {
    if (isSaving || !requireOnlineCloud() || !currentUser) return;
    setIsSaving(true);
    try {
      const result = await cloudMergeSupplierPurchases({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        sourceName: params.sourceName,
        sourceSupplierId: params.sourceSupplierId,
        targetName: params.targetName,
      });
      await refreshCloudFromServer();
      setSaveStateLabel(t.status.synced);
      showToast(
        activeLocale === 'fr'
          ? `Fournisseurs fusionnés (${result.updatedPurchases} achat(s), ${result.updatedPayments} règlement(s)).`
          : activeLocale === 'it'
            ? `Fornitori uniti (${result.updatedPurchases} acquisto/i, ${result.updatedPayments} pagamento/i).`
            : activeLocale === 'ar'
              ? `تم دمج الموردين (${result.updatedPurchases} عملية شراء، ${result.updatedPayments} دفعة).`
              : `Suppliers merged (${result.updatedPurchases} purchase(s), ${result.updatedPayments} payment(s)).`
      );
    } catch (err) {
      await handleCloudMutationError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildLedgerCsv(state);
    triggerDownload(
      `livret-export-${getLocalDateISO(state.settings.timezone)}.csv`,
      csv,
      'text/csv;charset=utf-8;'
    );
    showToast(msg.csvExported);
  };

  const handleExportJson = () => {
    triggerDownload(
      `livret-backup-${getLocalDateISO(state.settings.timezone)}.json`,
      buildVersionedBackupJson(state),
      'application/json;charset=utf-8;'
    );
    showToast(msg.jsonExported);
  };

  const handleRestoreBackup = async (
    payload: LivretBackupPayload,
    restoreMode: 'skip_duplicates' | 'replace_matching'
  ): Promise<{ written: number; skipped: number; skippedOrphans: number } | null> => {
    if (isSaving || !currentUser || !state.settings.storeId) return null;
    if (!isOnline) {
      showToast(
        activeLocale === 'fr'
          ? 'Connexion internet requise pour restaurer une sauvegarde.'
          : activeLocale === 'it'
            ? 'Connessione internet necessaria per ripristinare un backup.'
            : activeLocale === 'ar'
              ? 'يلزم اتصال بالإنترنت لاستعادة نسخة احتياطية.'
              : 'Internet connection is required to restore a backup.',
        'error'
      );
      return null;
    }
    setIsSaving(true);
    try {
      const result = await cloudRestoreBackup({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        payload,
        mode: restoreMode,
        existingIds: {
          sales: new Set(state.sales.map((i) => i.id)),
          returns: new Set(state.returns.map((i) => i.id)),
          purchases: new Set(state.purchases.map((i) => i.id)),
          supplierPayments: new Set((state.supplierPayments ?? []).map((i) => i.id)),
          expenses: new Set(state.expenses.map((i) => i.id)),
          cashMovements: new Set(state.cashMovements.map((i) => i.id)),
          stockItems: new Set(state.stockItems.map((i) => i.id)),
          stocktakes: new Set(state.stocktakes.map((i) => i.id)),
          periodSnapshots: new Set((state.periodSnapshots ?? []).map((i) => i.id)),
          customers: new Set((state.customers ?? []).map((i) => i.id)),
          creditEntries: new Set((state.creditEntries ?? []).map((i) => i.id)),
          suppliers: new Set((state.suppliers ?? []).map((i) => i.id)),
        },
      });
      await refreshCloudFromServer();
      setSaveStateLabel(t.status.synced);
      showToast(
        activeLocale === 'fr'
          ? `Sauvegarde restaurée : ${result.written} écriture(s), ${result.skipped} ignorée(s).`
          : activeLocale === 'it'
            ? `Backup ripristinato: ${result.written} record scritti, ${result.skipped} saltati.`
            : activeLocale === 'ar'
              ? `تمت استعادة النسخة الاحتياطية: تم حفظ ${result.written} سجل وتجاهل ${result.skipped}.`
              : `Backup restored: ${result.written} written, ${result.skipped} skipped.`
      );
      return result;
    } catch (err) {
      await handleCloudMutationError(err);
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const handleImportStockCsv = async (items: ParsedStockCsvRow[]): Promise<number | null> => {
    if (isSaving || !currentUser || !state.settings.storeId || items.length === 0) return null;
    if (!isOnline) {
      showToast(
        activeLocale === 'fr'
          ? 'Connexion internet requise pour importer un fichier CSV.'
          : activeLocale === 'it'
            ? 'Connessione internet necessaria per importare un CSV.'
            : activeLocale === 'ar'
              ? 'يلزم اتصال بالإنترنت لاستيراد ملف CSV.'
              : 'Internet connection is required to import a CSV file.',
        'error'
      );
      return null;
    }
    setIsSaving(true);
    try {
      const { imported } = await cloudImportStockItems({
        storeId: state.settings.storeId,
        ownerUid: currentUser.uid,
        actor: state.settings.ownerName,
        items,
      });
      await refreshCloudFromServer();
      setSaveStateLabel(t.status.synced);
      showToast(
        activeLocale === 'fr'
          ? `${imported} article(s) importé(s).`
          : activeLocale === 'it'
            ? `${imported} articolo/i importato/i.`
            : activeLocale === 'ar'
              ? `تم استيراد ${imported} صنف من المخزون.`
              : `${imported} stock item(s) imported.`
      );
      return imported;
    } catch (err) {
      await handleCloudMutationError(err);
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  // --- Render Auth Loading / Welcome Gates ---
  if (!authReady || mode === 'loading_cloud') {
    return (
      <div className="min-h-screen bg-[#F6F7F6] livret-ledger-grid flex flex-col items-center justify-center gap-4 p-6">
        <LivretSymbol size={44} variant="primary" title="Livret" />
        <div className="flex items-center gap-2 text-sm text-[#43514D]">
          <Loader2 className="w-4 h-4 text-[#16423C] animate-spin" />
          <p>{mode === 'loading_cloud' ? t.status.loadingStore : t.status.initializing}</p>
        </div>
      </div>
    );
  }

  if (mode === 'access_denied') {
    return (
      <>
        <AccessGateScreen
          locale={activeLocale}
          email={accessDeniedEmail || (currentUser?.email ?? '')}
          status={accessDeniedStatus}
          checking={checkingAccess}
          onRetry={() => {
            if (currentUser) void loadAuthenticatedWorkspace(currentUser);
          }}
          onSignOut={handleSignOut}
        />
        <ToastNotification
          message={toast?.message ?? null}
          tone={toast?.tone}
          closeLabel={t.actions.close}
          onDismiss={() => setToast(null)}
        />
      </>
    );
  }

  if (mode === 'load_error') {
    const retryLabel =
      activeLocale === 'fr'
        ? 'Réessayer'
        : activeLocale === 'it'
          ? 'Riprova'
          : activeLocale === 'ar'
            ? 'إعادة المحاولة'
            : 'Retry';
    const title =
      activeLocale === 'fr'
        ? 'Impossible de charger votre boutique'
        : activeLocale === 'it'
          ? 'Impossibile caricare il negozio'
          : activeLocale === 'ar'
            ? 'تعذّر تحميل متجرك'
            : 'Could not load your shop';
    return (
      <div className="min-h-screen bg-[#F4F5F3] livret-ledger-grid-fade flex items-center justify-center p-6">
        <div className="relative z-10 w-full max-w-md bg-white border border-[#E1E5E0] rounded-2xl p-6 sm:p-8 shadow-[0_2px_6px_rgba(17,26,24,0.035),0_20px_44px_-18px_rgba(15,24,22,0.12)] text-center space-y-5">
          <div className="flex justify-center">
            <LivretSymbol size={44} variant="primary" title="Livret" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-medium text-[#111A18] tracking-[-0.02em]">{title}</h1>
            <p className="text-sm text-[#3F4D49] leading-[1.6]">
              {cloudError || msg.cloudLoadError}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                if (currentUser) void loadAuthenticatedWorkspace(currentUser);
                else setMode('welcome');
              }}
              className="w-full sm:w-auto min-h-[44px] px-5 livret-btn-primary text-sm font-medium rounded-[10px] cursor-pointer"
            >
              {retryLabel}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full sm:w-auto min-h-[44px] px-5 bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] text-[#111A18] text-sm font-medium rounded-[10px] transition-colors cursor-pointer active:scale-[0.985]"
            >
              {t.actions.signOut}
            </button>
          </div>
        </div>
        <ToastNotification
          message={toast?.message ?? null}
          tone={toast?.tone}
          closeLabel={t.actions.close}
          onDismiss={() => setToast(null)}
        />
      </div>
    );
  }

  if (mode === 'welcome') {
    return (
      <>
        {cloudError && (
          <div className="bg-[#FEF2F2] border-b border-[#F5C6C6] text-[#A62626] px-4 py-2.5 text-xs font-medium text-center">
            {cloudError}
          </div>
        )}
        <WelcomeScreen
          initialLocale={activeLocale}
          initialCurrency={activeCurrency}
          confirmEmailPending={confirmEmailPending}
          externalError={emailLinkError}
          onLocaleChange={handleWelcomeLocaleChange}
          onCurrencyChange={handleWelcomeCurrencyChange}
          onSendEmailLink={handleSendEmailLink}
          onCompleteCrossDeviceEmailLink={handleCompleteCrossDeviceEmailLink}
          onCancelCrossDeviceEmailLink={handleCancelCrossDeviceEmailLink}
          onAuthReady={(params) => {
            pendingAuthParamsRef.current = params;
          }}
        />
        <ToastNotification
          message={toast?.message ?? null}
          tone={toast?.tone}
          closeLabel={t.actions.close}
          onDismiss={() => setToast(null)}
        />
      </>
    );
  }

  const syncStatusText = isSyncingQueue
    ? state.settings.locale === 'fr'
      ? 'Synchronisation…'
      : state.settings.locale === 'it'
        ? 'Sincronizzazione…'
        : state.settings.locale === 'ar'
          ? 'جارٍ المزامنة…'
          : 'Syncing queue…'
    : queueSummary.conflict > 0
      ? state.settings.locale === 'fr'
        ? `${queueSummary.conflict} conflit(s)`
        : state.settings.locale === 'it'
          ? `${queueSummary.conflict} conflitto/i`
          : state.settings.locale === 'ar'
            ? `${queueSummary.conflict} تعارض`
            : `${queueSummary.conflict} conflict(s)`
      : queueSummary.total > 0
        ? state.settings.locale === 'fr'
          ? `${queueSummary.total} en attente`
          : state.settings.locale === 'it'
            ? `${queueSummary.total} in attesa`
            : state.settings.locale === 'ar'
              ? `${queueSummary.total} بانتظار المزامنة`
              : `${queueSummary.total} pending sync`
        : !isOnline
          ? t.status.offline
          : isSaving
            ? t.status.saving
            : saveStateLabel || t.status.synced;

  const contactsNavLabel =
    state.settings.locale === 'fr'
      ? 'Crédits & Fournisseurs'
      : state.settings.locale === 'it'
        ? 'Crediti & Fornitori'
        : state.settings.locale === 'ar'
          ? 'الديون والموردون'
          : 'Credit & Suppliers';

  const desktopNavItems: Array<{
    id: AppView;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'ledger', label: t.nav.ledger, icon: ClipboardList },
    { id: 'contacts', label: contactsNavLabel, icon: Users },
    { id: 'cash', label: t.nav.cash, icon: Wallet },
    { id: 'stock', label: t.nav.stock, icon: Boxes, badge: stockAlertsCount },
    { id: 'reports', label: t.nav.reports, icon: BarChart3 },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const pageTitles: Record<AppView, string> = {
    home: t.nav.home,
    ledger: t.nav.ledger,
    contacts: contactsNavLabel,
    cash: t.nav.cash,
    stock: t.nav.stock,
    reports: t.nav.reports,
    settings: t.nav.settings,
  };

  return (
    <div dir={activeLocale === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F4F5F3] text-[#111A18] flex overflow-x-hidden">
      {/* Desktop Architectural Obsidian-Pine Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0F1816] text-white z-30 border-e border-[#21302C] print:hidden">
        <div className="h-16 px-5 flex items-center border-b border-white/[0.07]">
          <button
            type="button"
            onClick={() => setActiveView('home')}
            className="flex items-center cursor-pointer"
            aria-label="Livret"
          >
            <LivretLogo variant="dark-bg" size="md" />
          </button>
        </div>

        <div className="px-4 pt-5 pb-3">
          <button
            type="button"
            onClick={() => openQuickAdd()}
            className="w-full min-h-[44px] px-4 py-2.5 bg-[#16423C] hover:bg-[#1D554D] text-white text-sm font-medium rounded-[10px] transition-[background-color,transform,box-shadow] active:scale-[0.985] flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer border border-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_12px_-6px_rgba(0,0,0,0.4)]"
          >
            <Plus className="w-4 h-4" strokeWidth={2.3} />
            <span>{t.nav.add}</span>
          </button>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto" aria-label={msg.mainNavLabel}>
          {desktopNavItems.map(({ id, label, icon: Icon, badge }, idx) => {
            const active = activeView === id;
            const addGroupGap = idx === 5;
            return (
              <React.Fragment key={id}>
                {addGroupGap && (
                  <div className="my-2.5 mx-2 h-px bg-white/[0.07]" aria-hidden="true" />
                )}
                <button
                  type="button"
                  onClick={() => setActiveView(id)}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-[10px] flex items-center justify-between gap-2 text-[13.5px] font-medium transition-colors whitespace-nowrap cursor-pointer border ${
                    active
                      ? 'bg-white/[0.09] border-white/[0.08] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                      : 'border-transparent text-white/65 hover:bg-white/[0.045] hover:text-white/95'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#CFA25B]' : 'text-white/55'}`} />
                    <span className="truncate">{label}</span>
                  </span>
                  {typeof badge === 'number' && badge > 0 && (
                    <span className="text-xs font-mono font-semibold text-[#E5B869] tabular-nums shrink-0">
                      {badge}
                    </span>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/[0.07] bg-white/[0.02]">
          <p className="text-sm font-medium text-white truncate">{state.settings.storeName}</p>
          <p className="text-xs text-white/60 mt-0.5 truncate">
            {currentUser?.email || state.settings.ownerName}
          </p>
          <p className="text-[11px] text-[#9AC2B8] mt-2.5">{syncStatusText}</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:ps-64 print:ps-0">
        {!isOnline && (
          <div className="bg-[#FDF8EE] border-b border-[#EAD5AE] text-[#9A6012] px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 print:hidden">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>{msg.offlineBanner}</span>
          </div>
        )}
        {queueSummary.total > 0 && (
          <div className="bg-[#F2F6F5] border-b border-[#CBD7D3] text-[#16423C] px-4 py-2 text-xs flex flex-wrap items-center justify-center gap-3 print:hidden">
            <span className="font-medium">
              {queueSummary.conflict > 0
                ? state.settings.locale === 'fr'
                  ? `${queueSummary.total} écriture(s) non synchronisée(s) (${queueSummary.conflict} conflit).`
                  : state.settings.locale === 'it'
                    ? `${queueSummary.total} registrazione/i non sincronizzata/e (${queueSummary.conflict} conflitto).`
                    : state.settings.locale === 'ar'
                      ? `${queueSummary.total} عملية غير متزامنة (${queueSummary.conflict} تعارض).`
                      : `${queueSummary.total} record(s) not yet synced (${queueSummary.conflict} conflict).`
                : state.settings.locale === 'fr'
                  ? `${queueSummary.total} écriture(s) enregistrée(s) localement en attente de synchronisation.`
                  : state.settings.locale === 'it'
                    ? `${queueSummary.total} registrazione/i salvata/e localmente in attesa di sincronizzazione.`
                    : state.settings.locale === 'ar'
                      ? `${queueSummary.total} عملية محفوظة محلياً بانتظار المزامنة.`
                      : `${queueSummary.total} record(s) saved offline, waiting to sync.`}
            </span>
            {isOnline && (queueSummary.pending > 0 || queueSummary.failed > 0) && (
              <button
                type="button"
                disabled={isSyncingQueue}
                onClick={() => void flushOfflineQueue(true)}
                className="px-2.5 py-1 rounded-md bg-[#16423C] text-white font-medium hover:bg-[#0E2F2B] disabled:opacity-60 cursor-pointer"
              >
                {state.settings.locale === 'fr'
                  ? 'Synchroniser'
                  : state.settings.locale === 'it'
                    ? 'Sincronizza'
                    : state.settings.locale === 'ar'
                      ? 'مزامنة الآن'
                      : 'Sync now'}
              </button>
            )}
            {queueSummary.conflict > 0 && (
              <button
                type="button"
                onClick={() => {
                  const firstConflict = queuedMutations.find((m) => m.status === 'conflict');
                  if (!firstConflict || !currentUser) return;
                  void offlineQueue.discard(firstConflict.id, currentUser.uid).then(async () => {
                    setQueuedMutations(await offlineQueue.list(currentUser.uid));
                    await refreshCloudFromServer();
                  });
                }}
                className="px-2.5 py-1 rounded-md border border-[#9A6012] text-[#9A6012] bg-white font-medium hover:bg-[#FDF8EE] cursor-pointer"
              >
                {state.settings.locale === 'fr'
                  ? 'Ignorer le conflit'
                  : state.settings.locale === 'it'
                    ? 'Scarta conflitto'
                    : state.settings.locale === 'ar'
                      ? 'تجاهل التعارض'
                      : 'Discard conflict'}
              </button>
            )}
          </div>
        )}

        {/* Mobile / Tablet Sticky Header */}
        <header className="lg:hidden sticky top-0 z-20 h-14 px-4 bg-[#F4F5F3]/90 backdrop-blur-md border-b border-[#E1E5E0] flex items-center justify-between gap-3 print:hidden">
          <button
            type="button"
            onClick={() => setActiveView('home')}
            className="min-h-[44px] flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <LivretSymbol size={28} variant="primary" />
            <span className="font-display text-base font-medium text-[#111A18] truncate tracking-[-0.015em]">
              {pageTitles[activeView]}
            </span>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setActiveView('contacts')}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[10px] cursor-pointer transition-colors ${
                activeView === 'contacts'
                  ? 'bg-[#EAF1EF] text-[#16423C]'
                  : 'text-[#3F4D49] hover:bg-[#E7EBE8]'
              }`}
              aria-label={contactsNavLabel}
            >
              <Users className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveView('cash')}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[10px] cursor-pointer transition-colors ${
                activeView === 'cash'
                  ? 'bg-[#EAF1EF] text-[#16423C]'
                  : 'text-[#3F4D49] hover:bg-[#E7EBE8]'
              }`}
              aria-label={t.nav.cash}
            >
              <Wallet className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveView('settings')}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[10px] cursor-pointer transition-colors ${
                activeView === 'settings'
                  ? 'bg-[#EAF1EF] text-[#16423C]'
                  : 'text-[#3F4D49] hover:bg-[#E7EBE8]'
              }`}
              aria-label={t.nav.settings}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-28 lg:pb-12 max-w-6xl w-full mx-auto">
          {activeView === 'home' && (
            <HomeView
              state={state}
              onQuickAdd={(type) => openQuickAdd(type)}
              onEditRecord={openEditRecord}
              onNavigate={setActiveView}
              onUpdateSettings={handleUpdateSettings}
            />
          )}
          {activeView === 'ledger' && (
            <LedgerView
              state={state}
              truncatedCollections={truncatedCollections}
              onLoadOlder={handleLoadOlderRecords}
              isLoadingOlder={isLoadingOlder}
              onQuickAdd={(type) => openQuickAdd(type)}
              onEditRecord={openEditRecord}
              onDeleteRecord={(rec) => setDeleteTarget(rec)}
              onRecordSupplierPayment={handleRecordSupplierPayment}
              onDeleteSupplierPayment={(sp) =>
                setPendingEntityDelete({ kind: 'supplier_payment', item: sp })
              }
              onExportCsv={handleExportCsv}
            />
          )}
          {activeView === 'contacts' && (
            <ContactsView
              state={state}
              onSaveCustomer={handleSaveCustomer}
              onDeleteCustomer={(customer) =>
                setPendingEntityDelete({ kind: 'customer', item: customer })
              }
              onSaveCreditEntry={handleSaveCreditEntry}
              onDeleteCreditEntry={(entry) =>
                setPendingEntityDelete({ kind: 'credit_entry', item: entry })
              }
              onSaveSupplier={handleSaveSupplier}
              onDeleteSupplier={(supplier) =>
                setPendingEntityDelete({ kind: 'supplier', item: supplier })
              }
              onMergeSuppliers={handleMergeSuppliers}
              onOpenLedger={() => setActiveView('ledger')}
            />
          )}
          {activeView === 'cash' && (
            <CashView
              state={state}
              onQuickAdd={(type) => openQuickAdd(type)}
              onSaveCashCount={handleSaveCashCount}
              onEditRecord={openEditRecord}
              onDeleteRecord={(rec) => setDeleteTarget(rec)}
            />
          )}
          {activeView === 'stock' && (
            <StockView
              state={state}
              onAddOrUpdateItem={handleAddOrUpdateStockItem}
              onRecordStocktake={handleRecordStocktake}
              onDeleteItem={(item) => setDeleteStockTarget(item)}
              onImportStockCsv={handleImportStockCsv}
            />
          )}
          {activeView === 'reports' && (
            <ReportsView
              state={state}
              truncatedCollections={truncatedCollections}
              onLoadOlder={handleLoadOlderRecords}
              isLoadingOlder={isLoadingOlder}
              onSavePeriodSnapshot={handleSavePeriodSnapshot}
              onDeletePeriodSnapshot={handleDeletePeriodSnapshot}
              onUpdateEstimation={handleUpdateEstimation}
              onExportCsv={handleExportCsv}
            />
          )}
          {activeView === 'settings' && (
            <SettingsView
              settings={state.settings}
              existingState={state}
              userEmail={currentUser?.email}
              isAppOwner={isAppOwner}
              ownerUid={currentUser?.uid ?? null}
              isSaving={isSaving}
              onUpdateSettings={handleUpdateSettings}
              onNotify={showToast}
              onExportCsv={handleExportCsv}
              onExportJson={handleExportJson}
              onRestoreBackup={handleRestoreBackup}
              onSignOut={handleSignOut}
              onRequestDeleteAccount={() => setDeleteAccountOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Dedicated Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E1E5E0] shadow-[0_-4px_20px_-10px_rgba(15,24,22,0.08)] pb-safe print:hidden"
        aria-label={msg.mobileNavLabel}
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {[
            { id: 'home' as AppView, label: t.nav.home, icon: Home },
            { id: 'ledger' as AppView, label: t.nav.ledger, icon: ClipboardList },
          ].map(({ id, label, icon: Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveView(id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
                  active ? 'text-[#16423C]' : 'text-[#606F6A]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.75} />
                <span className="truncate max-w-full px-1">{label}</span>
              </button>
            );
          })}

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => openQuickAdd()}
              className="w-12 h-12 -mt-4 rounded-2xl livret-btn-primary shadow-[0_8px_20px_-6px_rgba(22,66,60,0.5)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
              aria-label={t.nav.add}
            >
              <Plus className="w-6 h-6" strokeWidth={2.4} />
            </button>
          </div>

          {[
            { id: 'stock' as AppView, label: t.nav.stock, icon: Boxes },
            { id: 'reports' as AppView, label: t.nav.reports, icon: BarChart3 },
          ].map(({ id, label, icon: Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveView(id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
                  active ? 'text-[#16423C]' : 'text-[#606F6A]'
                }`}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.75} />
                  {id === 'stock' && stockAlertsCount > 0 && (
                    <span
                      className="absolute -top-0.5 -end-1 w-2 h-2 rounded-full bg-[#B0803B] ring-2 ring-white"
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span className="truncate max-w-full px-1">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Unified Quick Entry / Edit Sheet */}
      <QuickEntrySheet
        open={sheetOpen}
        isSaving={isSaving}
        initialType={sheetInitialType}
        editRecord={editingRecord}
        currency={state.settings.currency}
        locale={state.settings.locale}
        timezone={state.settings.timezone}
        expenseCategories={state.settings.expenseCategories}
        expectedCash={cashInfo.expected}
        existingState={state}
        draft={draft}
        onSaveDraft={handleSaveDraft}
        onClose={() => setSheetOpen(false)}
        onSubmitSale={handleSubmitSale}
        onSubmitReturn={handleSubmitReturn}
        onSubmitPurchase={handleSubmitPurchase}
        onSubmitExpense={handleSubmitExpense}
        onSubmitCash={handleSubmitCash}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={msg.deleteEntryTitle}
        description={msg.deleteEntryDesc}
        confirmLabel={t.actions.delete}
        cancelLabel={t.actions.cancel}
        destructive
        onConfirm={confirmDeleteRecord}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteStockTarget)}
        title={msg.deleteItemTitle}
        description={msg.deleteItemDesc}
        confirmLabel={t.actions.delete}
        cancelLabel={t.actions.cancel}
        destructive
        onConfirm={confirmDeleteStockItem}
        onCancel={() => setDeleteStockTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteAccountOpen)}
        title={msg.deleteAccountTitle}
        description={msg.deleteAccountDesc}
        confirmLabel={t.actions.deleteAccount}
        cancelLabel={t.actions.cancel}
        destructive
        onConfirm={confirmDeleteAccount}
        onCancel={() => setDeleteAccountOpen(false)}
      />

      {(() => {
        if (!pendingEntityDelete) return null;
        const loc = state.settings.locale;
        const fmt = (n: number) => formatMoney(n, state.settings.currency, loc);
        let title = '';
        let description = '';
        if (pendingEntityDelete.kind === 'customer') {
          const c = pendingEntityDelete.item;
          const linkedCount = (state.creditEntries ?? []).filter((e) => e.customerId === c.id).length;
          title =
            loc === 'fr'
              ? `Supprimer « ${c.name} » ?`
              : loc === 'it'
                ? `Eliminare « ${c.name} »?`
                : loc === 'ar'
                  ? `هل تريد حذف «${c.name}»؟`
                  : `Delete "${c.name}"?`;
          if (linkedCount > 0) {
            description =
              loc === 'fr'
                ? `${linkedCount} écriture(s) de crédit sont liées à ce client. La suppression le retire du répertoire tout en conservant ses écritures dans l'historique et les totaux. Préférez l'archiver si vous souhaitez garder son suivi complet.`
                : loc === 'it'
                  ? `${linkedCount} movimento/i di credito sono collegati a questo cliente. L'eliminazione lo rimuove dall'elenco ma conserva i movimenti nello storico e nei totali. Valuta di archiviarlo invece.`
                  : loc === 'ar'
                    ? `يوجد ${linkedCount} قيد دين مرتبط بهذا الزبون. يؤدي الحذف إلى إزالته من الدليل مع الإبقاء على القيود السابقة ضمن السجل والمجاميع. يُفضّل أرشفته بدلاً من حذفه.`
                    : `${linkedCount} credit entry/entries are linked to this customer. Deleting removes them from the directory while keeping existing credit entries in totals and history. Consider archiving instead.`;
          } else {
            description =
              loc === 'fr'
                ? 'Ce client n’a aucune écriture de crédit liée et sera retiré du répertoire.'
                : loc === 'it'
                  ? 'Questo cliente non ha movimenti di credito collegati e verrà rimosso dall’elenco.'
                  : loc === 'ar'
                    ? 'لا توجد قيود دين مرتبطة بهذا الزبون، وسيتم حذفه من الدليل.'
                    : 'This customer has no linked credit entries and will be removed from your directory.';
          }
        } else if (pendingEntityDelete.kind === 'credit_entry') {
          const e = pendingEntityDelete.item;
          title =
            loc === 'fr'
              ? 'Supprimer cette écriture de crédit ?'
              : loc === 'it'
                ? 'Eliminare questo movimento di credito?'
                : loc === 'ar'
                  ? 'هل تريد حذف قيد الدين هذا؟'
                  : 'Delete this credit entry?';
          description =
            loc === 'fr'
              ? `${e.date} · ${fmt(e.amount)}. Le solde client et la caisse attendue seront recalculés.`
              : loc === 'it'
                ? `${e.date} · ${fmt(e.amount)}. Il saldo cliente e la cassa attesa verranno ricalcolati.`
                : loc === 'ar'
                  ? `${e.date} · ${fmt(e.amount)}. سيتم إعادة احتساب رصيد الزبون والصندوق المتوقع.`
                  : `${e.date} · ${fmt(e.amount)}. Customer balance and expected cash will recalculate.`;
        } else if (pendingEntityDelete.kind === 'supplier') {
          const s = pendingEntityDelete.item;
          title =
            loc === 'fr'
              ? `Supprimer « ${s.name} » ?`
              : loc === 'it'
                ? `Eliminare « ${s.name} »?`
                : loc === 'ar'
                  ? `هل تريد حذف «${s.name}»؟`
                  : `Delete "${s.name}"?`;
          description =
            loc === 'fr'
              ? 'Ce fournisseur sera retiré du répertoire. Les achats et règlements déjà enregistrés resteront intacts.'
              : loc === 'it'
                ? 'Questo fornitore verrà rimosso dall’elenco. Gli acquisti e i pagamenti già registrati rimarranno invariati.'
                : loc === 'ar'
                  ? 'ستتم إزالة هذا المورد من الدليل مع الإبقاء على المشتريات والدفعات المسجّلة كما هي.'
                  : 'This supplier will be removed from your directory. Existing purchases and payments remain intact.';
        } else {
          const sp = pendingEntityDelete.item;
          title =
            loc === 'fr'
              ? 'Supprimer ce règlement fournisseur ?'
              : loc === 'it'
                ? 'Eliminare questo pagamento fornitore?'
                : loc === 'ar'
                  ? 'هل تريد حذف دفعة المورد هذه؟'
                  : 'Delete this supplier payment?';
          description =
            loc === 'fr'
              ? `${sp.supplierName || t.ledger.typeLabels.purchase} · ${sp.date} · ${fmt(sp.amount)}. Le reste à payer et la caisse attendue seront recalculés.`
              : loc === 'it'
                ? `${sp.supplierName || t.ledger.typeLabels.purchase} · ${sp.date} · ${fmt(sp.amount)}. Il residuo dovuto e la cassa attesa verranno ricalcolati.`
                : loc === 'ar'
                  ? `${sp.supplierName || t.ledger.typeLabels.purchase} · ${sp.date} · ${fmt(sp.amount)}. سيتم إعادة احتساب المبلغ المتبقي والصندوق المتوقع.`
                  : `${sp.supplierName || t.ledger.typeLabels.purchase} · ${sp.date} · ${fmt(sp.amount)}. Remaining payable and expected cash will recalculate.`;
        }
        return (
          <ConfirmDialog
            open
            title={title}
            description={description}
            confirmLabel={t.actions.delete}
            cancelLabel={t.actions.cancel}
            destructive
            onConfirm={() => {
              const target = pendingEntityDelete;
              setPendingEntityDelete(null);
              if (target.kind === 'customer') void handleDeleteCustomer(target.item);
              else if (target.kind === 'credit_entry') void handleDeleteCreditEntry(target.item);
              else if (target.kind === 'supplier') void handleDeleteSupplier(target.item);
              else void handleDeleteSupplierPayment(target.item);
            }}
            onCancel={() => setPendingEntityDelete(null)}
          />
        );
      })()}

      <ConfirmDialog
        open={confirmSignOutOpen}
        title={
          activeLocale === 'fr'
            ? 'Écritures hors ligne non synchronisées'
            : activeLocale === 'it'
              ? 'Registrazioni offline non sincronizzate'
              : activeLocale === 'ar'
                ? 'قيود غير متزامنة دون اتصال'
                : 'Unsynced offline entries'
        }
        description={
          activeLocale === 'fr'
            ? `${queuedMutations.length} écriture(s) locale(s) n'ont pas encore été envoyées vers le cloud. Se déconnecter maintenant les supprimera de cet appareil.`
            : activeLocale === 'it'
              ? `${queuedMutations.length} registrazione/i locale/i non è ancora stata inviata al cloud. Disconnettersi ora la eliminerà da questo dispositivo.`
              : activeLocale === 'ar'
                ? `يوجد ${queuedMutations.length} قيد محلي لم تتم مزامنته مع السحابة بعد. تسجيل الخروج الآن سيؤدي إلى حذفه من هذا الجهاز.`
                : `${queuedMutations.length} local entr${queuedMutations.length === 1 ? 'y has' : 'ies have'} not synced to the cloud yet. Signing out now will remove them from this device.`
        }
        confirmLabel={
          activeLocale === 'fr'
            ? 'Se déconnecter quand même'
            : activeLocale === 'it'
              ? 'Disconnetti comunque'
              : activeLocale === 'ar'
                ? 'تسجيل الخروج على أي حال'
                : 'Sign out anyway'
        }
        cancelLabel={t.actions.cancel}
        destructive
        onConfirm={() => {
          void performSignOut();
        }}
        onCancel={() => setConfirmSignOutOpen(false)}
      />

      <ToastNotification
        message={toast?.message ?? null}
        tone={toast?.tone}
        closeLabel={t.actions.close}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}
