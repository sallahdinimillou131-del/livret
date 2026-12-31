import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { LivretLogo, LivretSymbol } from './brand/LivretLogo';
import { PrivacySummaryModal } from './PrivacySummaryModal';
import { LegalDocumentModal } from './LegalDocumentModal';
import { LEGAL_DOCUMENTS, LEGAL_DOC_KEYS, type LegalDocKey } from '../data/legalDrafts';
import { GoogleAuthProvider, signInWithPopup, signInWithRedirect } from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  CURRENCY_OPTIONS,
  LOCALE_META,
  SUPPORTED_LOCALES,
  formatMoney,
  getDictionary,
} from '../i18n/translations';
import type { CurrencyCode, Locale } from '../types/store';
import type { EnsureStoreParams } from '../services/firestoreService';

interface WelcomeScreenProps {
  initialLocale: Locale;
  initialCurrency: CurrencyCode;
  confirmEmailPending?: boolean;
  externalError?: string | null;
  onLocaleChange: (locale: Locale) => void;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onSendEmailLink: (email: string, params: EnsureStoreParams) => Promise<void>;
  onCompleteCrossDeviceEmailLink: (email: string, params: EnsureStoreParams) => Promise<void>;
  onCancelCrossDeviceEmailLink: () => void;
  onAuthReady: (params: EnsureStoreParams) => void;
}

export const GOOGLE_REDIRECT_PENDING_KEY = 'livret_google_redirect_pending';

const AUTH_ERRORS: Record<Locale, Record<string, string>> = {
  en: {
    invalidEmail: 'Please enter a valid email address.',
    notAllowed: 'Email sign-in is temporarily unavailable. Please use Continue with Google.',
    unauthorizedDomain: 'Sign-in is temporarily unavailable from this address. Please try again shortly.',
    tooManyRequests: 'Too many requests. Please wait a moment and try again.',
    expiredLink: 'This sign-in link has expired or was already used. Request a fresh link below.',
    mismatchEmail: 'That email address does not match the sign-in link. Check and try again.',
    popupClosed: 'Google sign-in was cancelled before completing.',
    popupBlocked: 'Popup was blocked by your browser. Allow popups for this site or try again.',
    generic: 'Sign-in could not be completed. Please try again.',
  },
  fr: {
    invalidEmail: 'Veuillez saisir une adresse e-mail valide.',
    notAllowed: 'La connexion par e-mail est temporairement indisponible. Utilisez Google.',
    unauthorizedDomain: 'La connexion est temporairement indisponible depuis cette adresse.',
    tooManyRequests: 'Trop de demandes. Patientez quelques instants avant de réessayer.',
    expiredLink: 'Ce lien de connexion a expiré ou a déjà été utilisé. Demandez un nouveau lien.',
    mismatchEmail: 'Cette adresse e-mail ne correspond pas au lien de connexion.',
    popupClosed: 'La connexion Google a été annulée.',
    popupBlocked: 'La fenêtre popup a été bloquée par votre navigateur. Autorisez les popups ou réessayez.',
    generic: 'Impossible de terminer la connexion. Veuillez réessayer.',
  },
  it: {
    invalidEmail: 'Inserisci un indirizzo e-mail valido.',
    notAllowed: 'L’accesso via e-mail non è al momento disponibile. Usa Continua con Google.',
    unauthorizedDomain: 'L’accesso non è al momento disponibile da questo indirizzo.',
    tooManyRequests: 'Troppe richieste. Attendi qualche istante e riprova.',
    expiredLink: 'Questo link è scaduto o è già stato usato. Richiedine uno nuovo.',
    mismatchEmail: 'Questo indirizzo e-mail non corrisponde al link di accesso.',
    popupClosed: 'L’accesso con Google è stato annullato.',
    popupBlocked: 'Il popup è stato bloccato dal browser. Consenti i popup o riprova.',
    generic: 'Accesso non riuscito. Riprova.',
  },
  ar: {
    invalidEmail: 'يرجى إدخال عنوان بريد إلكتروني صحيح.',
    notAllowed: 'الدخول عبر البريد الإلكتروني غير متاح مؤقتاً. يرجى المتابعة باستخدام Google.',
    unauthorizedDomain: 'الدخول غير متاح مؤقتاً من هذا العنوان. يرجى المحاولة بعد قليل.',
    tooManyRequests: 'عدد كبير من المحاولات. يرجى الانتظار قليلاً ثم المحاولة مجدداً.',
    expiredLink: 'انتهت صلاحية رابط الدخول هذا أو تم استخدامه مسبقاً. اطلب رابطاً جديداً أدناه.',
    mismatchEmail: 'عنوان البريد الإلكتروني هذا لا يطابق رابط الدخول. تحقّق وأعد المحاولة.',
    popupClosed: 'تم إلغاء تسجيل الدخول عبر Google قبل إكماله.',
    popupBlocked: 'تم حظر النافذة المنبثقة من طرف المتصفح. اسمح بالنوافذ المنبثقة أو أعد المحاولة.',
    generic: 'تعذّر إكمال تسجيل الدخول. يرجى المحاولة مرة أخرى.',
  },
};

