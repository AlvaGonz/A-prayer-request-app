# Gestures review — Prayer Board (2026-12-09)

Scope: `prayer-board/src` (React 19, plain CSS, Framer Motion 12 with LazyMotion `domAnimation`, `MotionConfig reducedMotion="user"`).
Read-only review. No repo files changed.
No preview was launched: there is no gesture code to observe at runtime; every finding below is verifiable from source.

## Verdict in one line

**The app has no custom gestures.** There is no drag, swipe, hold, snap, sheet drag, pull-to-refresh or long-press anywhere in `src`. The only gesture the user can perform is the one Sonner ships on toasts (swipe-to-dismiss). Track/release, 1:1, rubber-banding, velocity handoff and interruptibility therefore have nothing to fail on today. The open questions are touch hygiene (hit targets, reduced motion) and the fact that the mobile sheets *look* draggable but are not.

## Inventory

| # | Interaction | Where | Kind | Gesture? |
|---|---|---|---|---|
| 1 | Toast swipe-to-dismiss | `context/ToastProvider.jsx:30-45` (Sonner defaults) | Library gesture | Yes |
| 2 | Native scroll inside modal / comments / wizard | `styles/base.css:7` (`overscroll-behavior: contain`) | Native direct manipulation | Native only |
| 3 | Page scroll / pull-to-refresh | `styles/base.css:4` (`html { overscroll-behavior: none }`) | Native | Pull-to-refresh intentionally disabled |
| 4 | Mobile detail sheet enter/exit | `components/PrayerDetailModal.jsx:55-58`, `PrayerDetailModal.css:184-195` | Animated dialog (Radix) | **No** drag-to-dismiss |
| 5 | Mobile new-request sheet + step slide | `components/NewPrayerRequestForm.jsx:14-51, 53-68` | Animated dialog (Radix) | **No** drag / swipe |
| 6 | Comment panel expand/collapse | `components/CommentSection.jsx:171-178` | Height animation, button toggle | No |
| 7 | Language menu | `components/ui/theme.jsx:149-199` | Click popover | No |
| 8 | Ripple press feedback | `components/ui/RippleButton.jsx:34-59`, `RippleButton.css:75-81` | Click-triggered animation | No (fires on click, not hold) |
| 9 | Text-loop hover pause | `components/ui/text-loop.jsx:47-48` | Hover | No |
| 10 | Long-press / hold-to-confirm | — | — | None (no hold handlers in `src`) |

No gesture libraries installed: no Vaul, no Base UI (`prayer-board/package.json:18-44`).

## Per-interaction verdicts

### 1. Sonner toast swipe-to-dismiss — KEEP
Sonner owns the whole gesture: 1:1 tracking, rubber-band, velocity-aware dismissal, interruptible spring. The app only configures `position="bottom-center"` (`ToastProvider.jsx:32`), safe-area offsets (`:35-36`) and infinite duration for errors/warnings (`:17`), none of which breaks the gesture. Spatial consistency holds: toasts enter from the bottom edge, and Sonner dismisses in the direction the user swipes.
Do not hand-roll anything around it.

### 2. Native scroll inside scroll containers — KEEP
`overscroll-behavior: contain` on `.comments-list`, `.wizard-step-content`, `.modal-scroll-area`, `.alert-dialog-content` (`base.css:7`) is exactly right: a finger scrolling the comments list cannot chain into the page behind the sheet. `touch-action: manipulation` on buttons/links (`base.css:5`) removes the double-tap-zoom delay, and there is no drag axis that would need `pan-x`/`pan-y`.

### 3. Native pull-to-refresh — KEEP (absent by design)
`html { overscroll-behavior: none }` (`base.css:4`) disables Android Chrome pull-to-refresh. The wall uses query-driven loading instead. Nothing to fix; do not add pull-to-refresh without a documented need.

### 4. Mobile detail sheet without drag-to-dismiss — KEEP, do not hand-roll later
The mobile modal enters as a bottom sheet (`PrayerDetailModal.jsx:55-57`: `initial y:'100%'`, `PrayerDetailModal.css:184-195`: bottom-anchored, `border-radius: 10px 10px 0 0`, `max-height: 94dvh`) and dismisses only via the X button, backdrop tap or Escape (Radix Dialog behavior). A user who has used any native app will try to drag it down.
This is a real affordance gap, but there is **no documented user problem** in this repo justifying a new gesture, so the decision is: keep as-is, add nothing. If it is ever requested, "build it with a library": use Base UI Drawer (`@base-ui/react/drawer`) or keep the existing Radix + add Vaul for the sheet; do not hand-roll momentum, focus trap and velocity dismissal.

