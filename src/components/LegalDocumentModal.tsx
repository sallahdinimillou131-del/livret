import React, { useEffect } from 'react';
import { FileText, X } from 'lucide-react';
import type { Locale } from '../types/store';
import { LEGAL_DOCUMENTS, type LegalDocKey } from '../data/legalDrafts';

interface LegalDocumentModalProps {
  docKey: LegalDocKey | null;
  locale: Locale;
  onClose: () => void;
}

export const LegalDocumentModal: React.FC<LegalDocumentModalProps> = ({
  docKey,
  locale,
  onClose,
}) => {
  useEffect(() => {
    if (!docKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [docKey, onClose]);

  if (!docKey) return null;

  const content = LEGAL_DOCUMENTS[docKey][locale] ?? LEGAL_DOCUMENTS[docKey].en;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F1816]/55 backdrop-blur-[3px] sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-doc-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88vh] flex flex-col overflow-hidden bg-white border border-[#E1E5E0] rounded-t-3xl sm:rounded-2xl shadow-[0_24px_60px_-16px_rgba(15,24,22,0.28)] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 bg-white/95 backdrop-blur-sm border-b border-[#ECEFED] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-[10px] bg-[#F9F3E8] border border-[#E8D2AA] text-[#855A1F] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="legal-doc-modal-title"
                className="font-display text-xl font-medium text-[#111A18] tracking-[-0.02em]"
              >
                {content.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mt-1.5 -me-2 flex items-center justify-center rounded-[10px] text-[#606F6A] hover:bg-[#ECEFED] hover:text-[#111A18] transition-colors shrink-0 cursor-pointer"
            aria-label={content.closeLabel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          <div className="bg-[#F9F3E8] border border-[#E8D2AA] rounded-xl px-4 py-3 text-xs text-[#6B4A1B] leading-[1.6]">
            {content.draftNotice}
          </div>

          <div className="divide-y divide-[#ECEFED]">
            {content.sections.map((section, idx) => (
              <section key={section.heading} className={idx === 0 ? 'pb-4' : 'py-4 last:pb-0'}>
                <h3 className="text-sm font-semibold text-[#111A18]">{section.heading}</h3>
                <p className="text-[13px] text-[#3F4D49] mt-1.5 leading-[1.6]">{section.body}</p>
              </section>
            ))}
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 bg-[#F8F9F8] border-t border-[#ECEFED] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 livret-btn-primary text-sm font-medium rounded-[10px] cursor-pointer"
          >
            {content.closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
