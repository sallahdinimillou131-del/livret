# Livret Brand Guidelines

**Version:** 1.0 · **Visual System:** The Architectural Ledger · **Symbol:** The Indexed Folio

---

## 1. Brand Strategy & Personality

### Positioning
**Livret** is a calm, mobile-first daily management ledger for independent single-shop retail owners. It replaces scattered paper notebooks and overcomplicated accounting tools without forcing shop owners to change how they sell or adopt a full POS/cash register.

### Personality
- **Trustworthy** — Speaks with financial honesty; labels every number as *Recorded*, *Calculated*, *Estimated*, or *Unavailable*.
- **Calm & Organized** — Structured, quiet, and deliberate. Never noisy, cluttered, or alarmist.
- **Direct & Practical** — Plain everyday business language designed for busy shop owners on a phone.
- **International & Modern** — Culturally neutral, multi-currency, multi-locale (`en` / `fr` / `it`), free of regional clichés.

### Core Values
1. **Clarity over complexity** — Summaries instead of endless individual transactions.
2. **Honesty over fake precision** — Purchases are never conflated with operating expenses; gross profit is never fabricated without opening and closing stock values.
3. **Control & privacy** — Each shop's ledger belongs strictly to its authenticated owner.
4. **Durability** — Audit trails, safe exports (CSV/JSON), and clean visual longevity.

### Visual Concept — *The Indexed Folio*
Rooted in Swiss editorial ledger architecture and modern private-ledger typography. Precision hairline rules, disciplined mineral neutrals, deep forest pine surfaces, and burnished brass focal markers create the impression of a credible, established international SaaS company.

### Communication Style
- Concise, declarative, human tone.
- Zero hype, zero roleplay jargon, zero fabricated metrics or sample testimonials.
- Every semantic state is communicated by **both** label/icon and color.

---

## 2. Logo System

### Construction
Built on a `40 × 40` modular grid:
- **Unified `L` bracket** — Architectural upright spine (`5` units wide) and grounded baseline (`5` units tall) forming an unmistakable **L** for *Livret*.
- **Upper entry rule** — Shorter horizontal bar aligned flush to the top of the spine (`8.5 × 4.4`), representing structured daily entries.
- **Middle brass summary rule** — Wider horizontal bar flush right with the baseline (`13 × 4.4`), highlighting verified balances and clarity.
- **Wordmark** — `LIVRET` set in **Fraunces** SemiBold (600), uppercase, optical size auto, tracked `+0.09em`.

### Official Assets
- `public/brand/livret-symbol.svg` — Primary framed symbol (Forest Pine tile).
- `public/brand/livret-symbol-mono.svg` — Unframed monochrome symbol for print/watermarks.
- `public/brand/livret-logo-light.svg` — Horizontal lockup for light surfaces (`#F6F7F6` / `#FFFFFF`).
- `public/brand/livret-logo-dark.svg` — Horizontal lockup for dark surfaces (`#111A18` / `#16423C`).
- `public/icon.svg` — SVG browser favicon.
- `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`, `public/apple-touch-icon.png` — Raster app icons.
- `src/components/brand/LivretLogo.tsx` — Reusable React `<LivretSymbol />` and `<LivretLogo />` components.

### Clearspace & Minimum Sizes
- **Clearspace:** Minimum clear area on all sides equal to **1× the stem width** (`1/4` of symbol width).
- **Standalone symbol minimum:** `16 × 16 px` (favicon/mobile UI).
- **Full lockup minimum:** `96 px` wide.

### Misuse Rules
- Do **not** replace the symbol with a generic book, cart, or tech icon.
- Do **not** distort, rotate, apply drop shadows, or recolor individual bars outside the official palette.
- Do **not** place the light-background lockup on dark surfaces or vice versa.
- Do **not** add decorative badges or taglines directly inside the header brand zone.

---

## 3. Color Identity (60-30-10 Discipline)

Centralized in `src/index.css` (`@theme`) and `src/styles/brandTokens.ts`.

