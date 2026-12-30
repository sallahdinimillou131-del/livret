import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ClipboardCheck,
  Download,
  History,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Locale, StockItem, StoreState } from '../../types/store';
import {
  computeKnownStockValue,
  computeStockAlerts,
  getLocalDateISO,
  roundForCurrency,
  triggerDownload,
} from '../../utils/calculations';
import {
  analyzeStockCsvDuplicates,
  buildStockCsv,
  parseStockCsvImport,
  type ParsedStockCsvRow,
  type StockCsvImportPreview,
} from '../../utils/backup';
import { formatDate, formatMoney, getDictionary } from '../../i18n/translations';
import { EmptyState, MetricBlock } from '../ui/Primitives';

const STOCK_CSV_COPY: Record<
  Locale,
  {
    exportCsv: string;
    importCsv: string;
    modalTitle: string;
    modalSub: string;
    validRows: string;
    errorRows: string;
    colName: string;
    colCat: string;
    colQty: string;
    colMin: string;
    confirmBtn: string;
    importingBtn: string;
    moreRows: string;
    addNewOnlyNotice: string;
    existingDupWarn: string;
    csvDupWarn: string;
    dupBadgeExisting: string;
    dupBadgeCsv: string;
  }
> = {
  en: {
    exportCsv: 'Export CSV',
    importCsv: 'Import CSV',
    modalTitle: 'Preview stock CSV import',
    modalSub: 'Verify detected rows before adding them to your stock list.',
    validRows: 'Valid items',
    errorRows: 'Skipped rows with errors',
    colName: 'Item',
    colCat: 'Category',
    colQty: 'Qty',
    colMin: 'Min',
    confirmBtn: 'Import items',
    importingBtn: 'Importing…',
    moreRows: 'more row(s)',
    addNewOnlyNotice:
      'CSV import always adds new stock items — it does not update, merge, or overwrite existing items.',
    existingDupWarn: 'Matches existing stock item(s):',
    csvDupWarn: 'Duplicate name(s) inside this CSV file:',
    dupBadgeExisting: 'Exists',
    dupBadgeCsv: 'Duplicate in CSV',
  },
  fr: {
    exportCsv: 'Exporter CSV',
    importCsv: 'Importer CSV',
    modalTitle: 'Aperçu de l’import stock CSV',
    modalSub: 'Vérifiez les lignes détectées avant de les ajouter à votre stock.',
    validRows: 'Articles valides',
    errorRows: 'Lignes ignorées (erreurs)',
    colName: 'Article',
    colCat: 'Catégorie',
    colQty: 'Qté',
    colMin: 'Seuil',
    confirmBtn: 'Importer les articles',
    importingBtn: 'Import…',
    moreRows: 'autre(s) ligne(s)',
    addNewOnlyNotice:
      'L’import CSV ajoute toujours de nouveaux articles — il ne met pas à jour et n’écrase pas les articles existants.',
    existingDupWarn: 'Nom(s) déjà présent(s) dans votre stock :',
    csvDupWarn: 'Nom(s) en double dans ce fichier CSV :',
    dupBadgeExisting: 'Existant',
    dupBadgeCsv: 'Doublon CSV',
  },
  it: {
    exportCsv: 'Esporta CSV',
    importCsv: 'Importa CSV',
    modalTitle: 'Anteprima importazione stock CSV',
    modalSub: 'Controlla le righe rilevate prima di aggiungerle al magazzino.',
    validRows: 'Articoli validi',
    errorRows: 'Righe saltate (errori)',
    colName: 'Articolo',
    colCat: 'Categoria',
    colQty: 'Qtà',
    colMin: 'Soglia',
    confirmBtn: 'Importa articoli',
    importingBtn: 'Importazione…',
    moreRows: 'altra/e riga/he',
    addNewOnlyNotice:
      'L’importazione CSV aggiunge sempre nuovi articoli — non aggiorna né sovrascrive quelli già esistenti.',
    existingDupWarn: 'Corrisponde ad articoli già presenti:',
    csvDupWarn: 'Nomi duplicati in questo file CSV:',
    dupBadgeExisting: 'Esistente',
    dupBadgeCsv: 'Duplicato CSV',
  },
  ar: {
    exportCsv: 'تصدير CSV',
    importCsv: 'استيراد CSV',
    modalTitle: 'معاينة استيراد المخزون CSV',
    modalSub: 'تحقّق من السطور المكتشفة قبل إضافتها إلى قائمة المخزون.',
    validRows: 'منتجات صالحة',
    errorRows: 'سطور متجاهلة بسبب أخطاء',
    colName: 'المنتج',
    colCat: 'الفئة',
    colQty: 'الكمية',
    colMin: 'العتبة',
    confirmBtn: 'استيراد المنتجات',
    importingBtn: 'جارٍ الاستيراد…',
    moreRows: 'سطور إضافية',
    addNewOnlyNotice:
      'يضيف استيراد CSV دائماً منتجات جديدة — ولا يحدّث أو يدمج أو يستبدل المنتجات الموجودة.',
    existingDupWarn: 'تطابق منتجات موجودة مسبقاً في المخزون:',
    csvDupWarn: 'أسماء مكرّرة داخل ملف CSV هذا:',
    dupBadgeExisting: 'موجود',
    dupBadgeCsv: 'مكرّر في CSV',
  },
};

