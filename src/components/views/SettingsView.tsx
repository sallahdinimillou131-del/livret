import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileJson,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  CurrencyCode,
  DateFormatOption,
  Locale,
  StoreActivity,
  StoreSettings,
  StoreState,
} from '../../types/store';
import {
  parseAndValidateBackup,
  type BackupValidationResult,
  type LivretBackupPayload,
} from '../../utils/backup';
import {
  CURRENCY_OPTIONS,
  LOCALE_META,
  SUPPORTED_LOCALES,
  getDictionary,
} from '../../i18n/translations';
import { PWAInstallButton } from '../PWAInstallButton';
import { PrivacySummaryModal } from '../PrivacySummaryModal';
import { LegalDocumentModal } from '../LegalDocumentModal';
import { LEGAL_DOCUMENTS, LEGAL_DOC_KEYS, type LegalDocKey } from '../../data/legalDrafts';
import { CustomerAccessPanel } from '../CustomerAccessPanel';

const COMMON_TIMEZONES = [
  'UTC',
  'Europe/London',
  'Europe/Paris',
  'Europe/Rome',
  'Europe/Brussels',
  'Africa/Casablanca',
  'Africa/Dakar',
  'Africa/Abidjan',
  'Africa/Tunis',
  'America/New_York',
  'America/Montreal',
  'America/Los_Angeles',
];

interface SettingsViewProps {
  settings: StoreSettings;
  existingState?: StoreState;
  userEmail?: string | null;
  isAppOwner?: boolean;
  ownerUid?: string | null;
  isSaving: boolean;
  onUpdateSettings: (partial: Partial<StoreSettings>) => Promise<boolean> | void;
  onNotify?: (message: string, tone?: 'neutral' | 'success' | 'error') => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onRestoreBackup?: (
    payload: LivretBackupPayload,
    mode: 'skip_duplicates' | 'replace_matching'
  ) => Promise<{ written: number; skipped: number; skippedOrphans: number } | null>;
  onSignOut: () => void;
  onRequestDeleteAccount: () => void;
}

const RESTORE_COPY: Record<
  Locale,
  {
    restoreBtn: string;
    modalTitle: string;
    modalSub: string;
    schemaLabel: string;
    totalLabel: string;
    dupsLabel: string;
    modeLabel: string;
    skipDups: string;
    replaceDups: string;
    warningsLabel: string;
    confirmBtn: string;
    restoringBtn: string;
    invalidFile: string;
    sections: Record<keyof BackupValidationResult['counts'], string>;
  }
