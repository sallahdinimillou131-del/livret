import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, PauseCircle, Plus, RefreshCw, Search, ShieldCheck, XCircle } from 'lucide-react';
import type { AuthorizedUserRecord, AuthorizedUserStatus, Locale } from '../types/store';
import {
  listAuthorizedUsers,
  saveAuthorizedUser,
  setAuthorizedUserStatus,
} from '../services/firestoreService';
import { isValidEmailFormat, normalizeEmailKey, OWNER_EMAIL } from '../config/access';
import { ConfirmDialog } from './ui/Primitives';

interface CustomerAccessPanelProps {
  locale: Locale;
  ownerUid: string;
  onNotify: (message: string, tone?: 'neutral' | 'success' | 'error') => void;
}

const COPY: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    emailLabel: string;
    nameLabel: string;
    noteLabel: string;
    addBtn: string;
    addingBtn: string;
    refreshBtn: string;
    searchPlaceholder: string;
    filters: Record<'all' | AuthorizedUserStatus, string>;
    statuses: Record<AuthorizedUserStatus, string>;
    empty: string;
    noMatches: string;
    suspend: string;
    revoke: string;
    reactivate: string;
    invalidEmail: string;
    ownerProtected: string;
    addedMsg: string;
    updatedMsg: string;
    loadError: string;
    saveError: string;
    confirmSuspendTitle: string;
    confirmSuspendDesc: string;
    confirmRevokeTitle: string;
    confirmRevokeDesc: string;
    confirmBtn: string;
    cancelBtn: string;
    dataPreservedNote: string;
    activatedLabel: string;
    updatedLabel: string;
  }
