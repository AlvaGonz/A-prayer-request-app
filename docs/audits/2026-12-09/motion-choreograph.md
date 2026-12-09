# Choreograph Review — Prayer Board

Date: 2026-12-09 · Scope: `prayer-board/src` · Read-only, source review, no render.
Motion setup: `LazyMotion domAnimation` + `MotionConfig reducedMotion="user"` (`src/main.jsx:28-39`).
Timing family: `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`, `--dur-micro/short/long: 120/220/420ms` (`src/styles/tokens.css:6-7`).

Four sequences reviewed, per the cap: wall lead entrance, comments panel, wizard steps, toast stack. The detail modal is excluded by the cap; its open/close is a single container + overlay pair and has no multi-element choreography of its own.

---

## Sequence 1 — Wall lead entrance

**Event:** first mount of `/` (`PrayerWallPage.jsx:179-297`).

**Inventory**
- Title `h1` → `PrayerWallPage.jsx:208`
- Intentions line + `TextLoop` → `PrayerWallPage.jsx:209-263`, `ui/text-loop.jsx:52-64`
- Subtitle row + pause/skip controls → `PrayerWallPage.jsx:264-284`
- Votive: candle + "New request" CTA → `PrayerWallPage.jsx:287-296`
- Candle flame idle loop → `AnimatedCandle.jsx:20-31, 56-90`

**Cast**
- **Lead:** title.
- **Support:** intentions line (reading order, shorter travel), subtitle row, CTA.
- **Decoration:** candle (fade only).
- **Static:** site header, filter tabs, feed.
- **Attention loop (separate event):** the 6s `TextLoop` word swap.

**Relationships**
- Title ↔ intentions: **Overlap**. Order carries reading meaning; a small step, not a full sequence.
- Intentions ↔ subtitle row: **Overlap**, same reason.
- Subtitle row ↔ CTA: **Together**. The action must not trail the prose; they are one beat.
- Candle ↔ CTA: **Together** in the votive container; the candle fades in place.
- `TextLoop` ↔ entrance: independent. First swap is at 6s, long after the entrance, so it does not fight it.

### Part 1 — Timeline (recommended)

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| Title | Lead | 0ms | 300ms | fade + 10px rise | reference |
| Intentions line | Support | 40ms | 260ms | fade + 6px rise | Overlaps title |
| Subtitle row | Support | 80ms | 220ms | fade + 4px rise | Overlaps intentions |
| New request CTA | Support | 80ms | 220ms | fade + 4px rise | Together with subtitle row |
| Candle | Decoration | 0ms | 200ms | fade only | Together with title |

Group ends at 300ms.

**Current:** `staggerChildren: 0.07`, `delayChildren: 0.04`, every item identical at 420ms, 12px rise + `blur(4px)` (`PrayerWallPage.jsx:182-194`). Starts 40/110/180/250ms, group ends at **670ms**. The CTA is the last thing to appear and is invisible-but-focusable for 250ms.

### Part 2 — What doesn't move, and why

- **Filter tabs and feed:** no entrance. Tabs are high-frequency UI; they only transition color over 220ms (`PrayerWallPage.css:186`), and the active underline switches instantly (`PrayerWallPage.css:199-207`). Tab content does not stagger.
- **Prayer cards:** virtualized rows appear with the scroll, no per-card stagger (`PrayerWallPage.jsx:374-423`). Correct for an infinite list.
- **`TextLoop` word swap:** stays on its 6s loop; it is an attention loop, not an entrance (`ui/text-loop.jsx:24-36`).
- **Candle flame:** ambient 8s/11s path loop, paused off-screen and still under reduced motion (`AnimatedCandle.jsx:20-31, 56-90`). Not an entrance.
- **Site header:** static.

### Part 3 — Feel check

- Scrub the first 300ms on a cold load: does a 10px rise read at display-title size, or is it invisible? On a 50px+ title, travel smaller than ~8px may be wasted.
- Tab through the page immediately on load: confirm the CTA is never focused while still at 0 opacity (the current 250ms delay allows this).
- Check the one-column layout (≤60rem, `PrayerWallPage.css:341-364`): the votive stacks under the intro, so the last beat lands far from the first and the wave may read as two separate events.
- Blur is doing most of the perceived "warmth". Removing it is the right call for paint cost, but compare the first 200ms before/after to be sure the entrance doesn't turn hard.

---

## Sequence 2 — Comments panel

**Event:** comment toggle open/close, and content arriving while open (`CommentSection.jsx:59-68, 169-286`; used in the card at `RequestDisplay.jsx:399-407`).