> = {
  en: {
    restoreBtn: 'Restore JSON backup',
    modalTitle: 'Preview backup restore',
    modalSub:
      'Inspect records before restoring to your store. Settings and audit history are not included in JSON backups, and existing stocktakes are never overwritten.',
    schemaLabel: 'Format',
    totalLabel: 'Total records',
    dupsLabel: 'Matching existing IDs',
    modeLabel: 'When an ID already exists',
    skipDups: 'Skip duplicates (keep current)',
    replaceDups: 'Replace matching records',
    warningsLabel: 'Notes',
    confirmBtn: 'Restore backup',
    restoringBtn: 'Restoring…',
    invalidFile: 'Could not read this backup file.',
    sections: {
      sales: 'Sales summaries',
      returns: 'Returns',
      purchases: 'Purchases',
      supplierPayments: 'Supplier payments',
      expenses: 'Expenses',
      cashMovements: 'Cash movements',
      stockItems: 'Stock items',
      stocktakes: 'Stocktakes',
      periodSnapshots: 'Period valuations',
      customers: 'Customers',
      creditEntries: 'Credit entries',
      suppliers: 'Suppliers',
      total: 'Total',
    },
  },
  fr: {
    restoreBtn: 'Restaurer une sauvegarde JSON',
    modalTitle: 'Aperçu de la restauration',
    modalSub:
      'Vérifiez les écritures avant restauration. Les paramètres et le journal d’audit ne sont pas inclus dans les sauvegardes JSON, et les inventaires existants ne sont jamais écrasés.',
    schemaLabel: 'Format',
    totalLabel: 'Total d’écritures',
    dupsLabel: 'ID déjà présents',
    modeLabel: 'Si un identifiant existe déjà',
    skipDups: 'Ignorer les doublons (conserver l’existant)',
    replaceDups: 'Remplacer les fiches correspondantes',
    warningsLabel: 'Remarques',
    confirmBtn: 'Lancer la restauration',
    restoringBtn: 'Restauration…',
    invalidFile: 'Impossible de lire ce fichier de sauvegarde.',
    sections: {
      sales: 'Ventes journalières',
      returns: 'Retours',
      purchases: 'Achats',
      supplierPayments: 'Paiements fournisseurs',
      expenses: 'Dépenses',
      cashMovements: 'Mouvements de caisse',
      stockItems: 'Articles de stock',
      stocktakes: 'Inventaires',
      periodSnapshots: 'Valorisations de période',
      customers: 'Clients',
      creditEntries: 'Écritures de crédit',
      suppliers: 'Fournisseurs',
      total: 'Total',
    },
  },
  it: {
    restoreBtn: 'Ripristina backup JSON',
    modalTitle: 'Anteprima ripristino backup',
    modalSub:
      'Controlla i dati prima del ripristino. Impostazioni e cronologia audit non sono incluse nel backup JSON e gli inventari esistenti non vengono mai sovrascritti.',
    schemaLabel: 'Formato',
    totalLabel: 'Totale record',
    dupsLabel: 'ID già presenti',
    modeLabel: 'Se un ID esiste già',
    skipDups: 'Salta duplicati (mantieni attuali)',
    replaceDups: 'Sostituisci record corrispondenti',
    warningsLabel: 'Note',
    confirmBtn: 'Ripristina backup',
    restoringBtn: 'Ripristino…',
    invalidFile: 'Impossibile leggere questo file di backup.',
    sections: {
      sales: 'Vendite giornaliere',
      returns: 'Resi',
      purchases: 'Acquisti',
      supplierPayments: 'Pagamenti fornitori',
      expenses: 'Spese',
      cashMovements: 'Movimenti di cassa',
      stockItems: 'Articoli a magazzino',
      stocktakes: 'Inventari',
      periodSnapshots: 'Valutazioni periodo',
      customers: 'Clienti',
      creditEntries: 'Movimenti credito',
      suppliers: 'Fornitori',
      total: 'Totale',
    },
  },
  ar: {
    restoreBtn: 'استرجاع نسخة احتياطية JSON',
    modalTitle: 'معاينة استرجاع النسخة الاحتياطية',
    modalSub:
      'راجع السجلات قبل استرجاعها إلى متجرك. لا تتضمن النسخة الاحتياطية JSON إعدادات المتجر ولا سجل التدقيق، ولا تُستبدل عمليات الجرد الموجودة أبداً.',
    schemaLabel: 'الصيغة',
    totalLabel: 'إجمالي السجلات',
    dupsLabel: 'معرفات موجودة مسبقاً',
    modeLabel: 'عند وجود نفس المعرف مسبقاً',
    skipDups: 'تجاهل المكرّر (الإبقاء على الحالي)',
    replaceDups: 'استبدال السجلات المطابقة',
    warningsLabel: 'ملاحظات',
    confirmBtn: 'استرجاع النسخة الاحتياطية',
    restoringBtn: 'جارٍ الاسترجاع…',
    invalidFile: 'تعذّر قراءة ملف النسخة الاحتياطية هذا.',
    sections: {
      sales: 'ملخصات المبيعات',
      returns: 'المرتجعات',
      purchases: 'المشتريات',
      supplierPayments: 'أداءات الموردين',
      expenses: 'المصاريف',
      cashMovements: 'حركات الصندوق',
      stockItems: 'منتجات المخزون',
      stocktakes: 'عمليات الجرد',
      periodSnapshots: 'تقييمات الفترات',
      customers: 'الزبائن',
      creditEntries: 'عمليات الديون',
      suppliers: 'الموردون',
      total: 'الإجمالي',
    },
  },
};

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  existingState,
  userEmail,
  isAppOwner = false,
  ownerUid = null,
  isSaving,
  onUpdateSettings,
  onNotify,
  onExportCsv,
  onExportJson,
  onRestoreBackup,
  onSignOut,
  onRequestDeleteAccount,
}) => {
  const t = getDictionary(settings.locale);

  const [storeName, setStoreName] = useState(settings.storeName);
  const [ownerName, setOwnerName] = useState(settings.ownerName);
  const [newCategory, setNewCategory] = useState('');
  const [savedFlag, setSavedFlag] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocKey | null>(null);

  const restoreCopy = RESTORE_COPY[settings.locale] ?? RESTORE_COPY.en;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [restorePreview, setRestorePreview] = useState<BackupValidationResult | null>(null);
  const [restoreMode, setRestoreMode] = useState<'skip_duplicates' | 'replace_matching'>('skip_duplicates');
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  useEffect(() => {
    setStoreName(settings.storeName);
    setOwnerName(settings.ownerName);
  }, [settings.storeName, settings.ownerName]);

  useEffect(() => {
    if (!restorePreview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isRestoring) setRestorePreview(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [restorePreview, isRestoring]);

  const handleRestoreFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setRestoreError(null);
    try {
      const rawJson = await file.text();
      const result = parseAndValidateBackup({
        rawJson,
        targetStoreId: settings.storeId,
        targetOwnerUid: existingState?.settings.ownerUid ?? 'owner',
        targetActor: settings.ownerName || 'Owner',
        existingState,
      });
      if (!result.ok) {
        setRestoreError(result.error);
        setRestorePreview(null);
        return;
      }
      setRestoreMode('skip_duplicates');
      setRestorePreview(result);
    } catch {
      setRestoreError(restoreCopy.invalidFile);
    }
  };

  const handleConfirmRestore = async () => {
    if (!restorePreview || !onRestoreBackup || isRestoring) return;
    setIsRestoring(true);
    setRestoreError(null);
    try {
      const res = await onRestoreBackup(restorePreview.data, restoreMode);
      if (res) {
        setRestorePreview(null);
      }
    } finally {
      setIsRestoring(false);
    }
  };

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim() || !ownerName.trim()) return;
    const result = await onUpdateSettings({
      storeName: storeName.trim(),
      ownerName: ownerName.trim(),
    });
    if (result !== false) {
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2000);
    }
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCategory.trim();
    if (!clean || settings.expenseCategories.length >= 25) return;
    if (settings.expenseCategories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setNewCategory('');
      return;
    }
    onUpdateSettings({
      expenseCategories: [...settings.expenseCategories, clean],
    });
    setNewCategory('');
  };

  const handleRemoveCategory = (cat: string) => {
    if (settings.expenseCategories.length <= 1) return;
    onUpdateSettings({
      expenseCategories: settings.expenseCategories.filter((c) => c !== cat),
    });
  };

  const tzOptions =
    settings.timezone && !COMMON_TIMEZONES.includes(settings.timezone)
      ? [settings.timezone, ...COMMON_TIMEZONES]
      : COMMON_TIMEZONES;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] sm:text-[32px] font-medium tracking-[-0.028em] text-[#111A18] leading-tight">
            {t.settings.title}
          </h1>
          <p className="mt-1.5 text-sm text-[#606F6A]">{t.settings.subtitle}</p>
        </div>
        <PWAInstallButton locale={settings.locale} />
      </div>

      {/* Store & Owner identity */}
      <section className="livret-card p-5 sm:p-6">
        <h2 className="font-display text-lg font-medium tracking-[-0.015em] text-[#111A18] mb-4">
          {t.settings.storeSection}
        </h2>
        <form onSubmit={handleSaveIdentity} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-store" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
                {t.settings.storeName}
              </label>
              <input
                id="set-store"
                type="text"
                maxLength={120}
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
              />
            </div>
            <div>
              <label htmlFor="set-owner" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
                {t.settings.ownerName}
              </label>
              <input
                id="set-owner"
                type="text"
                maxLength={120}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
              />
            </div>
          </div>

          <div>
            <label htmlFor="set-activity" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
              {t.settings.activity}
            </label>
            <select
              id="set-activity"
              value={settings.activity}
              onChange={(e) => onUpdateSettings({ activity: e.target.value as StoreActivity })}
              className="w-full sm:w-80 min-h-[44px] ps-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
            >
              {(['grocery', 'general_retail', 'bakery_depot', 'hardware', 'other'] as StoreActivity[]).map(
                (act) => (
                  <option key={act} value={act}>
                    {t.activity[act]}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[42px] px-5 livret-btn-primary disabled:opacity-60 text-sm font-medium rounded-[10px] cursor-pointer"
            >
              {t.actions.save}
            </button>
            {savedFlag && <span className="text-xs font-medium text-[#146C43]">{t.settings.saved}</span>}
          </div>
        </form>
      </section>

      {/* Regional & Internationalization settings (NO Arabic) */}
      <section className="livret-card p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-medium tracking-[-0.015em] text-[#111A18]">
            {t.settings.regionalSection}
          </h2>
          <p className="text-xs text-[#606F6A] mt-0.5">{t.settings.regionalSub}</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="set-lang" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
              {t.settings.language}
            </label>
            <select
              id="set-lang"
              value={settings.locale}
              onChange={(e) => onUpdateSettings({ locale: e.target.value as Locale })}
              className="w-full min-h-[44px] ps-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
            >
              {SUPPORTED_LOCALES.map((code) => (
                <option key={code} value={code}>
                  {LOCALE_META[code].native}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="set-curr" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
              {t.settings.currency}
            </label>
            <select
              id="set-curr"
              value={settings.currency}
              onChange={(e) => onUpdateSettings({ currency: e.target.value as CurrencyCode })}
              className="w-full min-h-[44px] ps-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="set-df" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
              {t.settings.dateFormat}
            </label>
            <select
              id="set-df"
              value={settings.dateFormat}
              onChange={(e) => onUpdateSettings({ dateFormat: e.target.value as DateFormatOption })}
              className="w-full min-h-[44px] ps-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
            >
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            </select>
          </div>

          <div>
            <label htmlFor="set-tz" className="block text-xs font-medium text-[#3F4D49] mb-1.5">
              {t.settings.timezone}
            </label>
            <select
              id="set-tz"
              value={settings.timezone || 'UTC'}
              onChange={(e) => onUpdateSettings({ timezone: e.target.value })}
              className="w-full min-h-[44px] ps-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
            >
              {tzOptions.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Editable Expense Categories */}
      <section className="livret-card p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-lg font-medium tracking-[-0.015em] text-[#111A18]">
          {t.settings.categoriesSection} ({settings.expenseCategories.length}/25)
        </h2>

        <ul className="divide-y divide-[#ECEFED] border border-[#E1E5E0] rounded-xl overflow-hidden">
          {settings.expenseCategories.map((cat) => (
            <li key={cat} className="px-4 py-2.5 flex items-center justify-between text-sm text-[#111A18] hover:bg-[#F8F9F8] transition-colors">
              <span className="truncate">{cat}</span>
              <button
                type="button"
                disabled={settings.expenseCategories.length <= 1 || isSaving}
                onClick={() => handleRemoveCategory(cat)}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[10px] text-[#606F6A] hover:bg-[#FEF2F2] hover:text-[#A62626] disabled:opacity-30 transition-colors cursor-pointer"
                aria-label={`${t.actions.delete} ${cat}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>

        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input
            type="text"
            maxLength={80}
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder={t.settings.newCategoryPlaceholder}
            aria-label={t.settings.newCategoryPlaceholder}
            className="flex-1 min-w-0 min-h-[42px] px-3.5 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
          />
          <button
            type="submit"
            disabled={isSaving || settings.expenseCategories.length >= 25}
            className="min-h-[42px] px-4 bg-[#0F1816] hover:bg-[#1B2B27] disabled:opacity-50 text-white text-xs font-medium rounded-[10px] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.985] transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.settings.addBtn}
          </button>
        </form>
      </section>

      {/* Account, Cloud Persistence & Exports */}
      <section className="livret-card p-5 sm:p-6 space-y-4">
        <div className="space-y-1.5">
          <h2 className="font-display text-lg font-medium tracking-[-0.015em] text-[#111A18]">
            {t.settings.accountSection}
          </h2>
          {userEmail && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16423C]">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                {t.settings.emailVerifiedLabel}: <span className="text-[#111A18]">{userEmail}</span>
              </span>
            </p>
          )}
          <p className="text-xs text-[#3F4D49] leading-relaxed">{t.settings.backupNote}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onExportCsv}
            className="min-h-[42px] px-4 bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] text-[#111A18] text-xs font-medium rounded-[10px] inline-flex items-center gap-2 whitespace-nowrap active:scale-[0.985] transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#3F4D49]" />
            {t.actions.exportCsv}
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="min-h-[42px] px-4 bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] text-[#111A18] text-xs font-medium rounded-[10px] inline-flex items-center gap-2 whitespace-nowrap active:scale-[0.985] transition-all cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5 text-[#3F4D49]" />
            {t.actions.exportJson}
          </button>
          {onRestoreBackup && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleRestoreFileChange(e)}
                className="hidden"
                aria-label={restoreCopy.restoreBtn}
              />
              <button
                type="button"
                disabled={isSaving || isRestoring}
                onClick={() => {
                  setRestoreError(null);
                  fileInputRef.current?.click();
                }}
                className="min-h-[42px] px-4 bg-[#EBF2F0] hover:bg-[#DCE8E4] border border-[#C4D6D1] text-[#16423C] text-xs font-medium rounded-[10px] inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60 active:scale-[0.985] transition-all cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {restoreCopy.restoreBtn}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="min-h-[42px] px-4 bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] text-[#111A18] text-xs font-medium rounded-[10px] inline-flex items-center gap-2 whitespace-nowrap active:scale-[0.985] transition-all cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#16423C]" />
            {settings.locale === 'fr'
              ? 'Confidentialité et données'
              : settings.locale === 'it'
                ? 'Privacy e dati'
                : settings.locale === 'ar'
                  ? 'ملخص الخصوصية والبيانات'
                  : 'Privacy & data summary'}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[42px] px-4 bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] text-[#111A18] text-xs font-medium rounded-[10px] inline-flex items-center gap-2 whitespace-nowrap active:scale-[0.985] transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 text-[#3F4D49] rtl:rotate-180" />
            {t.actions.signOut}
          </button>
          <button
            type="button"
            onClick={onRequestDeleteAccount}
            className="min-h-[42px] px-4 bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#A62626] text-xs font-medium rounded-[10px] inline-flex items-center gap-2 whitespace-nowrap active:scale-[0.985] transition-all cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t.settings.deleteAccountBtn}
          </button>
        </div>
        {restoreError && (
          <p role="alert" className="text-xs font-medium text-[#A62626] bg-[#FEF2F2] border border-[#F5C6C6] rounded-[10px] px-3 py-2">
            {restoreError}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 border-t border-[#ECEFED] text-xs">
          {LEGAL_DOC_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveLegalDoc(key)}
              className="min-h-[36px] inline-flex items-center text-[#606F6A] hover:text-[#111A18] underline underline-offset-2 cursor-pointer"
            >
              {(LEGAL_DOCUMENTS[key][settings.locale] ?? LEGAL_DOCUMENTS[key].en).shortLabel}
            </button>
          ))}
        </div>
      </section>

      {/* Owner-only Customer Access Management (external manual sales model) */}
      {isAppOwner && ownerUid && onNotify && (
        <CustomerAccessPanel
          locale={settings.locale}
          ownerUid={ownerUid}
          onNotify={onNotify}
        />
      )}

      <PrivacySummaryModal
        open={privacyOpen}
        locale={settings.locale}
        onClose={() => setPrivacyOpen(false)}
      />

      <LegalDocumentModal
        docKey={activeLegalDoc}
        locale={settings.locale}
        onClose={() => setActiveLegalDoc(null)}
      />

      {restorePreview && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F1816]/55 backdrop-blur-[3px] sm:p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="restore-backup-title"
          onClick={() => !isRestoring && setRestorePreview(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto bg-white border border-[#E1E5E0] rounded-t-3xl sm:rounded-2xl shadow-[0_24px_60px_-16px_rgba(15,24,22,0.28)] p-5 sm:p-6 space-y-4 animate-sheet-up"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="restore-backup-title" className="font-display text-xl font-medium tracking-[-0.02em] text-[#111A18]">
                  {restoreCopy.modalTitle}
                </h2>
                <p className="text-xs text-[#606F6A] mt-1 leading-relaxed">{restoreCopy.modalSub}</p>
              </div>
              <button
                type="button"
                disabled={isRestoring}
                onClick={() => setRestorePreview(null)}
                className="min-h-[40px] min-w-[40px] -mt-1 -me-1 flex items-center justify-center rounded-[10px] text-[#606F6A] hover:bg-[#ECEFED] transition-colors cursor-pointer"
                aria-label={t.actions.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="bg-[#F4F5F3] border border-[#E1E5E0] rounded-xl px-3 py-2">
                <p className="text-[#606F6A]">{restoreCopy.schemaLabel}</p>
                <p className="font-mono font-semibold text-[#111A18] mt-0.5">
                  v{restorePreview.schemaVersion}
                </p>
              </div>
              <div className="bg-[#F4F5F3] border border-[#E1E5E0] rounded-xl px-3 py-2">
                <p className="text-[#606F6A]">{restoreCopy.totalLabel}</p>
                <p className="font-mono font-semibold tabular-nums text-[#111A18] mt-0.5">
                  {restorePreview.counts.total}
                </p>
              </div>
              <div className="bg-[#F4F5F3] border border-[#E1E5E0] rounded-xl px-3 py-2">
                <p className="text-[#606F6A]">{restoreCopy.dupsLabel}</p>
                <p className="font-mono font-semibold tabular-nums text-[#9A6012] mt-0.5">
                  {restorePreview.duplicateCount}
                </p>
              </div>
            </div>

            <div className="border border-[#E1E5E0] rounded-xl divide-y divide-[#ECEFED] text-xs">
              {(
                [
                  'sales',
                  'returns',
                  'purchases',
                  'supplierPayments',
                  'expenses',
                  'cashMovements',
                  'stockItems',
                  'stocktakes',
                  'periodSnapshots',
                  'customers',
                  'creditEntries',
                  'suppliers',
                ] as Array<keyof BackupValidationResult['counts']>
              )
                .filter((k) => restorePreview.counts[k] > 0)
                .map((k) => (
                  <div key={k} className="px-3.5 py-2 flex items-center justify-between">
                    <span className="text-[#3F4D49]">{restoreCopy.sections[k]}</span>
                    <span className="font-mono font-semibold tabular-nums text-[#111A18]">
                      {restorePreview.counts[k]}
                    </span>
                  </div>
                ))}
            </div>

            {restorePreview.warnings.length > 0 && (
              <div className="bg-[#FEF7EA] border border-[#EAD5AE] rounded-xl px-3.5 py-2.5 text-xs text-[#784A0D] space-y-1">
                <p className="font-semibold">{restoreCopy.warningsLabel}</p>
                {restorePreview.warnings.map((w) => (
                  <p key={w}>{w}</p>
                ))}
              </div>
            )}

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#111A18]">{restoreCopy.modeLabel}</legend>
              <label className="flex items-center gap-2.5 text-xs text-[#111A18] bg-[#F4F5F3] border border-[#E1E5E0] rounded-xl px-3 py-2.5 cursor-pointer">
                <input
                  type="radio"
                  name="restore-mode"
                  checked={restoreMode === 'skip_duplicates'}
                  onChange={() => setRestoreMode('skip_duplicates')}
                />
                <span>{restoreCopy.skipDups}</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-[#111A18] bg-[#F4F5F3] border border-[#E1E5E0] rounded-xl px-3 py-2.5 cursor-pointer">
                <input
                  type="radio"
                  name="restore-mode"
                  checked={restoreMode === 'replace_matching'}
                  onChange={() => setRestoreMode('replace_matching')}
                />
                <span>{restoreCopy.replaceDups}</span>
              </label>
            </fieldset>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isRestoring}
                onClick={() => setRestorePreview(null)}
                className="min-h-[42px] px-4 text-xs font-medium text-[#111A18] bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] rounded-[10px] active:scale-[0.985] transition-all cursor-pointer"
              >
                {t.actions.cancel}
              </button>
              <button
                type="button"
                disabled={isRestoring || restorePreview.counts.total === 0}
                onClick={() => void handleConfirmRestore()}
                className="min-h-[42px] px-5 text-xs font-medium livret-btn-primary disabled:opacity-60 rounded-[10px] cursor-pointer"
              >
                {isRestoring ? restoreCopy.restoringBtn : restoreCopy.confirmBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
