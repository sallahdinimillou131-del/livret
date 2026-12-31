import React, { useState } from 'react';
import { Check, Copy, Lock, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { LivretLogo } from './brand/LivretLogo';
import type { Locale } from '../types/store';
import type { AccessCheckStatus } from '../services/firestoreService';

interface AccessGateScreenProps {
  locale: Locale;
  email: string;
  status: Exclude<AccessCheckStatus, 'owner' | 'active'>;
  checking: boolean;
  onRetry: () => void;
  onSignOut: () => void;
}

const COPY: Record<
  Locale,
  {
    titles: Record<Exclude<AccessCheckStatus, 'owner' | 'active'>, string>;
    descriptions: Record<Exclude<AccessCheckStatus, 'owner' | 'active'>, string>;
    emailLabel: string;
    copy: string;
    copied: string;
    dataNote: string;
    externalNote: string;
    retry: string;
    checking: string;
    signOut: string;
  }
> = {
  en: {
    titles: {
      not_authorized: 'Access pending activation',
      suspended: 'Access temporarily suspended',
      revoked: 'Access revoked',
      unverified: 'Verified email required',
    },
    descriptions: {
      not_authorized:
        'Your account is signed in, but this email address has not been authorized to open a Livret workspace yet.',
      suspended:
        'Access for this account is currently suspended. Contact the Livret owner to restore access.',
      revoked:
        'Access for this account has been revoked. Contact the Livret owner if you believe this is an error.',
      unverified:
        'Please sign in with a verified email address (Google Sign-In or email sign-in link) so your access can be verified.',
    },
    emailLabel: 'Signed-in email',
    copy: 'Copy',
    copied: 'Copied',
    dataNote:
      'Existing shop records remain preserved and are never deleted when access is suspended or revoked.',
    externalNote:
      'Registration is automatic and free. Sign in with Google or a verified email link to open your private workspace immediately.',
    retry: 'Check access again',
    checking: 'Checking…',
    signOut: 'Sign out',
  },
  fr: {
    titles: {
      not_authorized: 'Accès en attente d’activation',
      suspended: 'Accès temporairement suspendu',
      revoked: 'Accès révoqué',
      unverified: 'E-mail vérifié requis',
    },
    descriptions: {
      not_authorized:
        'Votre compte est connecté, mais cette adresse e-mail n’est pas encore autorisée à ouvrir un espace Livret.',
      suspended:
        'L’accès de ce compte est actuellement suspendu. Contactez le propriétaire de Livret pour rétablir l’accès.',
      revoked:
        'L’accès de ce compte a été révoqué. Contactez le propriétaire de Livret si vous pensez qu’il s’agit d’une erreur.',
      unverified:
        'Connectez-vous avec une adresse e-mail vérifiée (Google ou lien e-mail) afin que votre autorisation puisse être contrôlée.',
    },
    emailLabel: 'E-mail connecté',
    copy: 'Copier',
    copied: 'Copié',
    dataNote:
      'Les données de boutique existantes restent conservées et ne sont pas supprimées en cas de suspension ou de révocation.',
    externalNote:
      'L’inscription est automatique et gratuite. Connectez-vous avec Google ou un lien e-mail vérifié pour ouvrir immédiatement votre espace privé.',
    retry: 'Vérifier à nouveau',
    checking: 'Vérification…',
    signOut: 'Se déconnecter',
  },
  it: {
    titles: {
      not_authorized: 'Accesso in attesa di attivazione',
      suspended: 'Accesso temporaneamente sospeso',
      revoked: 'Accesso revocato',
      unverified: 'Email verificata richiesta',
    },
    descriptions: {
      not_authorized:
        'Il tuo account è connesso, ma questo indirizzo email non è ancora autorizzato ad aprire uno spazio Livret.',
      suspended:
        'L’accesso per questo account è attualmente sospeso. Contatta il titolare di Livret per ripristinarlo.',
      revoked:
        'L’accesso per questo account è stato revocato. Contatta il titolare di Livret se ritieni si tratti di un errore.',
      unverified:
        'Accedi con un indirizzo email verificato (Google o link email) affinché il tuo accesso possa essere verificato.',
    },
    emailLabel: 'Email connessa',
    copy: 'Copia',
    copied: 'Copiata',
    dataNote:
      'I dati esistenti del negozio restano conservati e non vengono eliminati in caso di sospensione o revoca.',
    externalNote:
      'La registrazione è automatica e gratuita. Accedi con Google o con un link email verificato per aprire subito il tuo spazio privato.',
    retry: 'Verifica di nuovo',
    checking: 'Verifica…',
    signOut: 'Esci',
  },
  ar: {
    titles: {
      not_authorized: 'الوصول بانتظار التفعيل',
      suspended: 'تم تعليق الوصول مؤقتاً',
      revoked: 'تم إلغاء الوصول',
      unverified: 'يتطلب بريداً إلكترونياً مؤكّداً',
    },
    descriptions: {
      not_authorized:
        'أنت مسجّل الدخول حالياً، لكن عنوان البريد الإلكتروني هذا غير مفوّض بعد لفتح مساحة عمل Livret.',
      suspended:
        'تم تعليق الوصول لهذا الحساب حالياً. تواصل مع مالك Livret لإعادة تفعيل الدخول.',
      revoked:
        'تم إلغاء الوصول لهذا الحساب. تواصل مع مالك Livret إذا كنت تعتقد أن ذلك تم عن طريق الخطأ.',
      unverified:
        'يرجى تسجيل الدخول بعنوان بريد إلكتروني مؤكّد (عبر Google أو رابط الدخول بالبريد) حتى يمكن التحقق من صلاحيتك.',
    },
    emailLabel: 'البريد الإلكتروني المسجّل',
    copy: 'نسخ',
    copied: 'تم النسخ',
    dataNote:
      'تبقى سجلات متجرك الحالية محفوظة ولا تُحذف أبداً عند تعليق الوصول أو إلغائه.',
    externalNote:
      'التسجيل تلقائي ومجاني. سجّل الدخول عبر Google أو رابط البريد الإلكتروني المؤكّد لفتح مساحة عملك الخاصة فوراً.',
    retry: 'إعادة التحقق من الوصول',
    checking: 'جارٍ التحقق…',
    signOut: 'تسجيل الخروج',
  },
};

export const AccessGateScreen: React.FC<AccessGateScreenProps> = ({
  locale,
  email,
  status,
  checking,
  onRetry,
  onSignOut,
}) => {
  const copy = COPY[locale] ?? COPY.en;
  const [copied, setCopied] = useState(false);

  const isBlocked = status === 'suspended' || status === 'revoked';

  const handleCopy = async () => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div dir={locale === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F4F5F3] livret-ledger-grid-fade flex flex-col items-center justify-center px-5 py-10">
      <div className="relative z-10 w-full max-w-md bg-white border border-[#E1E5E0] rounded-2xl overflow-hidden shadow-[0_2px_6px_rgba(17,26,24,0.035),0_20px_44px_-18px_rgba(15,24,22,0.12)]">
        <div
          className={`h-[2px] w-full ${
            isBlocked
              ? 'bg-gradient-to-r from-[#A62626] via-[#C84B4B] to-[#A62626]/30'
              : 'bg-gradient-to-r from-[#CFA25B] via-[#B0803B] to-[#16423C]/50'
          }`}
          aria-hidden="true"
        />
        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#ECEFED]">
            <LivretLogo variant="light-bg" size="sm" />
            <span
              className={`w-9 h-9 rounded-[10px] border flex items-center justify-center shrink-0 ${
                isBlocked
                  ? 'bg-[#FDF2F2] border-[#F3C8C8] text-[#A62626]'
                  : 'bg-[#FEF7EA] border-[#E8D2AA] text-[#9A6012]'
              }`}
            >
              {isBlocked ? <ShieldAlert className="w-4.5 h-4.5" /> : <Lock className="w-4.5 h-4.5" />}
            </span>
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-medium text-[#111A18] tracking-[-0.025em]">
              {copy.titles[status]}
            </h1>
            <p className="text-sm text-[#3F4D49] leading-[1.6]">{copy.descriptions[status]}</p>
          </div>

          {email && (
            <div className="bg-[#F4F5F3] border border-[#E1E5E0] rounded-xl px-3.5 py-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#606F6A]">{copy.emailLabel}</p>
                <p dir="ltr" className="text-xs font-mono font-medium text-[#111A18] truncate mt-0.5 text-left rtl:text-right">{email}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="min-h-[38px] px-3 bg-white hover:bg-[#EAF1EF] border border-[#DCE1DC] rounded-[10px] text-xs font-medium text-[#111A18] inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#146C43]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? copy.copied : copy.copy}</span>
              </button>
            </div>
          )}

          <div className="bg-[#F4F7F6] border border-[#D4E0DC] rounded-xl px-4 py-3.5 space-y-1.5 text-xs text-[#2D4742] leading-relaxed">
            <p>{copy.externalNote}</p>
            {(status === 'suspended' || status === 'revoked') && (
              <p className="font-medium text-[#16423C]">{copy.dataNote}</p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              disabled={checking}
              onClick={onRetry}
              className="flex-1 min-h-[44px] px-4 livret-btn-primary disabled:opacity-60 text-sm font-medium rounded-[10px] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
              <span>{checking ? copy.checking : copy.retry}</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[44px] px-4 bg-white hover:bg-[#F8F9F8] border border-[#DCE1DC] text-[#111A18] text-sm font-medium rounded-[10px] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985]"
            >
              <LogOut className="w-4 h-4 rtl:rotate-180" />
              <span>{copy.signOut}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
