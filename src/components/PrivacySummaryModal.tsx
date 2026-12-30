import React, { useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import type { Locale } from '../types/store';

interface PrivacySummaryModalProps {
  open: boolean;
  locale: Locale;
  onClose: () => void;
}

const PRIVACY_COPY: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    items: Array<{ heading: string; body: string }>;
    disclaimer: string;
    close: string;
  }
> = {
  en: {
    title: 'Privacy & data summary',
    subtitle: 'How Livret handles your shop records and account information.',
    items: [
      {
        heading: 'What we store',
        body: 'Your account identifier (email address), shop profile (name, owner name, activity, currency, language), and the ledger records you enter (sales summaries, returns, purchases, supplier payments, expenses, cash movements, stocktakes, customer credit book, and edit history).',
      },
      {
        heading: 'Owner-only isolation',
        body: 'Every shop record is bound to your authenticated owner ID and protected by Firestore security rules. Other accounts — including other customers — cannot read or modify your store records.',
      },
      {
        heading: 'No ads or data selling',
        body: 'Livret does not embed third-party advertising trackers or sell your business figures.',
      },
      {
        heading: 'Your data, portable anytime',
        body: 'Export ledger records to CSV or download a JSON backup (12 data collections; excludes shop settings and audit history) directly from Settings at any time.',
      },
      {
        heading: 'External purchase & manual access',
        body: 'Purchases are arranged and paid outside the app. Livret never collects payment card details or processes online payments. Access is enabled manually for your verified email address after payment confirmation.',
      },
      {
        heading: 'Permanent deletion',
        body: 'While your account is active, you can permanently delete your store records and account from Settings. Deletion removes only your own data and cannot be undone.',
      },
    ],
    disclaimer:
      'Note: Livret is a daily management ledger and cashbook, not a certified statutory accounting or tax filing service. Formal Terms and Privacy Policy documentation should be reviewed for your commercial market.',
    close: 'Close',
  },
  fr: {
    title: 'Confidentialité et données',
    subtitle: 'Comment Livret traite les données de votre boutique et votre compte.',
    items: [
      {
        heading: 'Données enregistrées',
        body: 'Votre identifiant de compte (adresse e-mail), le profil de la boutique (nom, propriétaire, activité, devise, langue) et les écritures saisies (ventes résumées, retours, achats, règlements fournisseurs, dépenses, caisse, inventaires, crédits clients et historique des modifications).',
      },
      {
        heading: 'Isolation par propriétaire',
        body: 'Chaque document est lié à votre identifiant authentifié et protégé par les règles de sécurité Firestore. Aucun autre compte ne peut consulter ni modifier vos données.',
      },
      {
        heading: 'Aucune publicité ni revente',
        body: 'Livret n’intègre aucun traceur publicitaire tiers et ne vend pas vos chiffres commerciaux.',
      },
      {
        heading: 'Export libre à tout moment',
        body: 'Exportez vos écritures en CSV ou téléchargez une sauvegarde JSON (12 collections de données ; hors paramètres et journal d’audit) depuis les Paramètres à tout moment.',
      },
      {
        heading: 'Achat externe et accès manuel',
        body: 'L’achat et le paiement se font en dehors de l’application. Livret ne collecte jamais de carte bancaire et ne traite aucun paiement en ligne. L’accès est activé manuellement pour votre adresse e-mail vérifiée après confirmation.',
      },
      {
        heading: 'Suppression définitive',
        body: 'Tant que votre compte est actif, vous pouvez supprimer définitivement les données de votre boutique et votre compte depuis les Paramètres. Cette action est irréversible.',
      },
    ],
    disclaimer:
      'Note : Livret est un cahier de gestion quotidien, et non un logiciel de comptabilité fiscale certifié. Les mentions légales et la politique de confidentialité formelles doivent être validées pour votre marché.',
    close: 'Fermer',
  },
  it: {
    title: 'Privacy e riepilogo dati',
    subtitle: 'Come Livret gestisce i dati del tuo negozio e il tuo account.',
    items: [
      {
        heading: 'Dati salvati',
        body: 'Il tuo identificatore di account (indirizzo email), il profilo del negozio (nome, titolare, attività, valuta, lingua) e le registrazioni inserite (riepiloghi vendite, resi, acquisti, pagamenti fornitori, spese, cassa, inventari, crediti clienti e cronologia modifiche).',
      },
      {
        heading: 'Isolamento per titolare',
        body: 'Ogni record è collegato al tuo ID autenticato e protetto dalle regole di sicurezza Firestore. Altri account non possono leggere né modificare i tuoi dati.',
      },
      {
        heading: 'Nessuna pubblicità o rivendita',
        body: 'Livret non integra tracker pubblicitari di terze parti e non vende i dati della tua attività.',
      },
      {
        heading: 'Esportazione in qualsiasi momento',
        body: 'Esporta il registro in CSV o scarica un backup JSON (12 raccolte di dati; esclusi impostazioni negozio e cronologia audit) dalle Impostazioni quando vuoi.',
      },
      {
        heading: 'Acquisto esterno e accesso manuale',
        body: 'Acquisto e pagamento avvengono fuori dall’app. Livret non raccoglie dati di carte né elabora pagamenti online. L’accesso viene attivato manualmente per la tua email verificata dopo la conferma.',
      },
      {
        heading: 'Eliminazione permanente',
        body: 'Finché il tuo account è attivo, puoi eliminare definitivamente i dati del negozio e l’account dalle Impostazioni. L’operazione riguarda solo i tuoi dati ed è irreversibile.',
      },
    ],
    disclaimer:
      'Nota: Livret è un registro gestionale quotidiano e non sostituisce una contabilità fiscale certificata. I termini legali e l’informativa privacy formali vanno verificati per il tuo mercato.',
    close: 'Chiudi',
  },
  ar: {
    title: 'ملخص الخصوصية والبيانات',
    subtitle: 'كيف يتعامل Livret مع سجلات متجرك ومعلومات حسابك.',
    items: [
      {
        heading: 'البيانات التي نحفظها',
        body: 'معرف حسابك (البريد الإلكتروني)، وملف المتجر (الاسم، اسم المالك، النشاط، العملة، اللغة)، والسجلات التي تُدخلها (ملخصات المبيعات، المرتجعات، المشتريات، أداءات الموردين، المصاريف، حركات الصندوق، الجرد، دفتر ديون الزبائن، وسجل التعديلات).',
      },
      {
        heading: 'عزل خاص بالمالك فقط',
        body: 'كل سجل في المتجر مرتبط بمعرف المالك الموثّق ومحمي بقواعد أمان Firestore. لا يمكن لأي حساب آخر — بما في ذلك الزبائن الآخرون — قراءة سجلات متجرك أو تعديلها.',
      },
      {
        heading: 'دون إعلانات أو بيع للبيانات',
        body: 'لا يتضمن Livret أي متتبعات إعلانية خارجية ولا يبيع أرقام نشاطك التجاري.',
      },
      {
        heading: 'بياناتك قابلة للتصدير في أي وقت',
        body: 'صدّر عمليات السجل إلى ملف CSV أو حمّل نسخة احتياطية JSON (12 مجموعة بيانات؛ باستثناء إعدادات المتجر وسجل التدقيق) مباشرة من الإعدادات في أي وقت.',
      },
      {
        heading: 'شراء خارجي وتفعيل يدوي',
        body: 'يتم الشراء والدفع خارج التطبيق مباشرة. لا يجمع Livret أبداً بيانات البطاقات البنكية ولا يعالج مدفوعات عبر الإنترنت. يُفعَّل الوصول يدوياً لبريدك الإلكتروني المؤكّد بعد تأكيد الدفع.',
      },
      {
        heading: 'الحذف النهائي',
        body: 'ما دام حسابك نشطاً، يمكنك حذف سجلات متجرك وحسابك نهائياً من الإعدادات. يزيل الحذف بياناتك الخاصة فقط ولا يمكن التراجع عنه.',
      },
    ],
    disclaimer:
      'ملاحظة: Livret هو دفتر تسيير يومي وكتاب صندوق، وليس خدمة محاسبة قانونية أو ضريبية معتمدة. ينبغي مراجعة الشروط الرسمية وسياسة الخصوصية بما يناسب سوقك.',
    close: 'إغلاق',
  },
};

