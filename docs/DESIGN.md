# Design: Pantau Malang visual system

The rules for the visual rebrand. It changes how the app looks, not what it does: no route, behaviour, copy, ARIA, test or data change belongs here. References: `docs/refs/1.png`, `2.png`, `3.png` (a fleet-tracking dashboard: charcoal chrome, white cards, yellow active states, blue selection, dark map pins).

What we take from the references: the charcoal chrome, white cards with hairline borders, one colour for "active" (yellow in the references, light blue here), blue for "selected", dark pins and pill clusters on light tiles, generous radii, soft floating shadows.
What we don't take: the left sidebar (our layout stays header + panel + map), avatars, the yellow-to-blue page gradient, route lines. The PRD layout (bottom sheet on phones, side panel from 1024px) is unchanged.

## Guardrails (checked after every pass)

- Lighthouse mobile Accessibility stays at **100** on `/` and `/perbandingan`; Performance stays **≥ 90** (map page measured 90–91 before the rebrand, so there is little headroom).
- First-load JS stays **under 300 KB gzip**. Fonts are not JS, but they have their own budget (below).
- `npm run typecheck`, `npm test`, `npm run lint`, `npm run build` pass.
- 360px and 1440px layouts: nothing wraps, clips or grows taller than before on phones (the bottom sheet's compact layout from `57b4c1b` is the baseline).
- Every text/background pair in this file meets WCAG AA (4.5:1 body text, 3:1 for large text and for UI boundaries that carry meaning). Ratios below are computed, not estimated.
- Nothing depends on hover. Every interactive element keeps a visible focus indicator.
- The "Konsep Tidak Resmi / Unofficial Redesign" badge and "Mode Simulasi" label stay visible and legible on every view. No logo or mark that could pass as an official seal.

## Typography

- **Family:** Plus Jakarta Sans, variable (`@fontsource-variable/plus-jakarta-sans`, version pinned, bundled by Vite; no Google Fonts CDN request).
- **Subsets:** latin only (covers Bahasa Indonesia and the `… · “ ” ★` punctuation used in the UI). No latin-ext, no italics.
- **Weights used:** 400 (body), 500 (chips, secondary labels), 600 (buttons, list titles), 700 (headings, wordmark, selected tab). One variable file serves all four.
- **Stack:** `'Plus Jakarta Sans Variable', 'Plus Jakarta Sans Fallback', ui-sans-serif, system-ui, sans-serif`.
- **Fallback metrics:** a `@font-face` named `Plus Jakarta Sans Fallback` over `local('Arial')` with `size-adjust`, `ascent-override`, `descent-override` computed from the font's metrics in Pass 1, so the swap causes no layout shift.
- **Loading:** `font-display: swap`. Budget: **≤ 45 KB** of font downloaded on first load. If the variable latin file is larger, use static 400/600/700 latin files instead (≤ 45 KB together) and map 500 to 600.
- **Numbers:** `tabular-nums` on every count and distance: list total, tab badge, district chip counts, km distances, cluster counts, comparison numbers. Pass 1 confirms the font ships the `tnum` feature; if not, fall back to Inter Variable (latin), which does.
- **Scale (unchanged sizes, only the face changes):** 11px tag text, 12px meta/captions, 14px UI text, 16px body and inputs (16px keeps iOS from zooming), 18px viewer title and section headings, 24px / 30px page heading (phone / desktop).
- **Tracking:** headings `-0.01em`; uppercase micro-labels `0.04em`; everything else 0.

## Colour tokens

Defined once in `src/index.css` under Tailwind v4 `@theme`, so they become utilities (`bg-chrome`, `text-ink`, `border-line`, …). Components use semantic tokens only, never raw hex or Tailwind palette names (`slate-*`, `amber-*`) once their pass is done. Exception: Leaflet marker CSS in `index.css` uses the `var(--color-…)` form.

### Chrome (dark)
| Token | Value | Use |
|---|---|---|
| `chrome` | `#141416` | Header background |
| `chrome-raised` | `#18181B` | Map pins, clusters, toasts, primary buttons |
| `chrome-hover` | `#27272A` | Hover on chrome-coloured buttons and nav links |
| `on-chrome` | `#FFFFFF` | Text/icons on chrome (18.4:1) |
| `on-chrome-muted` | `#D4D4D8` | Inactive nav links (12.5:1) |

### Surfaces and lines
| Token | Value | Use |
|---|---|---|
| `surface` | `#FFFFFF` | Panels, cards, viewer, floating map controls, inputs |
| `surface-subtle` | `#F7F8FA` | Page background, card hover, panel header band |
| `surface-muted` | `#F3F4F6` | Neutral pills and count badges |
| `line` | `#E5E7EB` | Hairline borders and dividers (decorative only) |
| `line-strong` | `#D1D5DB` | Input and chip borders |

### Ink
| Token | Value | Use |
|---|---|---|
| `ink` | `#111827` | Primary text (17.7:1 on surface, 16.7:1 on surface-subtle) |
| `ink-muted` | `#4B5563` | Secondary text, addresses (7.6:1 / 7.1:1) |
| `ink-subtle` | `#6B7280` | Placeholders, captions, meta only (4.8:1 / 4.6:1). Never on anything darker than surface-subtle. |

### Accent (light blue = "active")
| Token | Value | Use |
|---|---|---|
| `accent` | `#60A5FA` | Active tab, active district chip, current nav link, unofficial badge outline |
| `accent-hover` | `#3B82F6` | Hover/pressed on accent; border of active chips |
| `accent-soft` | `#DBEAFE` | Favourited state of the viewer's Favorit button, comparison closing note |
| `on-accent` | `#111827` | Text on accent (7.0:1), accent-hover (4.8:1), accent-soft (14.5:1) |

Accent is never used for text on white (2.5:1). Accent text appears only on chrome (7.2:1).

### Select (blue = "selected / focused")
| Token | Value | Use |
|---|---|---|
| `select` | `#3B82F6` | Rings and borders only: focused camera card, focused input, focused map pin (3.7:1 on white, passes the 3:1 UI rule). Never text. |
| `select-ink` | `#1D4ED8` | Blue text and icons (6.7:1 on white, 6.2:1 on select-soft) |
| `select-soft` | `#EFF6FF` | "Kamera terdekat" active state, nearest-results band, "Video contoh" pill |

### Status pills (soft pastel)
| Token pair | Values | Ratio | Use |
|---|---|---|---|
| `sim-soft` / `sim-ink` | `#DBEAFE` / `#1E3A8A` | 8.5:1 | "Mode Simulasi" label on the player |
| `select-soft` / `select-ink` | `#EFF6FF` / `#1D4ED8` | 6.2:1 | "Video contoh" tag in the list |
| `surface-muted` / `#374151` (`ink-neutral`) | `#F3F4F6` / `#374151` | 9.4:1 | "Kec. …" district pill in the viewer |
| `danger-soft` / `danger-ink` | `#FEF2F2` / `#991B1B` | 7.6:1 | Comparison: "Situs resmi" panel, tile error border |
| `success-soft` / `success-ink` | `#ECFDF5` / `#065F46` | 7.3:1 | Comparison: "Pantau Malang" panel |
| `warn-soft` / `warn-ink` | `#EFF6FF` / `#1E40AF` | 8.0:1 | Location failure message |

### Map-only
| Token | Value | Use |
|---|---|---|
| `pin` | `#18181B` (= chrome-raised) | Camera pin and cluster fill |
| `pin-ring` | `#FFFFFF` | 2px pin border, 3px cluster border |
| `you` | `#DC2626` | "You are here" dot: stays red so it can't be confused with a dark camera pin |

### Focus
- On light surfaces: `outline: 2px solid var(--color-ink); outline-offset: 2px` (the current pattern, kept).
- On chrome: `outline: 2px solid var(--color-accent); outline-offset: 2px`.
- Camera cards, the search input and map pins/clusters: the blue `select` ring (cards: 2px ring inset; input: border becomes `select` plus a 3px `select`/25% halo; pins: 3px outline, 2px offset).
- On the video player overlay: `accent` outline (unchanged).

## Shape, spacing, elevation

- **Radius:** `--radius-card: 16px` (viewer, floating panels, comparison cards, bottom sheet top corners); `--radius-control: 12px` (camera cards, inputs, buttons, segmented control track, player, map controls, toasts); `--radius-inner: 8px` (segment inside a track, small icon buttons); `9999px` for chips, pills, pins and clusters. Nothing square, nothing between these steps.
- **Spacing:** 4px grid. Panel padding 12px on phones, 16px from 1024px (unchanged). Gap between camera cards 8px. Card padding 12px. Control heights stay as they are today: chips and tabs 32px on phones / 36px desktop, search 40 / 44px, viewer actions 44px, close button 44px.
- **Elevation:** `--shadow-float: 0 1px 2px rgb(17 24 39 / 0.06), 0 4px 12px rgb(17 24 39 / 0.08)` for map controls, toasts, the tile error banner. `--shadow-sheet: 0 -2px 12px rgb(17 24 39 / 0.12)` for the phone bottom sheet. `--shadow-pin: 0 1px 3px rgb(0 0 0 / 0.35)` for pins and clusters. Cards at rest have a border, no shadow.
- **Motion:** unchanged. New transitions only on colour/background (150ms), and only inside `prefers-reduced-motion: no-preference`.

## Components

**Header (`SiteHeader`).** `chrome` background, no bottom border. Wordmark "Pantau Malang" in `on-chrome`, 700. An optional 24px decorative mark (accent rounded square with a dark camera glyph, `aria-hidden`) before it, only if 360px still fits on one row with the nav; it must not resemble a seal. Unofficial badge: transparent fill, 1px `accent` border, `accent` text (7.2:1), pill. Nav links: `on-chrome-muted`, hover `chrome-hover`; current page `accent` fill with `on-accent` text, `radius-inner`. Same heights and wrap rules as now.

**Segmented tabs (Semua / Favorit).** Track: `surface` with 1px `line` border, `radius-control`, 4px padding. Selected segment: `accent` fill, `on-accent`, weight 700 (the weight change is the non-colour cue; accent on white alone is only 2.5:1). Unselected: `ink-muted`, 500, hover `surface-subtle`. Favourite count badge: `surface` box with `ink` text inside the accent segment (as in the references), `surface-muted` when unselected.

**Search.** `surface` fill, 1px `line-strong` border, `radius-control`, search icon `ink-subtle`, placeholder `ink-subtle`. Focus: border `select` plus a 3px `select`/25% halo. Clear button: `radius-inner`, hover `surface-muted`.

**District chips.** Rest: `surface`, 1px `line-strong` border, `ink`, 500, pill; count badge `surface-muted` / `ink-muted`. Active: `accent` fill, `accent-hover` border, `on-accent`; the count badge inverts to `ink` fill with white text, which is the non-colour cue. Widths must not change between states.

**"Kamera terdekat" button.** Rest: `surface`, 1px `line-strong` border, `ink` text, target icon in `select-ink`. Results shown: `select-soft` fill, `select` border, `select-ink` text. Locating: unchanged spinner.

**Camera list cards.** Each row becomes a card: `surface`, 1px `line` border, `radius-control`, 12px padding, 8px gap between cards, list inset 12px from the panel edge. Title `ink` 600 14px; "Video contoh" pill (`select-soft` / `select-ink`, 11px, 600, pill); meta line `ink-muted` 12px; distance right-aligned, `ink` 600, tabular. Star button stays a separate 48px-wide button inside the card's right edge. Hover: `surface-subtle` fill, `line-strong` border. Focus on the card button: 2px `select` ring on the whole card. There is no persistent "selected camera" today (the viewer covers the list while a camera is open), so the blue ring marks keyboard focus, which returns to the card when the viewer closes. A persistent "last opened" highlight would be new behaviour and is out of scope.

**Star.** Filled: `accent` fill with `#1D4ED8` stroke (6.7:1 on white). Empty: `ink-subtle` stroke.

**Primary button** ("Hapus pencarian", "Coba lagi", "Bagikan", "Kembali ke peta"): `chrome-raised` fill, `on-chrome` text, `radius-control`, hover `chrome-hover`. **Secondary button** (viewer "Favorit"): `surface`, 1px `line-strong`, `ink`; pressed: `accent-soft` fill, `accent-hover` border.

**Map pins.** 36px circle (unchanged size and anchor), `pin` fill, 2px `pin-ring` border, white camera icon, `shadow-pin`. Focus: 3px `select` outline, 2px offset.

**Clusters.** Dark pills instead of circles: `pin` fill, 3px `pin-ring`/90% border, white camera icon + count (13px, 700, tabular), `shadow-pin`. Height 36px; width by digit count (1 digit 52px, 2 digits 60px, 3 digits 68px), anchor at the centre. Only `clusterIcon`'s HTML and `iconSize` change; the clustering options don't.

**Floating map controls.** Leaflet zoom: `surface`, no border, `radius-control`, `shadow-float`, 40px buttons, `ink` glyphs, a `line` divider between + and −. Position unchanged. Attribution: `surface`/85% fill, `radius-inner`, `ink-muted` text, links `select-ink`. Tile skeleton: `line` with the existing pulse. Tile error banner: `surface`, 1px `danger-ink`/20% border, `radius-control`, `shadow-float`, primary "Coba lagi".

**Viewer modal.** `surface`, `radius-card` (top corners only on phones), backdrop `chrome`/50%. Title `ink` 18px 700; district pill neutral. Close: 44px circle, 1px `line` border, hover `surface-muted`. Player: `radius-control`, charcoal gradient `#27272A → #141416` for the placeholder; "Mode Simulasi" pill (`sim-soft` / `sim-ink`, 12px, 700, uppercase, `0.04em`); caption bar unchanged (black/60%, white text). Actions: Favorit secondary, Bagikan primary. "Buka di situs resmi": `ink-muted` underlined text link.

**Toasts.** `chrome-raised` fill, `on-chrome` text, `radius-control`, `shadow-float`, 14px 500. Position, timing and live regions unchanged.

**Comparison page (`/perbandingan`).** `surface-subtle` background. Issue cards: `surface`, 1px `line`, `radius-card`. Issue number in a 28px `accent` circle with `on-accent` text, tabular (stays `aria-hidden`). "Situs resmi" panel `danger-soft` / heading `danger-ink`; "Pantau Malang" panel `success-soft` / heading `success-ink`; both `radius-control`. Closing note: `accent-soft` fill, 1px `accent-hover` border, `radius-card`. "Kembali ke peta": primary button. Footer text `ink-subtle`.