### 5. Wizard sheet / step transitions — KEEP
Steps slide horizontally (`NewPrayerRequestForm.jsx:53-68`) but are driven only by Prev/Next buttons; there is no swipe, so no gesture promise is broken. The slide is a directional cue, not direct manipulation. Adding swipe-between-steps is new scope with no documented problem; skip.

### 6. Comment panel — KEEP
Height-animated section (`CommentSection.jsx:171-178`) toggled by a button. No drag handle is shown, so no gesture is implied. Its height is measured and driven by one source of truth (`panelHeight`, `:59-68`), which is the correct pattern.

### 7. Language menu — KEEP
Click popover with keyboard support (`theme.jsx:43-75`). No gesture surface.

### 8. Ripple press feedback — KEEP with two small fixes
It fires on `click`, not on press, so it has no track phase to violate. Two defects:
- **Keyboard activation ripples from the top-left corner.** `RippleButton.jsx:39-40` uses `event.clientX/clientY`; keyboard-triggered clicks report `0,0`. Fix: center the ripple when `event.detail === 0`:
  ```js
  const x = event.detail === 0 ? rect.width / 2 - size / 2 : event.clientX - rect.left - size / 2;
  const y = event.detail === 0 ? rect.height / 2 - size / 2 : event.clientY - rect.top - size / 2;
  ```
- **Reduced motion not honored.** The ripple is a 600ms CSS keyframe (`RippleButton.css:79`); `MotionConfig reducedMotion="user"` (`main.jsx:28`) only covers Framer Motion. Fix:
  ```css
  @media (prefers-reduced-motion: reduce) {
    .ripple-button-ripples { display: none; }
  }
  ```

### 9. Text-loop hover pause — KEEP (one touch note)
`onPointerEnter/onPointerLeave` (`text-loop.jsx:47-48`) fires a phantom hover on tap on touch devices and can leave the loop paused after a tap. Low severity. If touched, gate with `matchMedia('(hover: hover)')` or use CSS `:hover` under `@media (hover: hover)`.

### 10. Hold gestures — NONE
No long-press or hold-to-confirm handlers exist, so the hold asymmetry rule (linear during hold, fast ease-out cancel) has nothing to apply to. If one is added later (e.g. hold-to-delete a comment), follow that rule.

## Touch checklist findings

1. **`modal-close-btn` is 36×36** (`PrayerDetailModal.css:86-91`) — below 44×44. Fix without growing the layout:
   ```css
   .modal-close-btn { position: relative; }
   .modal-close-btn::before { content: ''; position: absolute; inset: -4px; border-radius: 50%; }
   ```
2. **Comment quick-reply chips are 36px tall** (`CommentSection.css:84-85`) — below 44. Fix: `min-height: 44px` (globally, or under `@media (pointer: coarse)`).
3. **Language trigger is 40px tall** (`theme.css:6-11`) — below 44. Fix under coarse pointers: `@media (pointer: coarse) { .language-theme-trigger { min-height: 44px; } }`.
4. **Hover gating is already done well** across the app (40 `@media (hover: hover)` blocks in `src`), so no phantom-hover cleanup is needed beyond the text-loop note above.
5. **`RippleButton` already bumps to `min-height: 44px` on coarse pointers** (`RippleButton.css:83-87`) — the pattern to copy for the chips and language trigger.

## Reduced motion
- Gesture-adjacent motion: none to reduce (no gestures).
- Decorative press feedback: the ripple keyframe ignores `prefers-reduced-motion` (see fix above).
- Sheet enter/exit animations are Framer Motion and covered by `MotionConfig reducedMotion="user"` (`main.jsx:28`) for transform animations.

## What I could not verify without a real phone
- Sonner swipe feel: velocity threshold, rubber-band and stacking with several toasts on a 120Hz touch screen.
- Whether the 36px chips are actually uncomfortable to tap (thumb accuracy varies; the 44px rule is the safe floor).
- iOS Safari behavior of `overscroll-behavior: contain` inside the sheets (rubber-banding at the extremes).
- Whether the ~6dvh backdrop strip above a 94dvh sheet is tappable on small phones, i.e. how reachable sheet dismissal really is today.
- Whether users instinctively try to drag the sheets down (this is what would justify adding Base UI Drawer later).