> = {
  en: {
    title: 'Customer access management',
    subtitle:
      'Authorize customer email addresses after confirming external payment. Access is enforced directly by Firestore security rules.',
    emailLabel: 'Customer email',
    nameLabel: 'Customer name (optional)',
    noteLabel: 'Reference note (optional)',
    addBtn: 'Authorize email',
    addingBtn: 'Saving…',
    refreshBtn: 'Refresh list',
    searchPlaceholder: 'Search email, name, or note…',
    filters: { all: 'All', active: 'Active', suspended: 'Suspended', revoked: 'Revoked' },
    statuses: { active: 'Active', suspended: 'Suspended', revoked: 'Revoked' },
    empty: 'No customer emails authorized yet. Add an email above after confirming payment.',
    noMatches: 'No authorized emails match your filter.',
    suspend: 'Suspend',
    revoke: 'Revoke',
    reactivate: 'Reactivate',
    invalidEmail: 'Enter a valid email address.',
    ownerProtected: 'The app owner email always retains access.',
    addedMsg: 'Customer email authorized.',
    updatedMsg: 'Access status updated.',
    loadError: 'Could not load authorized emails.',
    saveError: 'Could not save authorization change.',
    confirmSuspendTitle: 'Suspend customer access?',
    confirmSuspendDesc:
      'The customer will be blocked from opening their workspace immediately. All shop records remain safely preserved and can be restored anytime.',
    confirmRevokeTitle: 'Revoke customer access?',
    confirmRevokeDesc:
      'The customer will be blocked from opening their workspace. All shop records remain safely preserved unless explicitly deleted.',
    confirmBtn: 'Confirm',
    cancelBtn: 'Cancel',
    dataPreservedNote: 'Owner-only panel: you can manage access emails without viewing any customer shop data.',
    activatedLabel: 'Added',
    updatedLabel: 'Updated',
  },
  fr: {
    title: 'Gestion des accès clients',
    subtitle:
      'Autorisez les adresses e-mail des clients après confirmation du paiement externe. L’accès est appliqué par les règles de sécurité Firestore.',
    emailLabel: 'E-mail du client',
    nameLabel: 'Nom du client (optionnel)',
    noteLabel: 'Note de référence (optionnel)',
    addBtn: 'Autoriser l’e-mail',
    addingBtn: 'Enregistrement…',
    refreshBtn: 'Actualiser',
    searchPlaceholder: 'Rechercher e-mail, nom ou note…',
    filters: { all: 'Tous', active: 'Actifs', suspended: 'Suspendus', revoked: 'Révoqués' },
    statuses: { active: 'Actif', suspended: 'Suspendu', revoked: 'Révoqué' },
    empty: 'Aucun e-mail client autorisé pour le moment. Ajoutez une adresse après confirmation du paiement.',
    noMatches: 'Aucun e-mail ne correspond au filtre.',
    suspend: 'Suspendre',
    revoke: 'Révoquer',
    reactivate: 'Réactiver',
    invalidEmail: 'Saisissez une adresse e-mail valide.',
    ownerProtected: 'L’adresse du propriétaire conserve toujours son accès.',
    addedMsg: 'Adresse e-mail autorisée.',
    updatedMsg: 'Statut d’accès mis à jour.',
    loadError: 'Impossible de charger les accès autorisés.',
    saveError: 'Impossible d’enregistrer la modification.',
    confirmSuspendTitle: 'Suspendre l’accès client ?',
    confirmSuspendDesc:
      'Le client ne pourra plus ouvrir son espace. Toutes ses données de boutique restent conservées et pourront être rétablies à tout moment.',
    confirmRevokeTitle: 'Révoquer l’accès client ?',
    confirmRevokeDesc:
      'Le client ne pourra plus ouvrir son espace. Toutes ses données de boutique restent conservées sauf suppression explicite.',
    confirmBtn: 'Confirmer',
    cancelBtn: 'Annuler',
    dataPreservedNote:
      'Panneau réservé au propriétaire : vous gérez les accès sans jamais voir les données des boutiques clientes.',
    activatedLabel: 'Ajouté',
    updatedLabel: 'Modifié',
  },
  it: {
    title: 'Gestione accessi clienti',
    subtitle:
      'Autorizza gli indirizzi email dei clienti dopo la conferma del pagamento esterno. L’accesso è applicato direttamente dalle regole di sicurezza Firestore.',
    emailLabel: 'Email cliente',
    nameLabel: 'Nome cliente (opzionale)',
    noteLabel: 'Nota di riferimento (opzionale)',
    addBtn: 'Autorizza email',
    addingBtn: 'Salvataggio…',
    refreshBtn: 'Aggiorna',
    searchPlaceholder: 'Cerca email, nome o nota…',
    filters: { all: 'Tutti', active: 'Attivi', suspended: 'Sospesi', revoked: 'Revocati' },
    statuses: { active: 'Attivo', suspended: 'Sospeso', revoked: 'Revocato' },
    empty: 'Nessuna email cliente ancora autorizzata. Aggiungine una dopo la conferma del pagamento.',
    noMatches: 'Nessuna email corrisponde al filtro.',
    suspend: 'Sospendi',
    revoke: 'Revoca',
    reactivate: 'Riattiva',
    invalidEmail: 'Inserisci un indirizzo email valido.',
    ownerProtected: 'L’email del titolare mantiene sempre l’accesso.',
    addedMsg: 'Email cliente autorizzata.',
    updatedMsg: 'Stato accesso aggiornato.',
    loadError: 'Impossibile caricare gli accessi autorizzati.',
    saveError: 'Impossibile salvare la modifica.',
    confirmSuspendTitle: 'Sospendere l’accesso cliente?',
    confirmSuspendDesc:
      'Il cliente sarà immediatamente bloccato dall’apertura del suo spazio. Tutti i dati del negozio restano conservati e ripristinabili.',
    confirmRevokeTitle: 'Revocare l’accesso cliente?',
    confirmRevokeDesc:
      'Il cliente non potrà più aprire il suo spazio. Tutti i dati del negozio restano conservati salvo eliminazione esplicita.',
    confirmBtn: 'Conferma',
    cancelBtn: 'Annulla',
    dataPreservedNote:
      'Pannello riservato al titolare: gestisci gli accessi senza accedere ai dati dei negozi clienti.',
    activatedLabel: 'Aggiunto',
    updatedLabel: 'Aggiornato',
  },
  ar: {
    title: 'إدارة صلاحيات وصول الزبائن',
    subtitle:
      'فوّض عناوين البريد الإلكتروني للزبائن بعد تأكيد الدفع الخارجي. تُطبَّق الصلاحيات مباشرة عبر قواعد أمان Firestore.',
    emailLabel: 'البريد الإلكتروني للزبون',
    nameLabel: 'اسم الزبون (اختياري)',
    noteLabel: 'ملاحظة مرجعية (اختياري)',
    addBtn: 'تفويض البريد',
    addingBtn: 'جارٍ الحفظ…',
    refreshBtn: 'تحديث القائمة',
    searchPlaceholder: 'البحث بالبريد أو الاسم أو الملاحظة…',
    filters: { all: 'الكل', active: 'نشط', suspended: 'معلّق', revoked: 'ملغى' },
    statuses: { active: 'نشط', suspended: 'معلّق', revoked: 'ملغى' },
    empty: 'لا توجد عناوين بريد مفوّضة بعد. أضف بريداً أعلاه بعد تأكيد الدفع.',
    noMatches: 'لا توجد عناوين مطابقة للتصفية.',
    suspend: 'تعليق',
    revoke: 'إلغاء',
    reactivate: 'إعادة التفعيل',
    invalidEmail: 'أدخل عنوان بريد إلكتروني صحيحاً.',
    ownerProtected: 'يحتفظ بريد مالك التطبيق بصلاحية الوصول دائماً.',
    addedMsg: 'تم تفويض بريد الزبون.',
    updatedMsg: 'تم تحديث حالة الوصول.',
    loadError: 'تعذّر تحميل العناوين المفوّضة.',
    saveError: 'تعذّر حفظ تغيير الصلاحية.',
    confirmSuspendTitle: 'تعليق وصول الزبون؟',
    confirmSuspendDesc:
      'سيُمنع الزبون فوراً من فتح مساحة عمله. تبقى جميع سجلات متجره محفوظة بأمان ويمكن استعادتها في أي وقت.',
    confirmRevokeTitle: 'إلغاء وصول الزبون؟',
    confirmRevokeDesc:
      'سيُمنع الزبون من فتح مساحة عمله. تبقى جميع سجلات متجره محفوظة بأمان ما لم تُحذف صراحةً.',
    confirmBtn: 'تأكيد',
    cancelBtn: 'إلغاء',
    dataPreservedNote: 'لوحة خاصة بالمالك فقط: يمكنك إدارة عناوين الوصول دون الاطلاع على بيانات أي متجر.',
    activatedLabel: 'تاريخ الإضافة',
    updatedLabel: 'آخر تحديث',
  },
};

