---
name: Fresh Group E-Grocery
colors:
  surface: '#f6fafe'
  surface-dim: '#d6dade'
  surface-bright: '#f6fafe'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f0f4f8'
  surface-container: '#eaeef2'
  surface-container-high: '#e4e9ed'
  surface-container-highest: '#dfe3e7'
  on-surface: '#171c1f'
  on-surface-variant: '#3d4a42'
  inverse-surface: '#2c3134'
  inverse-on-surface: '#edf1f5'
  outline: '#6d7a72'
  outline-variant: '#bccac0'
  surface-tint: '#006c4a'
  primary: '#006948'
  on-primary: '#ffffff'
  primary-container: '#00855d'
  on-primary-container: '#f5fff7'
  inverse-primary: '#68dba9'
  secondary: '#855300'
  on-secondary: '#ffffff'
  secondary-container: '#fea619'
  on-secondary-container: '#684000'
  tertiary: '#a33900'
  on-tertiary: '#ffffff'
  tertiary-container: '#cc4900'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#85f8c4'
  primary-fixed-dim: '#68dba9'
  on-primary-fixed: '#002114'
  on-primary-fixed-variant: '#005137'
  secondary-fixed: '#ffddb8'
  secondary-fixed-dim: '#ffb95f'
  on-secondary-fixed: '#2a1700'
  on-secondary-fixed-variant: '#653e00'
  tertiary-fixed: '#ffdbce'
  tertiary-fixed-dim: '#ffb599'
  on-tertiary-fixed: '#370e00'
  on-tertiary-fixed-variant: '#7f2b00'
  background: '#f6fafe'
  on-background: '#171c1f'
  surface-variant: '#dfe3e7'
  primary-active: '#047857'
  primary-tint: '#ECFDF5'
  loyalty-tint: '#FFFBEB'
  urgency-red: '#DC2626'
  surface-card: '#FFFFFF'
  border-subtle: '#E2E8F0'
  text-primary: '#0F172A'
  text-secondary: '#475569'
  text-muted: '#94A3B8'
typography:
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 24px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '700'
    lineHeight: 22px
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  title-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
  price-main:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: '700'
    lineHeight: 20px
  price-strikethrough:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '400'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 0.75rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
---

## Brand & Style

The design system establishes a high-performance, mobile-first e-grocery retail experience tailored for regional Indonesian supermarket chains. It combines the omnichannel loyalty mechanics of modern retail leaders with frictionless local fulfillment. The design ethos balances fresh organic appeal with crisp commercial utility: high density without clutter, maximum contrast for fast scanning, and transparent status signaling.

The target audience spans busy household decision-makers in Jambi seeking rapid grocery delivery, regular physical store shoppers collecting loyalty points, and executive stakeholders reviewing branch fulfillment velocity. The visual style adopts a **High-Contrast Modern Retail** approach: clean slate backgrounds, elevated white product tiles with razor-thin structural borders, tactile purchase controls, and focused, vibrant color accents that drive immediate basket additions and clear conversion hierarchy.

## Colors

The palette uses chromatic segregation to separate brand identity, gamified loyalty, and urgent promotional mechanics:

- **Primary (`#059669` / `#047857`):** Represents freshness, grocery quality, and core navigation. Applied to the top global header, active bottom tabs, primary transaction CTAs, and active fulfillment selectors. Use `#ECFDF5` for subtle backings on active states and selected chips.
- **Secondary Loyalty (`#F59E0B`):** Dedicated exclusively to member currency, points balances, tier status indicators, and progress bars toward free delivery rewards. Its tint `#FFFBEB` forms the backing for loyalty banners.
- **Tertiary & Urgency (`#EA580C` / `#DC2626`):** Drives sales urgency. Reserved for countdown timers, strike-through promotional pricing, flash sale percentage badges (`-25%`), and "Tebus Murah" callouts. Never use this for general UI chrome.
- **Neutrals & Surfaces:** Soft slate (`#F1F5F9`) ensures a non-glare, comfortable background that allows pure white product cards (`#FFFFFF`) with 1px borders (`#E2E8F0`) to pop with clean tactile separation. Text tokens follow strict slate hierarchy: `#0F172A` (titles and active prices), `#475569` (secondary descriptions), and `#94A3B8` (strikethroughs and inactive cues).

## Typography

The type system is powered by **Plus Jakarta Sans**, chosen for its friendly, rounded geometry balanced by rigorous corporate legibility at small mobile screen sizes.

Key typographical rules:
- **Tabular Figures:** All numeric data, currency figures (`Rp xx.xxx`), point totals, countdown timers, and quantity steppers must enforce `font-variant-numeric: tabular-nums` (OpenType `tnum`). This prevents visual jitter when numbers change and ensures aligned visual columns across itemized checkout lists.
- **Product Card Restraints:** Card product titles must be locked to `title-sm` with a strict 2-line clamp (`line-clamp: 2; min-height: 36px`) to ensure equal heights across product shelves and grid rows.
- **Price Dominance:** Current active selling prices always take priority over strikethrough original prices. Regular retail prices use `#0F172A`, whereas promotional or discounted prices use `#DC2626`.

