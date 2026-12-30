import React, { useEffect } from 'react';
import { X, Delete } from 'lucide-react';
import type { Provenance } from '../../types/store';
import { LivretSymbol } from '../brand/LivretLogo';

export const ProvenanceText: React.FC<{
  type: Provenance;
  label: string;
  inverted?: boolean;
  className?: string;
}> = ({ type, label, inverted = false, className = '' }) => {
  const colorClass = inverted
    ? type === 'estimated'
      ? 'text-[#E3BD7C]'
      : type === 'calculated'
      ? 'text-[#B5CFC8]'
      : 'text-[#9FB0AB]'
    : type === 'recorded'
    ? 'text-[#4F5E59]'
    : type === 'calculated'
    ? 'text-[#16423C]'
    : type === 'estimated'
    ? 'text-[#9A6012]'
    : 'text-[#606F6A]';

  return (
    <span className={`text-[11px] font-medium tracking-[0.01em] whitespace-nowrap shrink-0 ${colorClass} ${className}`}>
      {label}
    </span>
  );
};

export const MetricBlock: React.FC<{
  label: string;
  value: string;
  provenance?: { type: Provenance; text: string };
  subline?: React.ReactNode;
  valueTone?: 'default' | 'positive' | 'warning' | 'negative' | 'muted';
  onClick?: () => void;
  emphasized?: boolean;
  variant?: 'default' | 'obsidian' | 'pine-tint';
}> = ({
  label,
  value,
  provenance,
  subline,
  valueTone = 'default',
  onClick,
  emphasized = false,
  variant = 'default',
}) => {
  const isObsidian = variant === 'obsidian';
  const isPineTint = variant === 'pine-tint';

  const toneClass = isObsidian
    ? valueTone === 'positive'
      ? 'text-[#8CE0B2]'
      : valueTone === 'warning'
      ? 'text-[#E8C07C]'
      : valueTone === 'negative'
      ? 'text-[#F6A5A5]'
      : valueTone === 'muted'
      ? 'text-[#9FB0AB]'
      : 'text-white'
    : valueTone === 'positive'
    ? 'text-[#146C43]'
    : valueTone === 'warning'
    ? 'text-[#9A6012]'
    : valueTone === 'negative'
    ? 'text-[#A62626]'
    : valueTone === 'muted'
    ? 'text-[#606F6A]'
    : 'text-[#111A18]';

  const surfaceClass = isObsidian
    ? 'bg-[#0F1816] border border-[#21302C] shadow-[0_14px_32px_-16px_rgba(15,24,22,0.45)]'
    : isPineTint
    ? 'bg-[#F8FAF9] border border-[#C2D5CF] shadow-[0_1px_2px_rgba(17,26,24,0.03),0_8px_22px_-14px_rgba(22,66,60,0.14)]'
    : 'bg-white border border-[#E1E5E0] shadow-[0_1px_2px_rgba(17,26,24,0.03),0_6px_20px_-10px_rgba(17,26,24,0.06)]';

  const hoverClass = onClick
    ? isObsidian
      ? 'hover:bg-[#14201D] hover:border-[#2C403A] cursor-pointer active:scale-[0.99]'
      : isPineTint
      ? 'hover:border-[#16423C]/50 hover:bg-[#F1F6F4] cursor-pointer active:scale-[0.99]'
      : 'hover:border-[#16423C]/35 hover:bg-[#FCFCFB] cursor-pointer active:scale-[0.99]'
    : '';

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-start rounded-2xl p-4 sm:p-5 transition-[background-color,border-color,transform,box-shadow] duration-150 ${surfaceClass} ${hoverClass} ${
        emphasized && !isObsidian && !isPineTint ? 'border-[#C2D5CF]' : ''
      }`}
    >
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <span
          className={`text-[12.5px] font-medium truncate ${
            isObsidian ? 'text-[#C8D4D0]' : isPineTint ? 'text-[#16423C]' : 'text-[#3F4D49]'
          }`}
        >
          {label}
        </span>
        {provenance && (
          <ProvenanceText
            type={provenance.type}
            label={provenance.text}
            inverted={isObsidian}
          />
        )}
      </div>
      <div
        dir="ltr"
        className={`font-display tabular-nums tracking-[-0.03em] leading-none text-left rtl:text-right bidi-isolate ${
          emphasized || isObsidian
            ? 'text-[27px] sm:text-[31px] font-semibold'
            : 'text-[23px] sm:text-[26px] font-semibold'
        } ${toneClass}`}
      >
        {value}
      </div>
      {subline && (
        <div
          className={`mt-3 text-xs leading-snug ${
            isObsidian ? 'text-[#9AB0AA]' : 'text-[#606F6A]'
          }`}
        >
          {subline}
        </div>
      )}
    </Wrapper>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1816]/55 backdrop-blur-[3px] p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md bg-white border border-[#E1E5E0] rounded-2xl p-6 shadow-[0_24px_60px_-16px_rgba(15,24,22,0.28)] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h3 id="confirm-dialog-title" className="font-display text-xl font-medium text-[#111A18] leading-snug tracking-[-0.015em]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] min-w-[44px] -mt-2 -me-2 flex items-center justify-center rounded-[10px] text-[#606F6A] hover:bg-[#ECEFED] hover:text-[#111A18] transition-colors cursor-pointer"
            aria-label={cancelLabel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-2.5 text-sm text-[#3F4D49] leading-relaxed">{description}</p>
        <div className="mt-6 pt-4 border-t border-[#ECEFED] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 text-sm font-medium text-[#111A18] bg-white border border-[#DCE1DC] rounded-[10px] hover:bg-[#F4F5F3] transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.985]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] px-4 py-2 text-sm font-medium text-white rounded-[10px] transition-[background-color,transform,box-shadow] whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.985] ${
              destructive
                ? 'bg-[#A62626] hover:bg-[#891E1E] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                : 'livret-btn-primary'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="bg-white border border-dashed border-[#C6CEC7] rounded-2xl px-6 py-11 text-center shadow-[0_1px_2px_rgba(17,26,24,0.02)]">
    <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#F4F5F3] border border-[#E1E5E0] mb-3.5 text-[#8A9994]">
      <LivretSymbol size={22} variant="mono" />
    </div>
    <h3 className="font-display text-lg font-medium text-[#111A18] tracking-[-0.015em]">{title}</h3>
    <p className="mt-1.5 text-sm text-[#606F6A] max-w-md mx-auto leading-relaxed">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 min-h-[44px] px-4.5 py-2 text-sm font-medium livret-btn-primary rounded-[10px] whitespace-nowrap cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const ToastNotification: React.FC<{
  message: string | null;
  tone?: 'neutral' | 'success' | 'error';
  closeLabel?: string;
  onDismiss: () => void;
}> = ({ message, tone = 'neutral', closeLabel = 'Close', onDismiss }) => {
  if (!message) return null;

  const style =
    tone === 'error'
      ? 'bg-[#A62626] text-white border border-[#8E2020]'
      : tone === 'success'
      ? 'bg-[#16423C] text-white border border-[#245952]'
      : 'bg-[#0F1816] text-white border border-[#21302C]';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 animate-sheet-up pointer-events-auto max-w-[92vw]"
    >
      <div className={`flex items-center gap-3 px-4 py-2.5 rounded-xl shadow-[0_14px_34px_-12px_rgba(15,24,22,0.45)] text-sm font-medium ${style}`}>
        <span className="truncate">{message}</span>
        <button
          type="button"
          onClick={onDismiss}
          className="text-white/80 hover:text-white transition-colors min-h-[40px] min-w-[40px] -my-1.5 -me-2 flex items-center justify-center shrink-0 rounded-lg cursor-pointer"
          aria-label={closeLabel}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const NumericKeypad: React.FC<{
  value: string;
  onChange: (next: string) => void;
  backspaceLabel?: string;
  decimals?: number;
}> = ({ value, onChange, backspaceLabel = 'Delete digit', decimals = 2 }) => {
  const press = (key: string) => {
    if (key === 'back') {
      onChange(value.slice(0, -1));
      return;
    }
    if (key === 'clear') {
      onChange('');
      return;
    }
    if (key === '.') {
      if (decimals <= 0 || value.includes('.')) return;
      onChange(value ? `${value}.` : '0.');
      return;
    }
    if (value.includes('.') && value.split('.')[1]?.length >= decimals) return;
    if (value === '0') {
      onChange(key);
      return;
    }
    if (value.length >= 10) return;
    onChange(`${value}${key}`);
  };

  const keys =
    decimals > 0
      ? ['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', 'back']
      : ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'clear', '0', 'back'];

  return (
    <div dir="ltr" className="bg-[#ECEFED]/70 border border-[#E1E5E0] rounded-2xl p-2 select-none">
      <div className="grid grid-cols-3 gap-1.5">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => press(k)}
            className="min-h-[46px] rounded-[10px] bg-white border border-[#E1E5E0] shadow-[0_1px_1px_rgba(17,26,24,0.03)] text-base font-mono font-medium text-[#111A18] hover:bg-[#F8F9F8] hover:border-[#C6CEC7] active:scale-[0.975] transition-[background-color,border-color,transform] duration-120 flex items-center justify-center cursor-pointer"
            aria-label={k === 'back' ? backspaceLabel : k === 'clear' ? 'Clear' : k}
          >
            {k === 'back' ? <Delete className="w-4 h-4 text-[#3F4D49]" /> : k === 'clear' ? 'C' : k}
          </button>
        ))}
      </div>
    </div>
  );
};