export const PrivacySummaryModal: React.FC<PrivacySummaryModalProps> = ({
  open,
  locale,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const copy = PRIVACY_COPY[locale] ?? PRIVACY_COPY.en;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F1816]/55 backdrop-blur-[3px] sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-summary-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88vh] flex flex-col overflow-hidden bg-white border border-[#E1E5E0] rounded-t-3xl sm:rounded-2xl shadow-[0_24px_60px_-16px_rgba(15,24,22,0.28)] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 bg-white/95 backdrop-blur-sm border-b border-[#ECEFED] shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-9 h-9 rounded-[10px] bg-[#EAF1EF] border border-[#C2D5CF] text-[#16423C] flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="privacy-summary-title"
                className="font-display text-xl font-medium text-[#111A18] tracking-[-0.02em]"
              >
                {copy.title}
              </h2>
              <p className="text-xs text-[#606F6A] mt-0.5 leading-relaxed">{copy.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mt-1.5 -me-2 flex items-center justify-center rounded-[10px] text-[#606F6A] hover:bg-[#ECEFED] hover:text-[#111A18] transition-colors shrink-0 cursor-pointer"
            aria-label={copy.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          <dl className="divide-y divide-[#ECEFED]">
            {copy.items.map((item, idx) => (
              <div key={item.heading} className={idx === 0 ? 'pb-4' : 'py-4 last:pb-0'}>
                <dt className="text-sm font-semibold text-[#111A18]">{item.heading}</dt>
                <dd className="text-[13px] text-[#3F4D49] mt-1.5 leading-[1.6]">{item.body}</dd>
              </div>
            ))}
          </dl>

          <div className="bg-[#F4F5F3] border border-[#E1E5E0] rounded-xl px-4 py-3 text-xs text-[#3F4D49] leading-[1.6]">
            {copy.disclaimer}
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 bg-[#F8F9F8] border-t border-[#ECEFED] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 livret-btn-primary text-sm font-medium rounded-[10px] cursor-pointer"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </div>
  );
};