## Layout & Spacing

The layout model is architected mobile-first using a fluid 4-column grid on standard handheld screens (360px–428px wide), transitioning to a centered container maxing out at 480px on tablets and desktop browsers to preserve native mobile ergonomics.

- **Screen Margins:** Fixed at `1rem` (16px) on horizontal borders to maximize usable screen real estate.
- **Component Gutter:** A consistent `0.75rem` (12px) gutter is used between product tiles in 2-column grids and horizontal scroll shelves.
- **Rhythm & Padding:** Dense 8px increments (`space-sm`) structure tight internal card padding, whereas `space-lg` (16px) separates major merchandising sections (Category Icons, Flash Sale shelves, Loyalty strip).
- **Safe Area Anchors:** Permanent bottom elements (floating cart summary and fixed bottom navigation) must respect `env(safe-area-inset-bottom)` with an additional 8px breathing space above navigation bars.

## Elevation & Depth

Visual hierarchy relies on crisp surface layering rather than heavy drop shadows, preserving clarity under harsh daylight conditions:

- **Flat Foundation:** The base canvas sits at `#F1F5F9`.
- **Card Tier (Elevation 1):** Surface cards sit on `#FFFFFF` with a crisp 1px perimeter outline of `#E2E8F0` and an ultra-subtle ambient shadow (`0 1px 3px rgba(15, 23, 42, 0.05)`).
- **Floating Overlays (Elevation 2):** The Member Loyalty Wallet card and Floating Mini-Cart bar use a lifted elevation (`0 8px 20px -4px rgba(15, 23, 42, 0.12)`) and overlap parent containers to establish tactile grab surfaces.
- **Modals & Drawers (Elevation 3):** Barcode scanner overlays, store selector sheets, and fulfillment time pickers slide up over a 60% opacity dark scrim (`rgba(15, 23, 42, 0.6)`) with high-depth diffusion (`0 -8px 24px rgba(0, 0, 0, 0.15)`).

## Shapes

The design system standardizes on a **Rounded (Level 2)** shape vocabulary, delivering modern, accessible retail elements:

- **Base Radius (8px / `0.5rem`):** Applied to standard product cards, quantity stepper containers, text input fields, and category square icons.
- **Large Radius (16px / `1rem`):** Applied to floating loyalty wallet containers, top edge corners of bottom sheets, banner carousels, and dialog prompts.
- **Full Pill (`9999px`):** Applied to urgency badges (`-20%`), discount countdown clocks, status indicator tags, and interactive button chips (e.g., store pickup vs. delivery switchers).

## Components

### Buttons & Interactive Controls
- **Primary Action Button:** Full-width `#059669` background with white text, 48px height for thumb targets, and 8px corner radius. Active state darkens to `#047857`.
- **Add to Cart CTA (`+ Tambah`):** Outlined or tinted button inside product cards. Starts as a compact 32px height button with `#059669` text and `#ECFDF5` background. When quantity > 0, it transforms into an inline stepper (`[-] [qty] [+]`).
- **Quantity Stepper:** Pill or 8px rounded box with `#059669` icon buttons and a high-contrast tabular number in the center.

### Product Card
- **Structure:** Vertical layout consisting of:
  1. Media box (1:1 aspect ratio) with discount badge floating top-left (`#DC2626` background, white bold text).
  2. 2-line clamped product title (`title-sm`, `#0F172A`).
  3. Packaging/volume unit subtext (`label-sm`, `#475569`).
  4. Price stack: strike-through old price (`#94A3B8`) stacked above the prominent current price (`#0F172A` or `#DC2626`).
  5. Loyalty bonus tag (e.g., `+35 Poin` in `#F59E0B`).
  6. Action CTA pinned to the card bottom.

### Loyalty Wallet Bar
- Overlaps the bottom edge of the green top header.
- White card background with an elevated shadow, partitioned into 3 columns:
  - Fresh Poin balance with coin icon.
  - Active vouchers count.
  - Quick-action "QR Kasir" button that triggers a full-screen barcode modal with automatic brightness boost.

### Floating Cart & Checkout Bar
- Fixed bottom card, hovering 12px above the navigation bar or bottom screen edge.
- Background: `#0F172A` (dark contrast) or `#059669` (fresh primary). Displays item count, estimated subtotal, and an inline chevron button (`Lanjut Bayar ▶`).

### Delivery & Store Switcher
- Segmented control mounted directly under the header. 
- Active tab has a solid white pill over a muted emerald container, showing an active motorcycle icon (`Antar ke Alamat`) or storefront icon (`Ambil di Toko`).

### Chips & Filters
- Compact horizontal scroll pills with 32px height.
- Inactive state: white background with `#E2E8F0` border and `#475569` text.
- Active state: `#ECFDF5` background with `#059669` border and bold text.

### Dual-Mode Executive Switcher
- A persistent floating pill positioned at the bottom right corner with a high z-index.
- Styling: Deep Slate (`#0F172A`) with Gold accent border (`#F59E0B`). One-touch switch between Customer App Simulation and Owner/Cashier Executive View.