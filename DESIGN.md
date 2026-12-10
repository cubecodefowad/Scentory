# Scentory — Design system

## Idea

A quiet, neutral utility app. The interface is plain grouped surfaces on a near-white page, with one
accent colour and a compact system type scale. Nothing imitates packaging or editorial perfume
advertising. The catalogue content carries the product; the chrome stays out of the way.

The one place colour is allowed to carry meaning is the **accord ribbon**: a 4px bar of weighted
hues taken from the fragrance's own accords. It is data, not decoration, and it never becomes a
full-bleed fill, gradient or glow.

## Palette

| Token | Light | Dark | Use |
|---|---|---|---|
| paper (bg) | `#F5F5F7` | `#000000` | page ground |
| surface | `#FFFFFF` | `#1C1C1E` | cards, panels, sheets |
| surface-2 (fill) | `#ECECF0` | `#2C2C2E` | wells, inputs, chips, thumbnails |
| ink | `#1D1D1F` | `#F5F5F7` | primary text |
| ink-soft | `#6E6E73` | `#A1A1A6` | secondary text, labels |
| line | `rgba(0,0,0,.08)` | `rgba(255,255,255,.12)` | 1px borders |
| line-strong | `rgba(0,0,0,.16)` | `rgba(255,255,255,.24)` | hover, strong borders |
| accent | `#0071E3` | `#0A84FF` | primary action, links, active nav |
| accent-wash | `rgba(0,113,227,.10)` | `rgba(10,132,255,.16)` | selected state, focus ring |
| positive | `#1D7A3D` | `#30D158` | favourable status |
| negative | `#C22F2F` | `#FF453A` | destructive, exclusions |

No gold, bronze, amber or cream. Dark mode is true neutral near-black with the same hierarchy.

## Type

- One family: the system stack (`-apple-system`, `SF Pro`, `Segoe UI`, `Roboto`). No webfonts.
- Page title: 30px / 34px, 600, tracking `-0.025em`.
- Section title: 20px, 600, tracking `-0.02em`.
- Card and item title: 15–17px, 600.
- Body: 15px / 1.5. Secondary copy: 13–14px. Meta: 12px.
- Labels: 12px, weight 500, sentence case, no letter-spacing, no uppercase.
- Numbers: tabular.

## Form

- Cards: 16px radius, 1px border, very soft shadow (none in dark).
- Controls: 10px radius, 36px height; small buttons 30px.
- Chips and segmented filters: 8px radius on a filled track; selected uses accent wash and accent text.
- Thumbnails and wells: 12px radius, flat `surface-2`, no gradients.
- Dialogs: plain sheet, 16px radius, centred on desktop, bottom sheet on mobile. No glass.
- Motion: 150–180ms `ease-out`; fades and 2px rises only.

## Layout

- Desktop: 240px sidebar, 1px divider, content max 1080px, 48px gutters.
- Mobile: 56px top bar, 5-tab bottom bar, 20px gutters, safe-area padding.
- Rhythm: 4/8px spacing steps, 32px between page sections, 16px card padding.
- One readable column inside panels; tables scroll horizontally rather than shrinking text.

## Rules

1. Accent colour appears only on primary buttons, links, active navigation and focus.
2. Accord hues appear only in the ribbon and its small legend dot.
3. No serif, no small caps, no wide tracking, no italic labels.
4. No gradients, glass, glow, parallax or long easing.
5. Illustrations are monochrome. Product photography is not faked.
