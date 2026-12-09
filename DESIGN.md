---
name: Prayer Board
description: "A bilingual prayer wall set in a candlelit sanctuary: votive gold on violet night, hairline structure, serif intentions."
colors:
  sanctuary-night: "oklch(16.5% 0.02 279)"
  sanctuary-night-raised: "oklch(20% 0.022 279)"
  sanctuary-night-high: "oklch(24.5% 0.024 279)"
  warm-ivory: "oklch(94.5% 0.012 85)"
  soft-ivory: "oklch(82% 0.015 85)"
  muted-stone: "oklch(69% 0.014 82)"
  hairline: "oklch(32% 0.02 279)"
  votive-gold: "oklch(78% 0.115 84)"
  votive-gold-hover: "color-mix(in oklab, oklch(78% 0.115 84) 84%, oklch(94.5% 0.012 85))"
  ink-on-gold: "oklch(18% 0.025 280)"
  focus-gold: "oklch(82% 0.14 84)"
  candle-wax: "oklch(88% 0.03 85)"
  flame-ember: "oklch(72% 0.16 62)"
  flame-gold: "oklch(82% 0.16 82)"
  flame-core: "oklch(93% 0.1 95)"
  answered-green: "oklch(74% 0.11 155)"
  ember-error: "oklch(68% 0.16 25)"
  gold-veil: "color-mix(in oklab, oklch(78% 0.115 84) 8%, transparent)"
  gold-haze: "color-mix(in oklab, oklch(78% 0.115 84) 14%, transparent)"
  daylight-paper: "oklch(96.5% 0.012 88)"
  daylight-paper-raised: "oklch(93.5% 0.014 88)"
  daylight-ink: "oklch(24% 0.03 280)"
  daylight-muted: "oklch(47% 0.02 280)"
  daylight-rule: "oklch(82% 0.015 85)"
  daylight-gold: "oklch(62% 0.12 78)"
  daylight-gold-text: "oklch(47% 0.11 72)"
typography:
  display:
    fontFamily: "Playfair Display, Georgia, serif"
    fontSize: "2.074rem"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Playfair Display, Georgia, serif"
    fontSize: "1.44rem"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Playfair Display, Georgia, serif"
    fontSize: "1.2rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  intention:
    fontFamily: "Playfair Display, Georgia, serif"
    fontSize: "1.2rem"
    fontWeight: 500
    lineHeight: 1.5
  body:
    fontFamily: "Fira Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Fira Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.08em"
rounded:
  sm: "3px"
  md: "6px"
  lg: "10px"
  pill: "999px"
  circle: "50%"
spacing:
  3xs: "2px"
  2xs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  2xl: "64px"
  3xl: "96px"
  4xl: "144px"
components:
  button-primary:
    backgroundColor: "{colors.votive-gold}"
    textColor: "{colors.ink-on-gold}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.votive-gold-hover}"
    textColor: "{colors.ink-on-gold}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.warm-ivory}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.soft-ivory}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  prayer-action:
    backgroundColor: "transparent"
    textColor: "{colors.soft-ivory}"
    rounded: "{rounded.md}"
    padding: "0 8px"
    height: "40px"
  prayer-action-prayed:
    backgroundColor: "{colors.gold-veil}"
    textColor: "{colors.votive-gold}"
    rounded: "{rounded.md}"
    height: "40px"
  chip-quick-reply:
    backgroundColor: "transparent"
    textColor: "{colors.soft-ivory}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "36px"
  input-field:
    backgroundColor: "{colors.sanctuary-night}"
    textColor: "{colors.warm-ivory}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "40px"
  header-rail:
    backgroundColor: "{colors.sanctuary-night}"
    textColor: "{colors.warm-ivory}"
    height: "68px"
  prayer-slip:
    backgroundColor: "transparent"
    textColor: "{colors.warm-ivory}"
    rounded: "{rounded.md}"
    padding: "24px 0 40px"
  dialog-plane:
    backgroundColor: "{colors.sanctuary-night-raised}"
    textColor: "{colors.warm-ivory}"
    rounded: "{rounded.lg}"
    padding: "24px"
---

# Design System: Prayer Board

## Overview

**Creative North Star: "The Sanctuary Wall"**

Prayer Board is a wall in a dark chapel at night: the community's requests are set as slips of writing on one quiet surface, and a single votive flame burns beside the title. Gold is used the way a sanctuary uses gold — sparingly, on the sacred and the active, never as paint. Structure comes from hairlines and tonal steps in the violet-black ground rather than from boxes, so a request reads as writing on the wall instead of a card floating above it. *(The North Star, the atmosphere language and the descriptive color names in this document are inferred from the shipped UI; the owner was unavailable to confirm them.)*