function formatAccessTimestamp(iso: string | undefined, locale: Locale): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return '—';
  const intlLocale =
    locale === 'fr' ? 'fr-FR' : locale === 'it' ? 'it-IT' : locale === 'ar' ? 'ar-MA-u-nu-latn' : 'en-GB';
  try {
    return new Intl.DateTimeFormat(intlLocale, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(parsed));
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

export const CustomerAccessPanel: React.FC<CustomerAccessPanelProps> = ({
  locale,
  ownerUid,
  onNotify,
}) => {
  const copy = COPY[locale] ?? COPY.en;
  const [records, setRecords] = useState<AuthorizedUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | AuthorizedUserStatus>('all');
  const [confirmAction, setConfirmAction] = useState<{
    email: string;
    nextStatus: 'suspended' | 'revoked';
  } | null>(null);

  const mountedRef = React.useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listAuthorizedUsers();
      if (mountedRef.current) setRecords(list);
    } catch {
      if (mountedRef.current) onNotify(copy.loadError, 'error');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [copy.loadError, onNotify]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const counts = useMemo(() => {
    let active = 0;
    let suspended = 0;
    let revoked = 0;
    for (const r of records) {
      if (r.status === 'active') active += 1;
      else if (r.status === 'suspended') suspended += 1;
      else if (r.status === 'revoked') revoked += 1;
    }
    return { all: records.length, active, suspended, revoked };
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      if (filter !== 'all' && rec.status !== filter) return false;
      if (!q) return true;
      return (
        rec.email.toLowerCase().includes(q) ||
        (rec.customerName ?? '').toLowerCase().includes(q) ||
        (rec.note ?? '').toLowerCase().includes(q)
      );
    });
  }, [records, search, filter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const normalized = normalizeEmailKey(emailInput);
    if (!isValidEmailFormat(normalized)) {
      setFormError(copy.invalidEmail);
      return;
    }
    if (normalized === OWNER_EMAIL) {
      setFormError(copy.ownerProtected);
      return;
    }
    setFormError(null);
    setBusy(true);
    try {
      await saveAuthorizedUser({
        email: normalized,
        customerName: nameInput.trim() || undefined,
        note: noteInput.trim() || undefined,
        status: 'active',
        ownerUid,
      });
      setEmailInput('');
      setNameInput('');
      setNoteInput('');
      await loadList();
      onNotify(copy.addedMsg, 'success');
    } catch {
      onNotify(copy.saveError, 'error');
    } finally {
      setBusy(false);
    }
  };

  const applyStatusChange = async (email: string, status: AuthorizedUserStatus) => {
    if (busy) return;
    setBusy(true);
    try {
      await setAuthorizedUserStatus({ email, status, ownerUid });
      await loadList();
      onNotify(copy.updatedMsg, 'success');
    } catch {
      onNotify(copy.saveError, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="livret-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-[10px] bg-[#EBF2F0] text-[#16423C] flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-medium tracking-[-0.015em] text-[#111A18]">{copy.title}</h2>
            <p className="text-xs text-[#606F6A] mt-0.5 leading-relaxed">{copy.subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadList()}
          className="min-h-[38px] px-3 bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] text-[#111A18] text-xs font-medium rounded-[10px] inline-flex items-center gap-1.5 whitespace-nowrap self-start active:scale-[0.985] transition-all cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#3F4D49] ${loading ? 'animate-spin' : ''}`} />
          <span>{copy.refreshBtn}</span>
        </button>
      </div>

      <p className="text-xs text-[#3F4D49] bg-[#F4F5F3] border border-[#E1E5E0] rounded-xl px-3.5 py-2.5 leading-relaxed">
        {copy.dataPreservedNote}
      </p>

      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        <div className="sm:col-span-4">
          <label htmlFor="auth-email-input" className="block text-xs font-medium text-[#3F4D49] mb-1">
            {copy.emailLabel}
          </label>
          <input
            id="auth-email-input"
            type="email"
            required
            maxLength={200}
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="customer@example.com"
            className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
          />
        </div>
        <div className="sm:col-span-3">
          <label htmlFor="auth-name-input" className="block text-xs font-medium text-[#3F4D49] mb-1">
            {copy.nameLabel}
          </label>
          <input
            id="auth-name-input"
            type="text"
            maxLength={120}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
          />
        </div>
        <div className="sm:col-span-3">
          <label htmlFor="auth-note-input" className="block text-xs font-medium text-[#3F4D49] mb-1">
            {copy.noteLabel}
          </label>
          <input
            id="auth-note-input"
            type="text"
            maxLength={400}
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            className="w-full min-h-[42px] px-3 text-sm bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="sm:col-span-2 min-h-[42px] px-3.5 livret-btn-primary disabled:opacity-60 text-xs font-medium rounded-[10px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{busy ? copy.addingBtn : copy.addBtn}</span>
        </button>
      </form>
      {formError && (
        <p role="alert" className="text-xs font-medium text-[#A62626]">
          {formError}
        </p>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#606F6A] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full min-h-[38px] ps-8 pe-3 text-xs bg-white border border-[#DCE1DC] rounded-[10px] livret-control"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#ECEFED] border border-[#E1E5E0]/70 rounded-xl overflow-x-auto no-scrollbar">
          {(['all', 'active', 'suspended', 'revoked'] as const).map((statusKey) => (
            <button
              key={statusKey}
              type="button"
              onClick={() => setFilter(statusKey)}
              className={`min-h-[32px] px-2.5 rounded-[8px] text-xs font-medium whitespace-nowrap cursor-pointer transition-all ${
                filter === statusKey
                  ? 'bg-white text-[#111A18] shadow-[0_1px_2px_rgba(17,26,24,0.08)]'
                  : 'text-[#3F4D49] hover:text-[#111A18]'
              }`}
            >
              {copy.filters[statusKey]} ({counts[statusKey]})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-[#606F6A]">{copy.addingBtn}</div>
      ) : records.length === 0 ? (
        <div className="py-8 text-center text-xs text-[#606F6A] bg-[#F4F5F3] rounded-xl border border-dashed border-[#DCE1DC]">
          {copy.empty}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-6 text-center text-xs text-[#606F6A]">{copy.noMatches}</div>
      ) : (
        <ul className="divide-y divide-[#ECEFED] border border-[#E1E5E0] rounded-xl overflow-hidden">
          {filtered.map((rec) => {
            const statusTone =
              rec.status === 'active'
                ? 'text-[#146C43] bg-[#ECFDF3] border-[#BBF7D0]'
                : rec.status === 'suspended'
                  ? 'text-[#9A6012] bg-[#FEF7EA] border-[#EAD5AE]'
                  : 'text-[#A62626] bg-[#FEF2F2] border-[#F5C6C6]';
            return (
              <li
                key={rec.email}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white hover:bg-[#F8F9F8] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span dir="ltr" className="font-mono text-xs font-semibold text-[#111A18] break-all bidi-isolate">
                      {rec.email}
                    </span>
                    <span className={`px-2 py-0.5 text-[11px] font-medium rounded-md border ${statusTone}`}>
                      {copy.statuses[rec.status]}
                    </span>
                  </div>
                  {(rec.customerName || rec.note) && (
                    <p className="text-xs text-[#606F6A] mt-0.5">
                      {[rec.customerName, rec.note].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  <p className="text-[11px] text-[#606F6A] mt-1 font-mono tabular-nums">
                    {copy.activatedLabel}: {formatAccessTimestamp(rec.createdAt, locale)}
                    {' · '}
                    {copy.updatedLabel}: {formatAccessTimestamp(rec.updatedAt, locale)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {rec.status !== 'active' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void applyStatusChange(rec.email, 'active')}
                      className="min-h-[34px] px-2.5 text-xs font-medium text-[#146C43] bg-[#ECFDF3] hover:bg-[#DCFCE7] border border-[#BBF7D0] rounded-[9px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{copy.reactivate}</span>
                    </button>
                  )}
                  {rec.status === 'active' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmAction({ email: rec.email, nextStatus: 'suspended' })}
                      className="min-h-[34px] px-2.5 text-xs font-medium text-[#9A6012] bg-[#FEF7EA] hover:bg-[#FAEFDB] border border-[#EAD5AE] rounded-[9px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <PauseCircle className="w-3.5 h-3.5" />
                      <span>{copy.suspend}</span>
                    </button>
                  )}
                  {rec.status !== 'revoked' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmAction({ email: rec.email, nextStatus: 'revoked' })}
                      className="min-h-[34px] px-2.5 text-xs font-medium text-[#A62626] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#F5C6C6] rounded-[9px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>{copy.revoke}</span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.nextStatus === 'revoked' ? copy.confirmRevokeTitle : copy.confirmSuspendTitle
        }
        description={
          confirmAction?.nextStatus === 'revoked' ? copy.confirmRevokeDesc : copy.confirmSuspendDesc
        }
        confirmLabel={copy.confirmBtn}
        cancelLabel={copy.cancelBtn}
        destructive={confirmAction?.nextStatus === 'revoked'}
        onConfirm={() => {
          const action = confirmAction;
          setConfirmAction(null);
          if (action) void applyStatusChange(action.email, action.nextStatus);
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </section>
  );
};