**Inventory**
- Outer section height + opacity → `CommentSection.jsx:171-179`
- Inner content (header, chips, form, list) → `CommentSection.jsx:180-283`
- Comments list scroll-to-latest → `CommentSection.jsx:78-87`

**Cast**
- **Lead:** the section's height. The gesture is the reveal.
- **Static (carried):** header, quick chips, textarea, submit button, comment items.
- **Support (separate event):** the list scroll when new comments arrive.

**Relationships**
- Height ↔ opacity: **Together** (same element, one entrance).
- Section ↔ inner content: **Carry**. The content rides the height; no child stagger. Correct as implemented.
- List scroll ↔ open: independent. It syncs to comment arrival, not to the reveal.

### Part 1 — Timeline (recommended)

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| Panel height | Lead | 0ms | clamp(150ms, panelHeight/2, 270ms) | height 0 → measured | Together with fade |
| Panel opacity | Lead | 0ms | 180ms | fade | Together with height |
| Inner content | Static | 0ms | — | carried by height | Carry |
| List scroll | Support | on data | native smooth | scrollTop → bottom | Syncs to comment arrival |
| Exit (height) | Lead | 0ms | 200ms | height → 0 | Shorter than entry |
| Exit (opacity) | Lead | 0ms | 150ms | fade | Together with exit height |

**Current:** one fixed 300ms `easeOut` for open and close, no distance scaling, no reduced-motion branch (`CommentSection.jsx:175-178`).

### Part 3 note

- The measured height retargets whenever the `ResizeObserver` sees new content (`CommentSection.jsx:59-68`). If comments load during the open animation, the panel grows a second time mid-flight. Freeze re-measurement for the first 300ms, or animate to `height: 'auto'` (Motion 12 supports it) and delete the observer and state entirely.
- Under `MotionConfig reducedMotion="user"` the height still animates: `height` is a style value, not a transform or layout animation. Add `useReducedMotion` and set the height instantly, keeping a 150ms fade.
- The list smooth-scrolls to the latest comment while the panel is still growing. Check whether the two read as one move or as a scroll inside a moving box.

### Part 2 — What doesn't move, and why

- **Header, quick chips, textarea, submit:** no motion. One entrance per container; the panel carries them.
- **Comment items:** no stagger. It is a high-frequency list that grows while open.
- **Submit spinner:** a state change, not choreography.
- **The card around it:** does not animate its own height; the section's height does the work.

---

## Sequence 3 — Wizard steps

**Event:** step change in `NewPrayerRequestForm` (`NewPrayerRequestForm.jsx:53-68, 260-399`; progress `:242-258`; footer `:401-433`).

**Inventory**
- Step content → `NewPrayerRequestForm.jsx:262-270`
- Progress chips → `NewPrayerRequestForm.jsx:244-253`, CSS `NewPrayerRequestForm.css:98-133`
- Footer buttons → `NewPrayerRequestForm.jsx:401-433`

**Cast**
- **Lead:** the entering step content.
- **Support:** the progress chip (secondary state).
- **Static:** footer, modal shell, modal header.

**Relationships**
- Exiting step ↔ entering step: **Sequence** (`mode="wait"`). Two rich states swap inside a container whose height changes; overlap would show both at once.
- Progress chip ↔ step: sync to the step change. Today it pops instantly at the click with no transition.

### Part 1 — Timeline (recommended)

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| Leaving step | Lead | 0ms | 120ms | x → ∓12, fade | Sequence, first |
| Entering step | Lead | 120ms | 200ms | x ±12 → 0, fade | Starts as the exit ends |
| Progress number | Support | 0ms | 120ms | color/bg/border crossfade | Lands as the enter starts |
| Footer | Static | — | — | persists | — |

Handoff: 320ms.

**Current:** exit 200ms `easeIn` + enter 300ms `easeOut` = **500ms** per step (`NewPrayerRequestForm.jsx:53-68`). Progress chips have no transition. `AnimatePresence` has no `initial={false}`, so on first open step 1 slides in while the modal itself is springing in: two entrances on the same container.

Direction is correct: forward exits left and enters from the right; back is mirrored (`custom` passed on both `AnimatePresence` and the child, `:261-264`).

### Part 2 — What doesn't move, and why

- **Footer (Cancel/Back/Next/Submit):** no motion. It persists across steps and must stay clickable during the swap.
- **Progress labels and status text:** text changes only.
- **Identity cards, review summary:** no stagger inside a step. The step is the unit.
- **Modal shell:** animates on open, not on step change.

### Part 3 — Feel check