The type does two jobs and never mixes them: Playfair Display carries the intention (page titles, the prayer itself, testimony, the names of things), while Fira Sans carries the work (controls, labels, counts, timestamps, comments). Density is editorial and spacious: 144px-scale vertical breathing room on the wall, 65ch reading measures on trust pages, and generous 40px section padding inside dialogs.

Motion is quiet and functional. State changes run 120–420ms on a single decelerating curve; the prayer control answers a tap with a 600ms ripple; the candle flame breathes on an 8–11s loop that stops off-screen and collapses to a still flame under reduced motion. Nothing decorative competes with the act of reading or praying.

**Key Characteristics:**
- Dark sanctuary first (night-purple ground, warm ivory ink), with a complete daylight ivory counterpart.
- One gold accent used as flame: active, sacred, and rare.
- Hairline structure and tonal layering; cards have no fill at rest and no shadow.
- Serif for intentions and titles, sans for every control and label.
- One raised plane (the modal); everything else sits flush on the wall.
- Mobile-first calm: touch targets grow to 44px on coarse pointers.

## Colors

A warm votive gold against a violet-black sanctuary, with ivory for reading and exactly two state hues: a quiet green and an ember red.

### Primary
- **Votive Gold** (oklch(78% 0.115 84)): the flame and the active voice. Filled primary buttons, the answered border on a prayer slip, the active filter underline, the lit prayer icon, the candle gradient, link text. In daylight it deepens to oklch(62% 0.12 78).
- **Votive Gold Hover** (color-mix(in oklab, oklch(78% 0.115 84) 84%, oklch(94.5% 0.012 85))): the same gold warmed toward ivory for hover on filled gold.
- **Ink on Gold** (oklch(18% 0.025 280)): the only text color allowed on a gold fill.
- **Focus Gold** (oklch(82% 0.14 84)): the 2px focus ring, offset 2px (3px on ripple controls).

### Secondary
- **Flame Ember** (oklch(72% 0.16 62)): the base of the candle flame.
- **Flame Gold** (oklch(82% 0.16 82)): the flame's middle.
- **Flame Core** (oklch(93% 0.1 95)): the bright inner flame.
- **Candle Wax** (oklch(88% 0.03 85)): the votive's wax body.

### Tertiary
- **Answered Green** (oklch(74% 0.11 155)): success and answered states, copied-share confirmation, save-comment icon.
- **Ember Error** (oklch(68% 0.16 25)): destructive actions, error banners and the character-count warning.

### Neutral
- **Sanctuary Night** (oklch(16.5% 0.02 279)): the page ground, header and footer fill, input resting fill.
- **Raised Night** (oklch(20% 0.022 279)): hover surfaces, dropdown and toast fill, dialog plane, raised input fill.
- **High Night** (oklch(24.5% 0.024 279)): pressed and active surfaces, chip hover, dropdown item hover.
- **Warm Ivory** (oklch(94.5% 0.012 85)): primary reading text and headings.
- **Soft Ivory** (oklch(82% 0.015 85)): secondary text, action labels, testimony.
- **Muted Stone** (oklch(69% 0.014 82)): timestamps, placeholders, counts, disabled-adjacent meta, input borders.
- **Hairline** (oklch(32% 0.02 279)): every 1px rule that draws structure.
- **Daylight Paper** (oklch(96.5% 0.012 88)) / **Daylight Paper Raised** (oklch(93.5% 0.014 88)) / **Daylight Ink** (oklch(24% 0.03 280)) / **Daylight Muted** (oklch(47% 0.02 280)) / **Daylight Rule** (oklch(82% 0.015 85)) / **Daylight Gold** (oklch(62% 0.12 78)): the `[data-theme="light"]` counterpart of the same roles. Daylight Gold keeps its job on borders, fills and icons; text-sized gold in daylight uses Daylight Gold Text (oklch(47% 0.11 72), 6.30:1 on paper) through `--color-accent-text`.

### Named Rules
**The One Flame Rule.** Gold marks the sacred and the active: one filled gold primary per screen, and gold never becomes a background wash for reading. Its rarity is the point.

**The Gilded Underline Rule.** Small text stays ivory; gold lives in the rule or underline beneath it. Small gold type must never have to carry a contrast it cannot.

**The Hairline Rule.** Structure is drawn with a 1px rule, not a box. If a boundary can be a hairline, it is a hairline.