interface StockViewProps {
  state: StoreState;
  onAddOrUpdateItem: (item: {
    id?: string;
    name: string;
    category: string;
    unit: string;
    lastCountedQty: number;
    lastCountDate: string;
    minThreshold: number;
    unitCost?: number;
    note?: string;
  }) => void;
  onRecordStocktake: (params: {
    itemId: string;
    countedQty: number;
    date: string;
    note?: string;
  }) => void;
  onDeleteItem: (item: StockItem) => void;
  onImportStockCsv?: (items: ParsedStockCsvRow[]) => Promise<number | null>;
}

export const StockView: React.FC<StockViewProps> = ({
  state,
  onAddOrUpdateItem,
  onRecordStocktake,
  onDeleteItem,
  onImportStockCsv,
}) => {
  const { settings } = state;
  const t = getDictionary(settings.locale);
  const csvCopy = STOCK_CSV_COPY[settings.locale] ?? STOCK_CSV_COPY.en;
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const [csvPreview, setCsvPreview] = useState<StockCsvImportPreview | null>(null);
  const [isImportingCsv, setIsImportingCsv] = useState(false);
  const defaultUnit =
    settings.locale === 'fr' ? 'unités' : settings.locale === 'it' ? 'unità' : settings.locale === 'ar' ? 'وحدة' : 'units';
  const defaultCategory =
    settings.locale === 'fr' ? 'Général' : settings.locale === 'it' ? 'Generale' : settings.locale === 'ar' ? 'عام' : 'General';

  const [tab, setTab] = useState<'items' | 'history'>('items');
  const [filterMode, setFilterMode] = useState<'all' | 'low'>('all');
  const [query, setQuery] = useState('');

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StockItem | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(defaultCategory);
  const [unit, setUnit] = useState(defaultUnit);
  const [qty, setQty] = useState('');
  const [minThreshold, setMinThreshold] = useState('5');
  const [unitCost, setUnitCost] = useState('');
  const [itemNote, setItemNote] = useState('');
  const [itemError, setItemError] = useState<string | null>(null);

  const [countingItem, setCountingItem] = useState<StockItem | null>(null);
  const [countedQty, setCountedQty] = useState('');
  const [countDate, setCountDate] = useState(() => getLocalDateISO(settings.timezone));
  const [countNote, setCountNote] = useState('');
  const [countError, setCountError] = useState<string | null>(null);

  useEffect(() => {
    if (!itemModalOpen && !countingItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (countingItem) setCountingItem(null);
      else if (itemModalOpen) setItemModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [itemModalOpen, countingItem]);

  const hasActiveFilters = filterMode !== 'all' || query.trim().length > 0;
  const clearFilters = () => {
    setFilterMode('all');
    setQuery('');
  };

  const alerts = useMemo(() => computeStockAlerts(state.stockItems), [state.stockItems]);
  const stockVal = useMemo(
    () => computeKnownStockValue(state.stockItems, settings.currency),
    [state.stockItems, settings.currency]
  );

  const latestDate = useMemo(() => {
    if (state.stockItems.length === 0) return null;
    return state.stockItems.map((i) => i.lastCountDate).sort().reverse()[0];
  }, [state.stockItems]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.stockItems
      .filter((i) => (filterMode === 'low' ? i.lastCountedQty <= i.minThreshold : true))
      .filter((i) => (!q ? true : `${i.name} ${i.category} ${i.note ?? ''}`.toLowerCase().includes(q)))
      .sort((a, b) => {
        const aLow = a.lastCountedQty <= a.minThreshold ? 0 : 1;
        const bLow = b.lastCountedQty <= b.minThreshold ? 0 : 1;
        if (aLow !== bLow) return aLow - bLow;
        return a.name.localeCompare(b.name);
      });
  }, [state.stockItems, filterMode, query]);

  const openCreateItem = () => {
    setEditingItem(null);
    setName('');
    setCategory(defaultCategory);
    setUnit(defaultUnit);
    setQty('0');
    setMinThreshold('5');
    setUnitCost('');
    setItemNote('');
    setItemError(null);
    setItemModalOpen(true);
  };

  const openEditItem = (item: StockItem) => {
    setEditingItem(item);
    setName(item.name);
    setCategory(item.category);
    setUnit(item.unit);
    setQty(String(item.lastCountedQty));
    setMinThreshold(String(item.minThreshold));
    setUnitCost(item.unitCost !== undefined ? String(item.unitCost) : '');
    setItemNote(item.note ?? '');
    setItemError(null);
    setItemModalOpen(true);
  };

  const submitItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setItemError(t.stock.nameLabel);
      return;
    }
    const parsedQty = Number(qty.replace(/\s/g, '').replace(',', '.'));
    const parsedMin = Number(minThreshold.replace(/\s/g, '').replace(',', '.'));
    const parsedCost = unitCost.trim()
      ? Number(unitCost.replace(/\s/g, '').replace(',', '.'))
      : undefined;

    if (!Number.isFinite(parsedQty) || parsedQty < 0 || parsedQty > 10000000) {
      setItemError(t.sheet.errors.invalidAmount);
      return;
    }
    if (!Number.isFinite(parsedMin) || parsedMin < 0 || parsedMin > 10000000) {
      setItemError(t.sheet.errors.invalidAmount);
      return;
    }
    if (parsedCost !== undefined && (!Number.isFinite(parsedCost) || parsedCost < 0 || parsedCost > 10000000)) {
      setItemError(t.sheet.errors.invalidAmount);
      return;
    }

    onAddOrUpdateItem({
      id: editingItem?.id,
      name: name.trim(),
      category: category.trim() || defaultCategory,
      unit: unit.trim() || defaultUnit,
      lastCountedQty: parsedQty,
      lastCountDate: editingItem ? editingItem.lastCountDate : getLocalDateISO(settings.timezone),
      minThreshold: parsedMin,
      unitCost: parsedCost !== undefined ? roundForCurrency(parsedCost, settings.currency) : undefined,
      note: itemNote.trim() || undefined,
    });
    setItemModalOpen(false);
  };

  const openCountModal = (item: StockItem) => {
    setCountingItem(item);
    setCountedQty(String(item.lastCountedQty));
    setCountDate(getLocalDateISO(settings.timezone));
    setCountNote('');
    setCountError(null);
  };

  const submitCount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!countingItem) return;
    const val = Number(countedQty.replace(/\s/g, '').replace(',', '.'));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(countDate) || !Number.isFinite(val) || val < 0 || val > 10000000) {
      setCountError(t.sheet.errors.invalidAmount);
      return;
    }
    onRecordStocktake({
      itemId: countingItem.id,
      countedQty: val,
      date: countDate,
      note: countNote.trim() || undefined,
    });
    setCountingItem(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] sm:text-[32px] font-medium tracking-[-0.028em] text-[#111A18] leading-tight">
            {t.stock.title}
          </h1>
          <p className="mt-1.5 text-sm text-[#606F6A]">{t.stock.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {state.stockItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const csv = buildStockCsv(state.stockItems);
                triggerDownload(
                  `livret-stock-${getLocalDateISO(settings.timezone)}.csv`,
                  csv,
                  'text/csv;charset=utf-8;'
                );
              }}
              className="min-h-[42px] px-3.5 py-2 bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] text-[#111A18] text-xs font-medium rounded-[10px] inline-flex items-center gap-1.5 whitespace-nowrap active:scale-[0.985] transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#3F4D49]" />
              <span>{csvCopy.exportCsv}</span>
            </button>
          )}
          {onImportStockCsv && (
            <>
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                aria-label={csvCopy.importCsv}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const text = await file.text();
                  const preview = parseStockCsvImport(
                    text,
                    settings.currency,
                    getLocalDateISO(settings.timezone)
                  );
                  setCsvPreview(preview);
                }}
              />
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="min-h-[42px] px-3.5 py-2 bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] text-[#111A18] text-xs font-medium rounded-[10px] inline-flex items-center gap-1.5 whitespace-nowrap active:scale-[0.985] transition-all cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#3F4D49]" />
                <span>{csvCopy.importCsv}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={openCreateItem}
            className="min-h-[42px] px-4 py-2 livret-btn-primary text-sm font-medium rounded-[10px] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.stock.newItem}</span>
          </button>
        </div>
      </div>

      <div className="bg-[#EEF5F8] border border-[#CBE0EC] rounded-2xl px-4 py-3 text-xs text-[#1E4E6E] leading-relaxed">
        {t.stock.honestyBanner}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricBlock
          label={t.stock.trackedItems}
          value={String(state.stockItems.length)}
          provenance={{ type: 'recorded', text: t.provenance.recorded }}
          subline={
            latestDate
              ? `${t.stock.lastCheck} ${formatDate(latestDate, settings.dateFormat)}`
              : t.stock.noCheck
          }
        />
        <MetricBlock
          label={t.stock.belowThreshold}
          value={String(alerts.length)}
          provenance={{ type: 'calculated', text: t.provenance.calculated }}
          valueTone={alerts.length > 0 ? 'warning' : 'positive'}
          subline={alerts.length > 0 ? t.stock.checkRestock : t.stock.allOk}
          onClick={() => {
            setTab('items');
            setFilterMode(alerts.length > 0 ? 'low' : 'all');
          }}
        />
        <MetricBlock
          label={t.stock.lastCountValue}
          value={
            stockVal.costedCount > 0
              ? formatMoney(stockVal.value, settings.currency, settings.locale)
              : '—'
          }
          provenance={{
            type: stockVal.costedCount > 0 ? 'estimated' : 'unavailable',
            text: stockVal.costedCount > 0 ? t.provenance.estimated : t.provenance.unavailable,
          }}
          subline={t.stock.costedItemsSub
            .replace('{costed}', String(stockVal.costedCount))
            .replace('{total}', String(state.stockItems.length))}
        />
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#ECEFED] border border-[#E1E5E0]/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setTab('items')}
          className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-[9px] transition-all cursor-pointer ${
            tab === 'items'
              ? 'bg-white text-[#111A18] shadow-[0_1px_2px_rgba(17,26,24,0.08)]'
              : 'text-[#3F4D49] hover:text-[#111A18]'
          }`}
        >
          {t.stock.itemsTab} ({state.stockItems.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-[9px] transition-all inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'history'
              ? 'bg-white text-[#111A18] shadow-[0_1px_2px_rgba(17,26,24,0.08)]'
              : 'text-[#3F4D49] hover:text-[#111A18]'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          {t.stock.historyTab} ({state.stocktakes.length})
        </button>
      </div>

      {tab === 'items' ? (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#ECEFED] border border-[#E1E5E0]/70 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-[9px] transition-all cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-white text-[#111A18] shadow-[0_1px_2px_rgba(17,26,24,0.08)]'
                    : 'text-[#3F4D49] hover:text-[#111A18]'
                }`}
              >
                {t.stock.filterAll}
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('low')}
                className={`min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-[9px] transition-all cursor-pointer ${
                  filterMode === 'low'
                    ? 'bg-white text-[#111A18] shadow-[0_1px_2px_rgba(17,26,24,0.08)]'
                    : 'text-[#3F4D49] hover:text-[#111A18]'
                }`}
              >
                {t.stock.filterAlerts} ({alerts.length})
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#606F6A] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.stock.searchPlaceholder}
                aria-label={t.stock.searchPlaceholder}
                className="w-full min-h-[40px] ps-9 pe-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
              />
            </div>
          </div>

          {filteredItems.length === 0 ? (
            state.stockItems.length > 0 && hasActiveFilters ? (
              <EmptyState
                title={
                  settings.locale === 'fr'
                    ? 'Aucun article correspondant'
                    : settings.locale === 'it'
                      ? 'Nessun articolo corrispondente'
                      : settings.locale === 'ar'
                        ? 'لا توجد منتجات مطابقة'
                        : 'No matching items'
                }
                description={
                  settings.locale === 'fr'
                    ? 'Aucun article ne correspond à votre recherche ou au filtre sélectionné.'
                    : settings.locale === 'it'
                      ? 'Nessun articolo corrisponde alla ricerca o al filtro selezionato.'
                      : settings.locale === 'ar'
                        ? 'لا توجد منتجات تطابق البحث أو التصفية الحالية.'
                        : 'No stock items match your current search or filter.'
                }
                actionLabel={
                  settings.locale === 'fr'
                    ? 'Réinitialiser les filtres'
                    : settings.locale === 'it'
                      ? 'Cancella filtri'
                      : settings.locale === 'ar'
                        ? 'مسح التصفية'
                        : 'Clear filters'
                }
                onAction={clearFilters}
              />
            ) : (
              <EmptyState
                title={t.stock.emptyTitle}
                description={t.stock.emptyDesc}
                actionLabel={t.stock.emptyCta}
                onAction={openCreateItem}
              />
            )
          ) : (
            <div className="livret-card overflow-hidden">
              <ul className="divide-y divide-[#ECEFED]">
                {filteredItems.map((item) => {
                  const isLow = item.lastCountedQty <= item.minThreshold;
                  return (
                    <li
                      key={item.id}
                      className="p-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8F9F8] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-[#111A18] truncate">{item.name}</p>
                          {isLow && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#9A6012] shrink-0">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {t.stock.lowAlert}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#606F6A] mt-0.5">
                          {item.category}
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          {t.stock.thresholdLabel}: {item.minThreshold} {item.unit}
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          {formatDate(item.lastCountDate, settings.dateFormat)}
                          {item.unitCost !== undefined && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              {formatMoney(item.unitCost, settings.currency, settings.locale)}
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="text-start sm:text-end">
                          <p
                            className={`font-mono text-base font-bold tabular-nums ${
                              isLow ? 'text-[#9A6012]' : 'text-[#111A18]'
                            }`}
                          >
                            {item.lastCountedQty}{' '}
                            <span className="text-xs font-sans font-normal text-[#606F6A]">
                              {item.unit}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openCountModal(item)}
                            className="min-h-[44px] sm:min-h-[38px] px-3 bg-[#EBF2F0] hover:bg-[#DCE8E4] text-[#16423C] text-xs font-medium rounded-[10px] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors active:scale-[0.985] cursor-pointer"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" />
                            {t.stock.countBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditItem(item)}
                            className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] inline-flex items-center justify-center rounded-[10px] text-[#3F4D49] hover:bg-[#ECEFED] transition-colors cursor-pointer"
                            aria-label={`${t.actions.edit} ${item.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item)}
                            className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] inline-flex items-center justify-center rounded-[10px] text-[#606F6A] hover:bg-[#FEF2F2] hover:text-[#A62626] transition-colors cursor-pointer"
                            aria-label={`${t.actions.delete} ${item.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </>
      ) : (
        <div className="livret-card overflow-hidden">
          {state.stocktakes.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#606F6A]">{t.stock.historyEmpty}</div>
          ) : (
            <ul className="divide-y divide-[#ECEFED]">
              {state.stocktakes.map((st) => {
                const delta = st.countedQty - st.previousQty;
                return (
                  <li key={st.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-[#F8F9F8] transition-colors">
                    <div>
                      <p className="text-sm font-medium text-[#111A18]">{st.itemName}</p>
                      <p className="text-xs text-[#606F6A] mt-0.5">
                        {formatDate(st.date, settings.dateFormat)}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {t.ledger.by} {st.createdBy}
                        {st.note ? ` · ${st.note}` : ''}
                      </p>
                    </div>
                    <div className="font-mono text-sm tabular-nums text-end">
                      <span className="text-[#606F6A]">{st.previousQty}</span>
                      <span className="mx-1.5 inline-block text-[#C9D0C9] rtl:rotate-180">→</span>
                      <span className="font-semibold text-[#111A18]">
                        {st.countedQty} {st.unit}
                      </span>
                      <span
                        className={`ms-2 text-xs ${
                          delta === 0 ? 'text-[#606F6A]' : delta > 0 ? 'text-[#146C43]' : 'text-[#9A6012]'
                        }`}
                      >
                        ({delta > 0 ? '+' : ''}
                        {delta})
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {itemModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F1816]/55 backdrop-blur-[3px] sm:p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="stock-item-modal-title"
          onClick={() => setItemModalOpen(false)}
        >
          <form
            onSubmit={submitItem}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto bg-white border border-[#E1E5E0] rounded-t-3xl sm:rounded-2xl shadow-[0_24px_60px_-16px_rgba(15,24,22,0.28)] p-5 sm:p-6 space-y-4 animate-sheet-up"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="stock-item-modal-title" className="font-display text-xl font-medium tracking-[-0.02em] text-[#111A18]">
                {editingItem ? t.stock.modalEditTitle : t.stock.modalCreateTitle}
              </h2>
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="min-h-[44px] min-w-[44px] -me-1.5 flex items-center justify-center rounded-[10px] text-[#606F6A] hover:bg-[#ECEFED] transition-colors cursor-pointer"
                aria-label={t.actions.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label htmlFor="stk-name" className="block text-xs font-medium text-[#3F4D49] mb-1">
                {t.stock.nameLabel}
              </label>
              <input
                id="stk-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={140}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="stk-cat" className="block text-xs font-medium text-[#3F4D49] mb-1">
                  {t.stock.categoryLabel}
                </label>
                <input
                  id="stk-cat"
                  type="text"
                  maxLength={80}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
              <div>
                <label htmlFor="stk-unit" className="block text-xs font-medium text-[#3F4D49] mb-1">
                  {t.stock.unitLabel}
                </label>
                <input
                  id="stk-unit"
                  type="text"
                  maxLength={40}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="stk-qty" className="block text-xs font-medium text-[#3F4D49] mb-1">
                  {t.stock.qtyLabel}
                </label>
                <input
                  id="stk-qty"
                  type="text"
                  inputMode="decimal"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
              <div>
                <label htmlFor="stk-min" className="block text-xs font-medium text-[#3F4D49] mb-1">
                  {t.stock.minLabel}
                </label>
                <input
                  id="stk-min"
                  type="text"
                  inputMode="decimal"
                  value={minThreshold}
                  onChange={(e) => setMinThreshold(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
              <div>
                <label htmlFor="stk-cost" className="block text-xs font-medium text-[#3F4D49] mb-1">
                  {t.stock.costLabel} ({settings.currency})
                </label>
                <input
                  id="stk-cost"
                  type="text"
                  inputMode="decimal"
                  value={unitCost}
                  onChange={(e) => setUnitCost(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
            </div>

            <div>
              <label htmlFor="stk-note" className="block text-xs font-medium text-[#3F4D49] mb-1">
                {t.stock.noteLabel}
              </label>
              <input
                id="stk-note"
                type="text"
                maxLength={300}
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
              />
            </div>

            {itemError && <p role="alert" className="text-xs font-medium text-[#A62626]">{itemError}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="min-h-[42px] px-4 text-sm font-medium text-[#111A18] bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] rounded-[10px] active:scale-[0.985] transition-all cursor-pointer"
              >
                {t.actions.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 text-sm font-medium livret-btn-primary rounded-[10px] cursor-pointer"
              >
                {t.actions.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {countingItem && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F1816]/55 backdrop-blur-[3px] sm:p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="stock-count-modal-title"
          onClick={() => setCountingItem(null)}
        >
          <form
            onSubmit={submitCount}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto bg-white border border-[#E1E5E0] rounded-t-3xl sm:rounded-2xl shadow-[0_24px_60px_-16px_rgba(15,24,22,0.28)] p-5 sm:p-6 space-y-4 animate-sheet-up"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="stock-count-modal-title" className="font-display text-xl font-medium tracking-[-0.02em] text-[#111A18]">
                  {t.stock.countModalTitle}
                </h2>
                <p className="text-xs text-[#606F6A] mt-0.5">{countingItem.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setCountingItem(null)}
                className="min-h-[44px] min-w-[44px] -mt-1.5 -me-1.5 flex items-center justify-center rounded-[10px] text-[#606F6A] hover:bg-[#ECEFED] transition-colors cursor-pointer"
                aria-label={t.actions.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#F4F5F3] border border-[#E1E5E0] rounded-xl px-4 py-3 text-xs flex items-center justify-between">
              <span className="text-[#3F4D49]">
                {t.stock.prevQty} ({formatDate(countingItem.lastCountDate, settings.dateFormat)})
              </span>
              <span className="font-mono font-semibold text-[#111A18] tabular-nums">
                {countingItem.lastCountedQty} {countingItem.unit}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cnt-val" className="block text-xs font-medium text-[#3F4D49] mb-1">
                  {t.stock.countedQtyLabel}
                </label>
                <input
                  id="cnt-val"
                  type="text"
                  inputMode="decimal"
                  value={countedQty}
                  onChange={(e) => setCountedQty(e.target.value)}
                  className="w-full min-h-[46px] px-3 text-lg font-mono font-semibold tabular-nums bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                  autoFocus
                />
              </div>
              <div>
                <label htmlFor="cnt-date" className="block text-xs font-medium text-[#3F4D49] mb-1">
                  {t.stock.countDateLabel}
                </label>
                <input
                  id="cnt-date"
                  type="date"
                  value={countDate}
                  onChange={(e) => setCountDate(e.target.value)}
                  className="w-full min-h-[46px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cnt-note" className="block text-xs font-medium text-[#3F4D49] mb-1">
                {t.stock.noteLabel}
              </label>
              <input
                id="cnt-note"
                type="text"
                maxLength={300}
                value={countNote}
                onChange={(e) => setCountNote(e.target.value)}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
              />
            </div>

            {countError && <p role="alert" className="text-xs font-medium text-[#A62626]">{countError}</p>}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCountingItem(null)}
                className="min-h-[42px] px-4 text-sm font-medium text-[#111A18] bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] rounded-[10px] active:scale-[0.985] transition-all cursor-pointer"
              >
                {t.actions.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 text-sm font-medium livret-btn-primary rounded-[10px] cursor-pointer"
              >
                {t.stock.saveCountBtn}
              </button>
            </div>
          </form>
        </div>
      )}

      {csvPreview && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F1816]/55 backdrop-blur-[3px] sm:p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="stock-csv-preview-title"
          onClick={() => !isImportingCsv && setCsvPreview(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-xl max-h-[90dvh] overflow-y-auto bg-white border border-[#E1E5E0] rounded-t-3xl sm:rounded-2xl shadow-[0_24px_60px_-16px_rgba(15,24,22,0.28)] p-5 sm:p-6 space-y-4 animate-sheet-up"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="stock-csv-preview-title" className="font-display text-xl font-medium tracking-[-0.02em] text-[#111A18]">
                  {csvCopy.modalTitle}
                </h2>
                <p className="text-xs text-[#606F6A] mt-1">{csvCopy.modalSub}</p>
              </div>
              <button
                type="button"
                disabled={isImportingCsv}
                onClick={() => setCsvPreview(null)}
                className="min-h-[40px] min-w-[40px] -mt-1 -me-1 flex items-center justify-center rounded-[10px] text-[#606F6A] hover:bg-[#ECEFED] transition-colors cursor-pointer"
                aria-label={t.actions.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#ECFDF3] border border-[#BBF7D0] rounded-xl px-3.5 py-2.5">
                <p className="text-[#146C43]">{csvCopy.validRows}</p>
                <p className="font-mono text-base font-bold tabular-nums text-[#146C43] mt-0.5">
                  {csvPreview.rows.length}
                </p>
              </div>
              <div className="bg-[#FEF7EA] border border-[#EAD5AE] rounded-xl px-3.5 py-2.5">
                <p className="text-[#9A6012]">{csvCopy.errorRows}</p>
                <p className="font-mono text-base font-bold tabular-nums text-[#9A6012] mt-0.5">
                  {csvPreview.errors.length}
                </p>
              </div>
            </div>

            <div className="bg-[#F4F5F3] border border-[#E1E5E0] rounded-xl px-3.5 py-2.5 text-xs text-[#3F4D49] leading-relaxed">
              {csvCopy.addNewOnlyNotice}
            </div>

            {(() => {
              const dupSummary = analyzeStockCsvDuplicates(csvPreview.rows, state.stockItems);
              const hasWarnings =
                dupSummary.existingMatches.length > 0 || dupSummary.csvDuplicateNames.length > 0;
              return (
                <>
                  {hasWarnings && (
                    <div className="bg-[#FEF7EA] border border-[#EAD5AE] rounded-xl px-3.5 py-2.5 text-xs text-[#784A0D] space-y-1">
                      {dupSummary.existingMatches.length > 0 && (
                        <p>
                          <span className="font-semibold">{csvCopy.existingDupWarn}</span>{' '}
                          {dupSummary.existingMatches.slice(0, 6).join(', ')}
                          {dupSummary.existingMatches.length > 6
                            ? ` (+${dupSummary.existingMatches.length - 6})`
                            : ''}
                        </p>
                      )}
                      {dupSummary.csvDuplicateNames.length > 0 && (
                        <p>
                          <span className="font-semibold">{csvCopy.csvDupWarn}</span>{' '}
                          {dupSummary.csvDuplicateNames.slice(0, 6).join(', ')}
                          {dupSummary.csvDuplicateNames.length > 6
                            ? ` (+${dupSummary.csvDuplicateNames.length - 6})`
                            : ''}
                        </p>
                      )}
                    </div>
                  )}

                  {csvPreview.errors.length > 0 && (
                    <div className="bg-[#FEF2F2] border border-[#F5C6C6] rounded-xl px-3.5 py-2.5 text-xs text-[#A62626] space-y-1 max-h-32 overflow-y-auto">
                      {csvPreview.errors.slice(0, 10).map((err, idx) => (
                        <p key={`${err.line}-${idx}`}>
                          L{err.line}: {err.message}
                        </p>
                      ))}
                    </div>
                  )}

                  {csvPreview.rows.length > 0 && (
                    <div className="overflow-x-auto border border-[#E1E5E0] rounded-xl">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#F8F9F8] border-b border-[#E1E5E0] text-[#606F6A]">
                            <th className="py-2 px-3 text-start font-medium">{csvCopy.colName}</th>
                            <th className="py-2 px-3 text-start font-medium">{csvCopy.colCat}</th>
                            <th className="py-2 px-3 text-end font-medium">{csvCopy.colQty}</th>
                            <th className="py-2 px-3 text-end font-medium">{csvCopy.colMin}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECEFED]">
                          {csvPreview.rows.slice(0, 12).map((row, i) => {
                            const flags = dupSummary.rowFlags[i];
                            const flagged = flags?.matchesExisting || flags?.duplicateInCsv;
                            return (
                              <tr key={`${row.name}-${i}`} className={flagged ? 'bg-[#FEF7EA]/70' : undefined}>
                                <td className="py-2 px-3 font-medium text-[#111A18]">
                                  <span>{row.name}</span>
                                  {flags?.matchesExisting && (
                                    <span className="ms-1.5 text-[10px] font-semibold text-[#9A6012]">
                                      · {csvCopy.dupBadgeExisting}
                                    </span>
                                  )}
                                  {flags?.duplicateInCsv && (
                                    <span className="ms-1.5 text-[10px] font-semibold text-[#9A6012]">
                                      · {csvCopy.dupBadgeCsv}
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-3 text-[#3F4D49]">{row.category}</td>
                                <td className="py-2 px-3 text-end font-mono tabular-nums text-[#111A18]">
                                  {row.lastCountedQty} {row.unit}
                                </td>
                                <td className="py-2 px-3 text-end font-mono tabular-nums text-[#606F6A]">
                                  {row.minThreshold}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      {csvPreview.rows.length > 12 && (
                        <p className="px-3 py-2 text-[11px] text-[#606F6A] border-t border-[#ECEFED]">
                          +{csvPreview.rows.length - 12} {csvCopy.moreRows}
                        </p>
                      )}
                    </div>
                  )}
                </>
              );
            })()}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isImportingCsv}
                onClick={() => setCsvPreview(null)}
                className="min-h-[42px] px-4 text-xs font-medium text-[#111A18] bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] rounded-[10px] active:scale-[0.985] transition-all cursor-pointer"
              >
                {t.actions.cancel}
              </button>
              <button
                type="button"
                disabled={isImportingCsv || csvPreview.rows.length === 0 || !onImportStockCsv}
                onClick={async () => {
                  if (!onImportStockCsv || csvPreview.rows.length === 0) return;
                  setIsImportingCsv(true);
                  try {
                    const count = await onImportStockCsv(csvPreview.rows);
                    if (count !== null) setCsvPreview(null);
                  } finally {
                    setIsImportingCsv(false);
                  }
                }}
                className="min-h-[42px] px-5 text-xs font-medium livret-btn-primary disabled:opacity-60 rounded-[10px] cursor-pointer"
              >
                {isImportingCsv ? csvCopy.importingBtn : csvCopy.confirmBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
