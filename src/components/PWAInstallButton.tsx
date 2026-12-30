import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Locale } from '../types/store';

const PWA_COPY: Record<
  Locale,
  { install: string; addHome: string; iosTitle: string; step1: string; step2: string; step3: string; close: string }
> = {
  en: {
    install: 'Install app',
    addHome: 'Add to home screen',
    iosTitle: 'Install Livret on iPhone / iPad',
    step1: 'Tap the Share button in Safari.',
    step2: 'Select Add to Home Screen.',
    step3: 'Confirm by tapping Add.',
    close: 'Close',
  },
  fr: {
    install: 'Installer l’application',
    addHome: 'Ajouter à l’écran',
    iosTitle: 'Installer Livret sur iPhone / iPad',
    step1: 'Appuyez sur Partager dans la barre Safari.',
    step2: 'Sélectionnez Sur l’écran d’accueil.',
    step3: 'Validez en appuyant sur Ajouter.',
    close: 'Fermer',
  },
  it: {
    install: 'Installa app',
    addHome: 'Aggiungi alla schermata',
    iosTitle: 'Installa Livret su iPhone / iPad',
    step1: 'Tocca Condividi nella barra di Safari.',
    step2: 'Seleziona Aggiungi alla schermata Home.',
    step3: 'Conferma toccando Aggiungi.',
    close: 'Chiudi',
  },
  ar: {
    install: 'تثبيت التطبيق',
    addHome: 'إضافة إلى الشاشة الرئيسية',
    iosTitle: 'تثبيت Livret على iPhone / iPad',
    step1: 'اضغط على زر المشاركة في متصفح Safari.',
    step2: 'اختر «إضافة إلى الشاشة الرئيسية».',
    step3: 'أكّد بالضغط على «إضافة».',
    close: 'إغلاق',
  },
};

export const PWAInstallButton: React.FC<{ compact?: boolean; locale?: Locale }> = ({
  compact = false,
  locale = 'en',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const copy = PWA_COPY[locale] ?? PWA_COPY.en;

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-1.5 font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact
            ? 'min-h-[38px] px-3 text-xs bg-[#EBF2F0] text-[#16423C] hover:bg-[#DCE8E4]'
            : 'min-h-[42px] px-4 text-xs bg-white hover:bg-[#F6F7F6] border border-[#DFE3DF] text-[#111A18]'
        }`}
      >
        <Download className="w-3.5 h-3.5" />
        <span>{copy.install}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            compact
              ? 'min-h-[38px] px-3 text-xs bg-[#EBF2F0] text-[#16423C]'
              : 'min-h-[42px] px-4 text-xs bg-white hover:bg-[#F6F7F6] border border-[#DFE3DF] text-[#111A18]'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span>{copy.addHome}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#111A18]/50 p-4 animate-fade-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-ios-guide-title"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm bg-white border border-[#DFE3DF] rounded-2xl p-6 shadow-xl space-y-4 animate-sheet-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 id="pwa-ios-guide-title" className="font-display text-lg font-medium text-[#111A18]">{copy.iosTitle}</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[44px] min-w-[44px] -mt-1.5 -me-1.5 flex items-center justify-center rounded-lg text-[#667570] hover:bg-[#F0F2F0] cursor-pointer"
                  aria-label={copy.close}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-[#43514D] space-y-2 leading-relaxed list-decimal list-inside">
                <li>{copy.step1}</li>
                <li>{copy.step2}</li>
                <li>{copy.step3}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] bg-[#16423C] text-white text-sm font-medium rounded-lg cursor-pointer"
              >
                {copy.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