- Scrub a Next click: does the 120/200 handoff read as one gesture, and is the 120ms exit still visible or just a blink?
- The modal height changes between step 1 (textarea), step 2 (cards) and step 3 (review). Decide whether the jump is acceptable or each step needs a min-height.
- Double-click Next: the second click can land during the exit and skip step 2's entrance entirely. Check that step 3 doesn't flash and that focus follows.

---

## Sequence 4 — Toast stack

**Event:** toast enqueue/dismiss (`ToastProvider.jsx:30-45`; Sonner 2.0.8 defaults in `node_modules/sonner/dist/styles.css`).

**Inventory**
- New toast entrance → `styles.css:161-163` (`sonner-fade-in 300ms`)
- Existing stack shift → `styles.css:89` (`transform 400ms`)
- Exit fade → `styles.css:594-595` (`sonner-fade-out 200ms`)
- Exit height → `styles.css:89` (`height 400ms`)
- Behind toasts → `styles.css:297-321` (non-interactive when collapsed)

**Cast**
- **Lead:** the new toast.
- **Support:** the existing stack, carried by one transform.
- **Support:** the height of a dismissed toast.

**Relationships**
- New toast ↔ stack: **Carry**. The stack moves as one; do not animate each toast separately.
- Fade/scale/slide on the new toast: **Together**, one object.
- Exit fade ↔ height collapse: **Together**, but currently mismatched (200ms vs 400ms).

### Part 1 — Timeline (recommended)

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| New toast | Lead | 0ms | 300ms | fade + scale .8→1 + rise 100%→0 | Together |
| Existing toasts | Support | 0ms | 300ms | translateY by gap | Carry |
| Dismissed toast | Lead | 0ms | 200ms fade, 250ms height | Together |

**Current:** entrance 300ms, stack 400ms, exit fade 200ms, height 400ms.

### Part 2 — What doesn't move, and why

- **Toast icon, title, close button:** no internal motion. One object.
- **Multiple toasts:** no stagger between them. Each is its own event; the stack carries the rest.
- **Behind toasts:** `pointer-events: none` while collapsed (`styles.css:321`), so they never block interaction.
- **No attention loop:** the duration (4s; infinite for errors/warnings) is the only timer.

### Part 3 — Feel check

- Record a burst of two toasts: does the 400ms stack shift read as settling after the 300ms entrance, or as the stack dragging behind the new toast?
- Dismiss the front toast: the fade ends at 200ms but the space collapses at 400ms, so an invisible toast holds the stack for 200ms. Watch the hole.

---

## Ranked changes

1. **Wall entrance: replace the uniform 4-item stagger with role beats, and drop the blur.** Title 0ms/300ms/10px; intentions 40ms/260ms/6px; subtitle row 80ms/220ms/4px; CTA 80ms/220ms/4px; candle 0ms/200ms fade only. Group 670ms → 300ms. Under reduced motion: all delays 0, 150ms fade. (`PrayerWallPage.jsx:182-194`)
2. **Wizard handoff: cut the queue and sync the chip.** Exit 200→120ms, enter 300→200ms (500→320ms); add `transition: background-color 120ms var(--ease-out), border-color 120ms, color 120ms` to `.step-number`; add `initial={false}` to `AnimatePresence` so the first open has one entrance, not two. (`NewPrayerRequestForm.jsx:53-68, 261`; `NewPrayerRequestForm.css:106-133`)
3. **Comments panel: scale the duration and respect reduced motion.** Open `clamp(150ms, panelHeight/2, 270ms)`, opacity 180ms, exit 200ms/150ms; `useReducedMotion` → opacity-only 150ms with height set instantly. (`CommentSection.jsx:171-179`)
4. **Toast stack: put entrance, shift and exit in one timing family.** Override `[data-sonner-toast] { transition: transform 300ms var(--ease-out), opacity 200ms, height 250ms; }` so the stack shift matches the 300ms entrance and the exit height matches the 200ms fade.
5. **Wall `TextLoop`: crossfade in place instead of `mode="wait"`.** The current swap leaves the line empty for ~600ms and reflows the sentence as the word changes width. Stack both spans in an inline grid and run exit 150ms / enter 200ms.
6. **Comments measurement: stop re-targeting mid-flight.** Either animate to `height: 'auto'` (Motion 12) and delete the `ResizeObserver` + `panelHeight` state, or ignore observer updates for the first 300ms after opening. (`CommentSection.jsx:59-68`)

**Implementation tools:** Motion variants for the wall (keep; express the role beats with a small `entrance(delay, distance, duration)` factory), Motion on the measured section for comments (keep, or switch to `height: 'auto'`), `AnimatePresence` + variants for the wizard (keep, numbers only), Sonner's own CSS for toasts (override, don't rebuild).
