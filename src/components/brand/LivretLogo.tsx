import React from 'react';
import { LIVRET_COLORS } from '../../styles/brandTokens';

export type LivretSymbolVariant = 'primary' | 'dark-tile' | 'light' | 'dark' | 'mono';

interface LivretSymbolProps {
  /** Rendered width and height in pixels. Minimum recommended size is 16px. */
  size?: number;
  /**
   * - `primary`: Forest Pine tile with crisp white L, sage top rule, lifted brass middle rule
   * - `dark-tile`: Obsidian-Pine tile for high-contrast app icons & dark lockup emphasis
   * - `light`: Unframed standalone symbol tuned for light surfaces (#F6F7F6 / #FFFFFF)
   * - `dark`: Unframed standalone symbol tuned for dark surfaces (#111A18 / #16423C)
   * - `mono`: Single-color vector mark inheriting `currentColor` for print/watermarks
   */
  variant?: LivretSymbolVariant;
  className?: string;
  title?: string;
}

/**
 * The Indexed Folio — Original geometric brand symbol for Livret.
 * Constructed on a 40x40 Swiss grid: a sharp architectural `L` spine & baseline
 * paired with two stepped horizontal ledger bars (active brass summary rule + entry rule).
 */
export const LivretSymbol: React.FC<LivretSymbolProps> = ({
  size = 32,
  variant = 'primary',
  className = '',
  title,
}) => {
  const isFramed = variant === 'primary' || variant === 'dark-tile';
  const tileFill = variant === 'dark-tile' ? LIVRET_COLORS.secondary : LIVRET_COLORS.primary;
  const tileStroke = variant === 'dark-tile' ? '#2A3A35' : 'none';

  const stemColor =
    variant === 'light'
      ? LIVRET_COLORS.secondary
      : variant === 'mono'
      ? 'currentColor'
      : '#FFFFFF';

  const topRuleColor =
    variant === 'light'
      ? LIVRET_COLORS.primary
      : variant === 'mono'
      ? 'currentColor'
      : '#85ADA3';

  const midRuleColor =
    variant === 'light'
      ? LIVRET_COLORS.accent
      : variant === 'mono'
      ? 'currentColor'
      : LIVRET_COLORS.accentLight;

  const topOpacity = variant === 'mono' ? 0.45 : 1;
  const midOpacity = variant === 'mono' ? 0.72 : 1;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {isFramed && (
        <rect
          x="0.5"
          y="0.5"
          width="39"
          height="39"
          rx="8.5"
          fill={tileFill}
          stroke={tileStroke === 'none' ? undefined : tileStroke}
          strokeWidth={tileStroke === 'none' ? 0 : 1}
        />
      )}
      {/* Unified architectural L-bracket (stem + base) */}
      <path
        d="M10.7 9H13.3C13.9627 9 14.5 9.53726 14.5 10.2V26H29.3C29.9627 26 30.5 26.5373 30.5 27.2V29.8C30.5 30.4627 29.9627 31 29.3 31H10.7C10.0373 31 9.5 30.4627 9.5 29.8V10.2C9.5 9.53726 10.0373 9 10.7 9Z"
        fill={stemColor}
      />
      {/* Upper ordered ledger entry rule */}
      <rect
        x="17.5"
        y="9"
        width="8.5"
        height="4.4"
        rx="1.1"
        fill={topRuleColor}
        fillOpacity={topOpacity}
      />
      {/* Highlighted burnished brass summary rule */}
      <rect
        x="17.5"
        y="17.5"
        width="13"
        height="4.4"
        rx="1.1"
        fill={midRuleColor}
        fillOpacity={midOpacity}
      />
    </svg>
  );
};

interface LivretLogoProps {
  /** Surface context: `light-bg` renders dark wordmark; `dark-bg` renders white wordmark. */
  variant?: 'light-bg' | 'dark-bg';
  size?: 'sm' | 'md' | 'lg';
  framedSymbol?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { symbol: 28, text: 'text-[16px]', gap: 'gap-2' },
  md: { symbol: 32, text: 'text-[18px]', gap: 'gap-2.5' },
  lg: { symbol: 40, text: 'text-[22px]', gap: 'gap-3' },
} as const;

/**
 * Primary Livret Brand Lockup combining The Indexed Folio symbol with the
 * tracked uppercase LIVRET wordmark set in Fraunces.
 */
export const LivretLogo: React.FC<LivretLogoProps> = ({
  variant = 'light-bg',
  size = 'md',
  framedSymbol = true,
  className = '',
}) => {
  const cfg = SIZE_MAP[size];
  const symbolVariant: LivretSymbolVariant = framedSymbol
    ? 'primary'
    : variant === 'dark-bg'
    ? 'dark'
    : 'light';

  const wordmarkColor = variant === 'dark-bg' ? 'text-white' : 'text-[#111A18]';

  return (
    <span className={`inline-flex items-center ${cfg.gap} select-none ${className}`}>
      <LivretSymbol size={cfg.symbol} variant={symbolVariant} />
      <span
        className={`font-display font-semibold uppercase tracking-[0.09em] leading-none whitespace-nowrap ${cfg.text} ${wordmarkColor}`}
      >
        LIVRET
      </span>
    </span>
  );
};