## Typography

**Display Font:** Playfair Display (with Georgia, serif)
**Body Font:** Fira Sans (with ui-sans-serif, system-ui, sans-serif)
**Label/Mono Font:** Fira Sans, uppercase and tracked only for eyebrows and badges.

**Character:** A reverent editorial pairing on a 1.2 modular scale: Playfair at weight 500 for the words being prayed, Fira Sans at 400/500/600 for everything that operates the wall. The serif is never used for a control; the sans is never used for a prayer.

### Hierarchy
- **Display** (500, 2.074rem, 1.05, -0.015em): page titles on the wall and trust pages; drops to 1.728rem below 60rem.
- **Headline** (500, 1.44rem, 1.05): section `h2` and trust-body `h2`.
- **Title** (500, 1.2rem, 1.2): `h3`, modal author name, dialog titles, wizard step titles.
- **Intention** (500, 1.2rem, 1.5): the prayer text itself, testimony text, and the rotating wall intentions in gold.
- **Body** (400, 1rem, 1.55): Fira Sans for prose, comments, notices; 65ch max measure for unclassed paragraphs.
- **Label** (500–600, 0.75rem, 1.4, 0.08em uppercase for eyebrows): timestamps, counts, badges, character counters, admin pills.

### Named Rules
**The Intention Rule.** Serif is reserved for what is being prayed and the names of things. Any control, label, count, or metadata is Fira Sans.

## Layout

A centered editorial column inside a 1440px container, inset by a 64px gutter that tightens to 24px at 60rem and 16px at 40rem. The wall page opens with an asymmetric 8fr/4fr header grid (title and subtitle left, candle and create button right) that collapses to a single column at 60rem, with the votive row turning horizontal. Prayer slips stack in one column with a 32px gap on the wall; the prerendered fallback grid is three columns, two at 68.75rem, one at 47.9375rem.

Vertical rhythm is the 2/4/8/12/16/24/40/64/96/144 scale. The wall content pads 64px top and 144px bottom; trust pages use the same envelope; the header rail is a fixed 68px; footer padding is 16px. Dialogs are max 680px wide (`--max-width-narrow`) and 90dvh tall, snapping to a full-width bottom sheet under 40rem. The auth threshold is a 5fr/6fr grid capped at 1120px with a 144px gap, the form capped at 480px.

Breakpoints: 25rem (small-phone logo), 40rem (phone), 48rem (header menu), 60rem (wall and auth collapse), 68.75rem (prerender grid), 1440px container. Content measure is 65ch for reading, 52ch for lead paragraphs, 46ch for the empty state.

## Elevation & Depth

The system is tonal and flat, not shadowed. Depth is conveyed by stepping the violet ground from Sanctuary Night to Raised Night to High Night, and by hairlines that separate without lifting. Cards carry `box-shadow: none`. Only two shadows exist: the raised shadow for dropdowns and toasts, and the modal shadow for dialogs. The modal is the only raised plane in the product.

### Shadow Vocabulary
- **Raised** (`0 8px 24px -12px oklch(8% 0.02 279 / 0.55)`): dropdown menus and toast notifications.
- **Modal** (`0 32px 64px -24px oklch(6% 0.02 279 / 0.7)`): the prayer detail modal, the new-request wizard, and the delete alert dialog.
- **Card** (`none`): every prayer slip, notice, review summary, and identity card at rest.

### Named Rules
**The One Raised Plane Rule.** Only the modal lifts. Everything else answers with a tonal step or a hairline; a new shadow is a new plane and must justify itself.

## Shapes

Restrained, nearly square geometry: 6px for cards, controls and inputs; 10px for dialogs and their mobile top corners; pills (999px) for chips, badges and status; circles (50%) for avatars, icon-only toggles and close buttons. Borders are always 1px hairlines, never heavy strokes; the only 2px line is the gold rail above the header and the active filter underline. No clipping, no decorative corner treatments, no radius above 10px except pills and circles.

## Components

### Buttons
- **Shape:** 6px radius (`--radius-control`), 40px min-height on chrome, 44px on touch, 1px transparent border, 14px Fira Sans at weight 500.
- **Primary:** Votive Gold fill with Ink on Gold text, `0 16px` padding. One filled primary per screen.
- **Secondary:** transparent fill, Hairline border, Warm Ivory text; hover steps to Raised Night with a Muted Stone border.
- **Quiet:** borderless transparent, Soft Ivory text; hover fills Raised Night.
- **Hover / Focus:** 220ms ease-out color and border transitions, a 1px press translate, and a 2px Focus Gold ring offset 2px.
- **Disabled:** 55% opacity, not-allowed cursor, no transform.

