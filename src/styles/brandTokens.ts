/**
 * Livret Brand Design Tokens — Single source of truth for JS/TS components & charts.
 * Mirrors the CSS custom properties defined in /src/index.css.
 */

export const LIVRET_COLORS = {
  // Brand & Core Surfaces
  primary: '#16423C', // Forest Pine — primary brand & high-intent actions
  primaryHover: '#0E2F2B',
  primarySoft: '#EBF2F0',
  primaryBorder: '#C4D6D1',

  secondary: '#111A18', // Obsidian-Pine — structural dark chrome & primary ink
  secondarySoft: '#1B2825',
  secondaryBorder: '#22302C',

  accent: '#B0803B', // Burnished Brass — measured emphasis & active rule marker
  accentInk: '#8A5F24', // Darkened Brass for WCAG AA (>= 4.5:1) small text on light surfaces
  accentLight: '#C89B54', // Brass lifted for WCAG contrast on dark surfaces
  accentSoft: '#F9F3E8',
  accentBorder: '#EAD5AE',

  // Neutrals (60-30-10 tinted mineral neutral scale, <5% saturation)
  canvas: '#F6F7F6',
  surface: '#FFFFFF',
  surfaceTint: '#F0F2F0',
  subtle: '#EAECE9',
  border: '#DFE3DF',
  borderStrong: '#C9D0C9',

  ink: '#111A18',
  inkSecondary: '#43514D',
  inkMuted: '#667570',

  // Semantic State Colors (never rely on color alone — always pair with label or icon)
  positive: '#146C43',
  positiveSoft: '#ECFDF3',
  warning: '#9A6012',
  warningSoft: '#FEF8EC',
  negative: '#A62626',
  negativeSoft: '#FDF2F2',
  info: '#1E4E6E',
  infoSoft: '#EDF4F8',
  infoBorder: '#C6DCEB',
} as const;

export const LIVRET_CHART_SERIES = {
  cash: LIVRET_COLORS.primary, // #16423C
  card: '#3E7369',
  transfer: '#7EA59B',
  credit: LIVRET_COLORS.accent, // #B0803B
  unallocated: '#CFD6D1',
  salesBar: LIVRET_COLORS.primary,
  expenseBar: LIVRET_COLORS.accent,
} as const;

export const LIVRET_TYPOGRAPHY = {
  display: '"Fraunces", Georgia, serif',
  sans: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
  mono: '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace',
} as const;

export const LIVRET_BRAND_META = {
  name: 'Livret',
  wordmark: 'LIVRET',
  concept: 'The Indexed Folio',
  tagline: 'Daily ledger for independent shops',
  markMinPx: 16,
  lockupMinWidthPx: 96,
} as const;