### Brand Colors
| Role | Token | HEX | Usage |
| :--- | :--- | :--- | :--- |
| Primary | `--color-primary` / `accent` | `#16423C` | Forest Pine — CTAs, active tabs, logo tile, focus rings |
| Primary Hover | `--color-accent-hover` | `#0E2F2B` | Pressed/hover state for primary actions |
| Primary Soft | `--color-accent-soft` | `#EBF2F0` | Subtle tinted action buttons and active highlights |
| Secondary | `--color-secondary` | `#111A18` | Obsidian-Pine — desktop sidebar, showcase band, primary ink |
| Accent | `--color-brass` | `#B0803B` | Burnished Brass — editorial kickers, chart series, ledger index |
| Accent (Dark UI) | `--color-brass-light` | `#C89B54` | Lifted brass rule on dark tiles/surfaces for WCAG contrast |

### Neutrals
| Role | HEX | Usage |
| :--- | :--- | :--- |
| Canvas | `#F6F7F6` | Page background (60% viewport field) |
| Surface | `#FFFFFF` | Cards, sheets, tables, modals |
| Surface Tint | `#F0F2F0` | Row dividers, input wells, subtle fills |
| Border | `#DFE3DF` | Hairline container outlines |
| Border Strong | `#C9D0C9` | Interactive input borders |
| Ink Secondary | `#43514D` | Body prose, secondary labels |
| Ink Muted | `#667570` | Helper notes, timestamps, provenance |

### Semantic Colors
| State | Text/Icon HEX | Soft Surface HEX | Usage |
| :--- | :--- | :--- | :--- |
| Success / Positive | `#146C43` | `#ECFDF3` | Sales inflows, reconciled cash, saved status |
| Warning | `#9A6012` | `#FEF8EC` | Low stock alerts, returns, cash variance, offline banner |
| Error / Negative | `#A62626` | `#FDF2F2` | Expenses, destructive actions, validation/auth errors |
| Info | `#1E4E6E` | `#EDF4F8` | Explanatory methodology notes (e.g., manual stock honesty) |

---

## 4. Typography Identity

- **Display / Wordmark / Major Metrics:** `Fraunces` (Google Fonts, serif, `font-optical-sizing: auto`, weights `500`, `600`, `700`).
- **UI & Body Prose:** `Plus Jakarta Sans` (weights `400`, `500`, `600`, `700`).
- **Data, Currency & Ledger Indices:** `IBM Plex Mono` (`font-variant-numeric: tabular-nums`, weights `400`, `500`, `600`).

### Scale
- Hero Headline: `34px–48px`, tight tracking (`-0.025em`), line-height `1.08`, `text-wrap: balance`.
- Page Title: `26px–32px`, Fraunces Medium.
- Section Title: `18px–20px`, Fraunces Medium.
- Primary KPI Figure: `26px–30px`, Fraunces SemiBold, `tabular-nums`.
- Body: `14px–15px`, Plus Jakarta Sans Regular, line-height `1.5–1.6`.
- Metadata / Micro-labels: `11px–12.5px`, crisp contrast (`#667570` minimum on white).

---

## 5. Visual & Interface Design Language

- **Subtle Geometric Motif:** Faint `.livret-ledger-grid` ruled surface texture used sparingly on the welcome hero and authentication/loading surfaces.
- **Iconography:** `lucide-react` outline icons reserved strictly for functional affordances (`strokeWidth` `1.8–2.2`). Never decorative line-by-line emoji or fake status dots.
- **Borders & Radii:** Hairline `1px` borders (`#DFE3DF`) over heavy shadows. Nested radius math: outer cards `rounded-2xl` (`16px`) / `rounded-xl` (`12px`), inner buttons/inputs `rounded-lg` (`8px`).
- **Buttons:** Primary `#16423C` fill with white text (`min-h-[42px–48px]`); secondary white with `#DFE3DF`/`#C9D0C9` border; destructive `#A62626`.
- **Forms & Tables:** Clear labels above inputs, `#C9D0C9` border with `#16423C` focus ring, right-aligned tabular numerals in ledger rows.
- **Charts:** Forest Pine (`#16423C`) primary sales bars, Burnished Brass (`#B0803B`) expense/credit series, zero decorative gradients or clutter.
- **Empty & Loading States:** Branded, honest, actionable empty states with zero fabricated sample data; calm loading states featuring the standalone `<LivretSymbol />`.
- **Accessibility:** WCAG AA contrast targets, `focus-visible` pine outline, `prefers-reduced-motion` support, touch targets ≥ `42px` on mobile, and never convey meaning by color alone.