### Chips
- **Style:** quick-reply chips are 36px pills with a Hairline border, transparent fill, Soft Ivory 12px text; 44px on phones.
- **State:** hover fills High Night with a Muted Stone border; disabled drops to 55% opacity. Status badges reuse the pill with Warm Ivory text and a gold icon.

### Cards / Containers
- **Corner Style:** 6px when a corner is visible.
- **Background:** none at rest. A prayer slip is transparent with a top hairline; hover and focus-within lay Raised Night behind it via an inset pseudo-element.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** 1px Hairline top rule; an answered slip turns that rule Votive Gold.
- **Internal Padding:** 24px top, 40px bottom on the wall (24px on phones); dialogs use 24px with 40px horizontal padding inside the scroll area (16px on phones).

### Inputs / Fields
- **Style:** 6px radius, 1px Muted Stone border, Sanctuary Night fill, Warm Ivory text; 40px for single-line comment fields, 48px on auth pages, textareas 88–160px min-height.
- **Focus:** the border stays, a 2px Focus Gold outline is drawn inside (offset -3px), and the fill steps to Raised Night.
- **Error / Disabled:** errors use Ember Error text on a 12% error tint with a 42% error border; disabled fields drop to 55% opacity.

### Navigation
- **Style:** a sticky 68px sanctuary rail with a 2px Votive Gold top border and a 1px Hairline bottom border, paper fill, wordmark in Playfair at 1.44rem, controls at the right edge.
- **States:** icon toggles are transparent at rest, Raised Night with a Hairline border on hover/open. Under 48rem the actions become a full-width dropdown sheet with a paper overlay; the menu button is a 44px target.
- **Footer:** a slim trust rail: 1px hairline, paper fill, 14px soft-ivory links and a 12px muted note.

### Votive Candle (signature)
A 26–64px inline SVG: wax body in Candle Wax with a Hairline stroke, a wick in Soft Ivory, and a three-stop flame (Flame Ember → Flame Gold → Flame Core) whose outer and inner paths morph on 8s and 11s mirrored loops. It pauses when off-screen (160px root margin) and renders still under reduced motion. It is decorative (`aria-hidden`) and sits at the wall header, auth threshold, and new-request dialog title.

## Do's and Don'ts

### Do:
- **Do** keep gold rare: one filled gold primary per screen, gold otherwise in rules, icons, and active states (The One Flame Rule).
- **Do** draw structure with 1px Hairline rules and tonal steps of the night ground before reaching for a box or shadow (The Hairline Rule).
- **Do** set prayers, testimonies, and page titles in Playfair Display 500, and every control and label in Fira Sans (The Intention Rule).
- **Do** use the 6px radius for cards, controls, and inputs, 10px only for dialogs, and pills or circles for badges and avatars.
- **Do** cap reading measure at 65ch and lead paragraphs at 52ch.
- **Do** give touch controls 44px on coarse pointers, and keep every transition under the reduced-motion guard.
- **Do** prefer warm, legible motion in this web app: one entrance per container, a role-based stagger (never uniform), `ease-out`, a reduced-motion path, and never blocking interaction.
  Why: the owner asked for fluency and a warm welcome entrance. This is a preference for this product, not a universal rule.
  <!-- 2026-12-09: "I want to give the webpage fluency, smooth animations, a warm welcome entrance" -->
- **Do** step Raised Night for hover and High Night for pressed states instead of adding a shadow.

### Don't:
- **Don't** add a card shadow or a second raised plane; the modal is the only lifted surface (The One Raised Plane Rule).
- **Don't** set small text in Votive Gold on the night ground; keep the text ivory and gild the underline (The Gilded Underline Rule).
- **Don't** introduce a second accent hue; green and red are states only, never brand accents.
- **Don't** use pure black or pure white; the ground is violet-black and the ink is warm ivory.
- **Don't** use radii above 10px except for pills and circles, and never a heavy border.
- **Don't** put the display serif in buttons, tabs, chips, or metadata.
- **Don't** animate decoratively or leave an animation without a `prefers-reduced-motion` path.
- **Don't** add a "pending legal review" disclaimer to trust pages.
  Why: it reads as unfinished.
  <!-- 2026-12-09: "remove the texto pendiente de revision legal" · "looked unfinished" -->
- **Don't** hardcode a hex when a sanctuary token already names the value.