export function mapFirebaseAuthError(err: unknown, locale: Locale): string {
  const code = (err as { code?: string })?.code ?? '';
  const msgs = AUTH_ERRORS[locale] ?? AUTH_ERRORS.en;
  if (code === 'auth/invalid-email') return msgs.invalidEmail;
  if (code === 'auth/operation-not-allowed') return msgs.notAllowed;
  if (code === 'auth/unauthorized-domain') return msgs.unauthorizedDomain;
  if (code === 'auth/too-many-requests') return msgs.tooManyRequests;
  if (code === 'auth/expired-action-code' || code === 'auth/invalid-action-code') return msgs.expiredLink;
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return msgs.popupClosed;
  if (code === 'auth/popup-blocked') return msgs.popupBlocked;
  return msgs.generic;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  initialLocale,
  initialCurrency,
  confirmEmailPending = false,
  externalError = null,
  onLocaleChange,
  onCurrencyChange,
  onSendEmailLink,
  onCompleteCrossDeviceEmailLink,
  onCancelCrossDeviceEmailLink,
  onAuthReady,
}) => {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const [currency, setCurrency] = useState<CurrencyCode>(initialCurrency);
  const [email, setEmail] = useState('');
  const [sentToEmail, setSentToEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocKey | null>(null);

  useEffect(() => {
    setLocale(initialLocale);
  }, [initialLocale]);

  useEffect(() => {
    setCurrency(initialCurrency);
  }, [initialCurrency]);

  const t = getDictionary(locale);
  const zeroMoney = formatMoney(0, currency, locale);
  const visibleError = error || externalError;

  const handleLocaleSelect = (next: Locale) => {
    setLocale(next);
    onLocaleChange(next);
  };

  const handleCurrencySelect = (next: CurrencyCode) => {
    setCurrency(next);
    onCurrencyChange(next);
  };

  const scrollToAuth = () => {
    const el = document.getElementById('livret-auth-card');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const input = document.getElementById('auth-email-input') as HTMLInputElement | null;
    if (input) window.setTimeout(() => input.focus(), 250);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGoogleError(null);
    const trimmed = email.trim().toLowerCase();
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    if (!isValidEmail) {
      setError((AUTH_ERRORS[locale] ?? AUTH_ERRORS.en).invalidEmail);
      return;
    }

    const params: EnsureStoreParams = { locale, currency };
    setBusy('email');
    try {
      if (confirmEmailPending) {
        await onCompleteCrossDeviceEmailLink(trimmed, params);
      } else {
        await onSendEmailLink(trimmed, params);
        setSentToEmail(trimmed);
      }
    } catch (err) {
      setError(mapFirebaseAuthError(err, locale));
    } finally {
      setBusy(null);
    }
  };

  const handleResend = async () => {
    if (!sentToEmail || busy) return;
    setError(null);
    setBusy('email');
    try {
      await onSendEmailLink(sentToEmail, { locale, currency });
    } catch (err) {
      setError(mapFirebaseAuthError(err, locale));
    } finally {
      setBusy(null);
    }
  };

  const handleGoogleSignIn = async () => {
    if (busy) return;
    setError(null);
    setGoogleError(null);
    setBusy('google');
    const params: EnsureStoreParams = { locale, currency };
    onAuthReady(params);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    let redirecting = false;
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-browser'
      ) {
        try {
          window.sessionStorage.setItem(
            GOOGLE_REDIRECT_PENDING_KEY,
            JSON.stringify({ locale, currency })
          );
        } catch {
          // Ignore storage restrictions
        }
        try {
          redirecting = true;
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectErr) {
          redirecting = false;
          try {
            window.sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
          } catch {
            // Ignore storage restrictions
          }
          setGoogleError(mapFirebaseAuthError(redirectErr, locale));
        }
      } else {
        setGoogleError(mapFirebaseAuthError(err, locale));
      }
    } finally {
      if (!redirecting) setBusy(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F3] text-[#111A18] flex flex-col">
      {/* 3-Zone Editorial Top Bar */}
      <header className="sticky top-0 z-30 bg-[#F4F5F3]/85 backdrop-blur-md border-b border-[#E1E5E0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Official Livret Lockup */}
          <a href="#top" className="inline-flex items-center shrink-0">
            <LivretLogo variant="light-bg" size="md" />
          </a>

          {/* Center: Clean navigation */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#3F4D49]">
            <a href="#benefits" className="hover:text-[#111A18] transition-colors">
              {t.welcome.navFeatures}
            </a>
            <a href="#workflow" className="hover:text-[#111A18] transition-colors">
              {t.welcome.navWorkflow}
            </a>
            <a href="#security" className="hover:text-[#111A18] transition-colors">
              {t.welcome.navSecurity}
            </a>
          </nav>

          {/* Right: Language selector + Sign in CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            <select
              value={locale}
              onChange={(e) => handleLocaleSelect(e.target.value as Locale)}
              aria-label={t.welcome.languageLabel}
              className="min-h-[40px] ps-3 text-xs font-medium bg-white border border-[#DCE1DC] rounded-[10px] text-[#111A18] livret-control cursor-pointer"
            >
              {SUPPORTED_LOCALES.map((code) => (
                <option key={code} value={code}>
                  {LOCALE_META[code].native}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={scrollToAuth}
              className="min-h-[40px] px-4 livret-btn-primary text-xs sm:text-sm font-medium rounded-[10px] whitespace-nowrap cursor-pointer"
            >
              {t.actions.signIn}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section: Editorial copy + Passwordless Email Auth + Honest Empty Workspace Preview */}
        <section className="relative overflow-x-clip livret-ledger-grid-fade">
          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-14 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Headline + Auth Card */}
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-4">
                <p className="text-[13px] font-medium text-[#855A1F]">
                  {t.welcome.kicker}
                </p>
                <h1 className="font-display text-[34px] sm:text-[44px] lg:text-[48px] font-medium leading-[1.07] tracking-[-0.03em] text-[#111A18] text-balance">
                  {t.welcome.headline}
                </h1>
                <p className="text-[15px] sm:text-base text-[#3F4D49] leading-[1.6] max-w-xl">
                  {t.welcome.subtitle}
                </p>
              </div>

              {/* Passwordless Email-Link Auth Card */}
              <div
                id="livret-auth-card"
                className="bg-white border border-[#E1E5E0] rounded-2xl p-5 sm:p-7 shadow-[0_2px_6px_rgba(17,26,24,0.035),0_20px_44px_-18px_rgba(15,24,22,0.10)] max-w-lg"
              >
                {sentToEmail && !confirmEmailPending ? (
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <span className="w-10 h-10 rounded-xl bg-[#EBF2F0] text-[#16423C] flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-display text-xl font-medium text-[#111A18]">
                          {t.welcome.linkSentTitle}
                        </h2>
                        <p className="mt-1 text-sm text-[#43514D] leading-relaxed">
                          {t.welcome.linkSentBody}{' '}
                          <span dir="ltr" className="font-semibold text-[#111A18] break-all bidi-isolate">{sentToEmail}</span>.
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-[#667570] leading-relaxed bg-[#F6F7F6] border border-[#DFE3DF] rounded-xl px-3.5 py-3">
                      {t.welcome.linkSentHint}
                    </p>

                    {visibleError && (
                      <p role="alert" className="text-xs font-medium text-[#A62626] bg-[#FEF2F2] border border-[#F5C6C6] px-3 py-2.5 rounded-lg">
                        {visibleError}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={handleResend}
                        className="min-h-[42px] px-4 bg-[#16423C] hover:bg-[#0E2F2B] disabled:opacity-60 text-white text-xs font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer"
                      >
                        {busy === 'email' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {t.welcome.resendBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSentToEmail(null);
                          setError(null);
                        }}
                        className="min-h-[42px] px-3 text-xs font-medium text-[#43514D] hover:text-[#111A18] underline cursor-pointer"
                      >
                        {t.welcome.useDifferentEmail}
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleEmailSubmit} className="space-y-4" noValidate>
                    {confirmEmailPending && (
                      <div className="bg-[#FDF8EE] border border-[#EAD5AE] rounded-xl p-3.5 space-y-1">
                        <p className="text-sm font-semibold text-[#111A18]">
                          {t.welcome.confirmEmailTitle}
                        </p>
                        <p className="text-xs text-[#43514D] leading-relaxed">
                          {t.welcome.confirmEmailBody}
                        </p>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="auth-email-input"
                        className="block text-xs font-semibold text-[#111A18] mb-1.5"
                      >
                        {t.welcome.emailLabel}
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#667570] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-email-input"
                          type="email"
                          autoComplete="email"
                          inputMode="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={t.welcome.emailPlaceholder}
                          className="w-full min-h-[48px] ps-10 pe-3.5 rtl:pl-3.5 rtl:pr-10 text-sm bg-white border border-[#D4DAD4] rounded-[10px] text-[#111A18] placeholder:text-[#606F6A]/70 livret-control"
                          required
                        />
                      </div>
                    </div>

                    {!confirmEmailPending && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="welcome-currency"
                            className="block text-[11px] font-medium text-[#606F6A] mb-1.5"
                          >
                            {t.welcome.currencyLabel}
                          </label>
                          <select
                            id="welcome-currency"
                            value={currency}
                            onChange={(e) => handleCurrencySelect(e.target.value as CurrencyCode)}
                            className="w-full min-h-[42px] ps-3 text-xs font-medium bg-[#F4F5F3] border border-[#E1E5E0] rounded-[10px] text-[#111A18] livret-control cursor-pointer"
                          >
                            {CURRENCY_OPTIONS.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.code} ({c.symbol})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor="welcome-lang"
                            className="block text-[11px] font-medium text-[#606F6A] mb-1.5"
                          >
                            {t.welcome.languageLabel}
                          </label>
                          <select
                            id="welcome-lang"
                            value={locale}
                            onChange={(e) => handleLocaleSelect(e.target.value as Locale)}
                            className="w-full min-h-[42px] ps-3 text-xs font-medium bg-[#F4F5F3] border border-[#E1E5E0] rounded-[10px] text-[#111A18] livret-control cursor-pointer"
                          >
                            {SUPPORTED_LOCALES.map((code) => (
                              <option key={code} value={code}>
                                {LOCALE_META[code].native}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    {visibleError && (
                      <p className="text-xs font-medium text-[#A62626] bg-[#FDF2F2] border border-[#F3C8C8] px-3 py-2.5 rounded-[10px] leading-relaxed">
                        {visibleError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={busy !== null}
                      className="w-full min-h-[48px] px-5 livret-btn-primary disabled:opacity-60 text-sm font-medium rounded-[10px] inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {busy === 'email' ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{t.welcome.sendingBtn}</span>
                        </>
                      ) : (
                        <>
                          <span>
                            {confirmEmailPending ? t.welcome.confirmEmailBtn : t.welcome.sendLinkBtn}
                          </span>
                          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                        </>
                      )}
                    </button>

                    {confirmEmailPending ? (
                      <button
                        type="button"
                        onClick={onCancelCrossDeviceEmailLink}
                        className="w-full text-center text-xs font-medium text-[#606F6A] hover:text-[#111A18] underline py-1 cursor-pointer"
                      >
                        {t.actions.cancel}
                      </button>
                    ) : (
                      <>
                        <div className="flex items-center gap-3 text-xs text-[#606F6A]">
                          <div className="h-px flex-1 bg-[#E1E5E0]" />
                          <span>{t.welcome.orDivider}</span>
                          <div className="h-px flex-1 bg-[#E1E5E0]" />
                        </div>

                        <button
                          type="button"
                          disabled={busy !== null}
                          onClick={handleGoogleSignIn}
                          className="w-full min-h-[46px] px-4 bg-white hover:bg-[#F8F9F8] border border-[#D4DAD4] text-[#111A18] text-sm font-medium rounded-[10px] shadow-[0_1px_2px_rgba(17,26,24,0.03)] transition-[background-color,border-color,transform] duration-150 active:scale-[0.985] inline-flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
                        >
                          {busy === 'google' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                              <path
                                fill="#4285F4"
                                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                              />
                              <path
                                fill="#34A853"
                                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                              />
                              <path
                                fill="#FBBC05"
                                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                              />
                              <path
                                fill="#EA4335"
                                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                              />
                            </svg>
                          )}
                          <span>{t.welcome.googleBtn}</span>
                        </button>

                        {googleError && (
                          <p
                            role="alert"
                            className="text-xs font-medium text-[#A62626] bg-[#FDF2F2] border border-[#F3C8C8] px-3 py-2.5 rounded-[10px] leading-relaxed"
                          >
                            {googleError}
                          </p>
                        )}
                      </>
                    )}

                    <p className="flex items-start gap-2 text-[11.5px] text-[#606F6A] leading-relaxed pt-1">
                      <Lock className="w-3.5 h-3.5 text-[#16423C] shrink-0 mt-0.5" />
                      <span>{t.welcome.authNote}</span>
                    </p>
                  </form>
                )}
              </div>
            </div>

            {/* Right Column: Honest Structural Empty Workspace Preview (ZERO fake numbers or names) */}
            <div className="lg:col-span-6">
              <div className="bg-[#0F1816] livret-ledger-grid-dark rounded-2xl border border-[#21302C] p-5 sm:p-7 text-white shadow-[0_28px_64px_-18px_rgba(15,24,22,0.28),0_8px_20px_-10px_rgba(15,24,22,0.14)] relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#CFA25B] via-[#B0803B] to-[#CFA25B]/30" aria-hidden="true" />

                <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.09]">
                  <div>
                    <p className="text-xs font-medium text-[#CFA25B]">
                      {t.welcome.previewLabel}
                    </p>
                    <p className="font-display text-lg font-medium text-white mt-0.5 tracking-[-0.015em]">
                      {t.welcome.previewSub}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-white/60 tabular-nums">{currency}</span>
                </div>

                {/* Structural empty metric grid */}
                <div className="grid grid-cols-2 gap-3 mt-5">
                  <div className="bg-white/[0.04] border border-white/10 rounded-xl p-3.5 sm:p-4">
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-2 text-[11px] text-white/60">
                      <span>{t.home.netSalesToday}</span>
                      <span className="text-[#9AC2B8]">{t.provenance.calculated}</span>
                    </div>
                    <p dir="ltr" className="font-display text-2xl font-medium tabular-nums text-white mt-2 text-left rtl:text-right">
                      {zeroMoney}
                    </p>
                    <p className="text-[11px] text-white/65 mt-1.5 font-mono tabular-nums">
                      {t.home.gross}{' '}
                      <span dir="ltr" className="bidi-isolate whitespace-nowrap">{zeroMoney}</span>
                      {' · '}
                      {t.home.returns}{' '}
                      <span dir="ltr" className="bidi-isolate whitespace-nowrap">{zeroMoney}</span>
                    </p>
                  </div>

                  <div className="bg-white/[0.04] border border-white/10 rounded-xl p-3.5 sm:p-4">
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-2 text-[11px] text-white/60">
                      <span>{t.home.expectedCash}</span>
                      <span className="text-[#9AC2B8]">{t.provenance.calculated}</span>
                    </div>
                    <p dir="ltr" className="font-display text-2xl font-medium tabular-nums text-white mt-2 text-left rtl:text-right">
                      {zeroMoney}
                    </p>
                    <p className="text-[11px] text-white/65 mt-1.5">
                      {t.cash.noCountYet}
                    </p>
                  </div>
                </div>

                {/* Structural ledger list rows (explicitly empty slots) */}
                <div className="mt-4 bg-white/[0.03] border border-white/10 rounded-xl divide-y divide-white/[0.07]">
                  {[
                    { idx: '01', label: t.ledger.filters.sale, prov: t.provenance.recorded },
                    { idx: '02', label: t.ledger.filters.return, prov: t.provenance.recorded },
                    { idx: '03', label: t.ledger.filters.purchase, prov: t.provenance.recorded },
                    { idx: '04', label: t.ledger.filters.expense, prov: t.provenance.recorded },
                    { idx: '05', label: t.nav.stock, prov: t.provenance.unavailable },
                  ].map((row) => (
                    <div key={row.idx} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-[11px] text-[#B0803B] tabular-nums">
                          {row.idx}
                        </span>
                        <span className="text-sm text-white/90 truncate">{row.label}</span>
                      </div>
                      <span className="font-mono text-xs text-white/65 whitespace-nowrap">
                        {row.prov}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-xs text-white/60 leading-relaxed">
                  {t.welcome.previewEmptyNote}
                </p>
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* Benefits Section (01–03 architectural numbered layout) */}
        <section id="benefits" className="border-t border-[#E1E5E0] bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22">
            <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[#111A18] max-w-xl text-balance">
              {t.welcome.benefitsHeading}
            </h2>

            <div className="mt-11 grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
              {t.welcome.benefits.map((item) => (
                <article key={item.index} className="border-t border-[#E1E5E0] pt-5">
                  <span className="font-mono text-xs font-medium text-[#855A1F] tabular-nums">
                    {item.index}
                  </span>
                  <h3 className="font-display text-xl font-medium text-[#111A18] mt-2 leading-snug tracking-[-0.015em]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#3F4D49] leading-[1.6]">{item.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Workflow Section */}
        <section id="workflow" className="border-t border-[#E1E5E0] bg-[#F4F5F3]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22">
            <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[#111A18] max-w-xl text-balance">
              {t.welcome.workflowHeading}
            </h2>

            <div className="mt-11 grid grid-cols-1 md:grid-cols-3 gap-6">
              {t.welcome.workflowSteps.map((ws) => (
                <div
                  key={ws.step}
                  className="bg-white border border-[#E1E5E0] rounded-2xl p-6 flex flex-col shadow-[0_1px_2px_rgba(17,26,24,0.03),0_8px_24px_-12px_rgba(17,26,24,0.06)]"
                >
                  <span className="text-xs font-semibold text-[#16423C]">
                    {ws.step}
                  </span>
                  <h3 className="font-display text-lg font-medium text-[#111A18] mt-2.5 tracking-[-0.015em]">
                    {ws.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#3F4D49] leading-[1.6]">{ws.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security & Data Isolation Band */}
        <section id="security" className="bg-[#0F1816] livret-ledger-grid-dark text-white border-t border-[#21302C]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center gap-4">
                  <LivretLogo variant="dark-bg" size="sm" framedSymbol={false} />
                  <span className="h-4 w-px bg-white/15" aria-hidden="true" />
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CFA25B]">
                    <ShieldCheck className="w-4 h-4" />
                    {t.welcome.navSecurity}
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-white text-balance">
                  {t.welcome.securityHeading}
                </h2>
                <p className="text-sm sm:text-[15px] text-white/75 leading-[1.6] max-w-xl">
                  {t.welcome.securityBody}
                </p>
              </div>

              <div className="lg:col-span-6">
                <ul className="divide-y divide-white/[0.09] border-y border-white/[0.09]">
                  {t.welcome.securityPoints.map((pt) => (
                    <li key={pt} className="py-4 flex items-center gap-3 text-sm text-white/90">
                      <Check className="w-4 h-4 text-[#CFA25B] shrink-0" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E1E5E0] bg-[#F4F5F3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#606F6A]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="inline-flex items-center gap-2.5">
              <LivretSymbol size={20} variant="light" />
              <span>{t.welcome.footerNote}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>© {new Date().getFullYear()} Livret</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="min-h-[44px] inline-flex items-center text-[#3F4D49] hover:text-[#111A18] underline underline-offset-4 decoration-[#C6CEC7] hover:decoration-[#16423C] transition-colors cursor-pointer"
            >
              {locale === 'fr'
                ? 'Confidentialité et données'
                : locale === 'it'
                  ? 'Privacy e dati'
                  : locale === 'ar'
                    ? 'ملخص الخصوصية والبيانات'
                    : 'Privacy & data summary'}
            </button>
            {LEGAL_DOC_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveLegalDoc(key)}
                className="min-h-[44px] inline-flex items-center text-[#606F6A] hover:text-[#111A18] underline underline-offset-4 decoration-[#DCE1DC] hover:decoration-[#3F4D49] transition-colors cursor-pointer"
              >
                {(LEGAL_DOCUMENTS[key][locale] ?? LEGAL_DOCUMENTS[key].en).shortLabel}
              </button>
            ))}
            <span className="whitespace-nowrap">
              {SUPPORTED_LOCALES.map((code) => LOCALE_META[code].native).join(' · ')}
            </span>
          </div>
        </div>
      </footer>

      <PrivacySummaryModal
        open={privacyOpen}
        locale={locale}
        onClose={() => setPrivacyOpen(false)}
      />

      <LegalDocumentModal
        docKey={activeLegalDoc}
        locale={locale}
        onClose={() => setActiveLegalDoc(null)}
      />
    </div>
  );
};
