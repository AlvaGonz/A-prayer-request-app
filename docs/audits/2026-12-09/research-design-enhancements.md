# Research: Design, Motion, State and Detail Enhancements for Prayer Board

Date: 2026-12-08
Scope: research only; no app or repo files modified.
Inputs: `impeccable-critique-2026-12-08.md`, `impeccable-audit-2026-12-08.md`, `critique-B-2026-12-08.md`, `DESIGN.md`, `PRODUCT.md`, and the current `prayer-board/src` tree.
Method: each external claim is traced to the document that owns it (W3C/WAI, MDN, web.dev, TanStack, Radix, Motion). Repo facts are cited as `file:line` because they have no public URL.

---

## 1. Conclusion

The app is already visually authored and motion-aware; the gaps that matter are about **telling people what happened** and **not losing what they wrote**. The highest-value additions are therefore not new decoration but three state systems: one spoken-status channel for loading/success/error, draft preservation with retry across failure and accidental close, and a reversible moderation path with one consistent destructive pattern. Immediately behind those sit the low-effort correctness fixes the audit already found: the pray button's accessible name must contain its visible count, the filter row must stop pretending to be ARIA tabs, standalone links need 24 px targets and the app needs a skip link, small gold text in the light theme must clear 4.5:1, and JS-driven motion must honour `prefers-reduced-motion` the way the CSS already does. None of this requires a new dependency: Radix (already installed) covers dialog/alert-dialog/toast semantics, TanStack already returns the variables needed to restore a failed draft, and Motion's `MotionConfig reducedMotion="user"` covers the Framer animations. Delight should stay quiet and optional: at most a reduced-motion-guarded crossfade on filter changes, never confetti or parallax.

---

## 2. Ranked additions

Ranked by user harm × frequency × effort. "Fits" = consistent with the reverent sanctuary character in `DESIGN.md` / `PRODUCT.md`.

| # | Addition | User problem it solves | Source URL | Impact | Effort | Character fit |
|---|----------|------------------------|------------|--------|--------|---------------|
| 1 | Spoken outcome + busy state (live regions, `aria-busy`, `role=status` vs `alert`) | Posting, loading, auth errors and filter changes are silent to screen readers; toasts double-announce | https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html | High | M | Fits |
| 2 | Preserve drafts on failure and accidental close | The most costly input (a prayer or comment) is destroyed exactly when the network or a stray Esc fails | https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates | High | M | Fits |
| 3 | Undo for moderation + one destructive pattern | Hide/archive/delete act immediately with no undo and no restore view; only delete gets a good dialog | https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html | High | M | Fits |
| 4 | Names and labels that match the visible UI | Voice users cannot say "Ora 3"; guest name/comment fields are placeholder-only; identity choice is unannounced | https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html | High | S–M | Fits |
| 5 | Honest filter semantics (drop tab roles or implement full tabs) | `role=tab` promises arrow keys, `aria-controls` and a tabpanel that do not exist | https://www.w3.org/WAI/ARIA/apg/patterns/tabs/ | High | S | Fits |
| 6 | 24 px targets, skip link, focus return/visibility | 19 px-tall links are hard to tap; keyboard users tab through the whole header; focus can be scrolled away or hidden | https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html | High | S | Fits |
| 7 | Reduced-motion coverage for JS motion | Framer springs, smooth `scrollIntoView`, ripples and future view transitions ignore the OS setting even though CSS respects it | https://motion.dev/docs/react-accessibility | Med–High | S | Fits |
| 8 | Light-theme gold text token | Small gold text on paper is 3.35:1 (measured in Assessment A, F1), below the 4.5:1 text minimum | https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html | High (light theme) | S | Fits |
| 9 | Toast hygiene (single announcement, pause, persistent errors, cap stack) | `aria-live="polite"` + `role="alert"` conflicts; errors vanish after 4 s; toasts stack | https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions | Med | S | Fits |
| 10 | Comment scroll containment | Opening comments scrolls the prayer card out of view | https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollIntoView | Med | S | Fits |
| 11 | Offline / retry state | A failed request looks like a dead end; the PWA can read cached requests but says nothing about being offline | https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine | Med | M | Fits |
| 12 | Count stability (`tabular-nums` + reserved width) | The prayer count widens the button and shifts the row as it changes | https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric | Low–Med | XS | Fits |
| 13 | Font delivery for LCP | LCP 4.1 s; render-blocking font CSS (899 ms) | https://web.dev/articles/font-best-practices | Med | M | Neutral (performance) |
| 14 | Empty states with the right copy and a CTA | Answered filter shows wrong/no guidance; dead end | local: `PRODUCT.md` (success = feeling accompanied) | Low–Med | XS | Fits |
| 15 | Optional view-transition crossfade on filter change | The feed swaps abruptly | https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using | Low | M | Fits (quiet crossfade only) |
| 16 | Tooltips on icon-only actions (never the sole name) | Icon actions are mysterious to sighted users | https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html | Low | S | Fits |

---

## 3. High-impact additions in detail

### 3.1 One spoken channel for outcomes and loading

**Evidence.**
- WCAG 4.1.3 requires status messages to be programmatically determinable through role or properties, so assistive technology can present them without focus: https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html
- MDN: `role=status` has an implicit polite live region, `role=alert` an implicit assertive one; assertive should be reserved for time-sensitive/critical messages; live regions should exist in the initial markup and be updated later; adding both `aria-live` and `role="alert"` causes double-speaking in VoiceOver on iOS: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
- MDN `aria-busy`: mark an element `aria-busy="true"` while it is being modified so AT can wait before announcing, then set it to `false`: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-busy
- Current app: `ToastContainer.jsx:8` sets `aria-live="polite"` on the container while each toast is `role="alert"` (`:21`); skeletons are `aria-hidden` with no text alternative (Assessment A, F8/F9); `handleNewRequest` only invalidates the query and shows no success message (`PrayerWallPage.jsx:102-104`).

**Technique (no new dependency).**
1. Add one persistent, visually hidden `role="status"` element (and one `role="alert"` element for errors) at the app root. Write plain text into it: "Petición publicada", "Comentario enviado", "Ora 12". Make the visual toast `aria-hidden="true"`, so the message is announced exactly once.
2. Mark the feed `aria-busy={loading}` and add a visually hidden "Cargando peticiones" text while loading; leave the skeleton visuals `aria-hidden`.
3. On submit, keep the button's visible label ("Enviando…") and set `aria-busy` on the form/button; clear only when the mutation settles.
4. Errors (429, network, auth) go into the alert region and stay until dismissed or the next edit. Success goes into the status region and can auto-clear.
5. Do not announce every keystroke: the character counter (`NewPrayerRequestForm.jsx:268`) is `aria-live="polite"` and updates on every key. Remove the live region and link the counter with `aria-describedby`; announce only the threshold ("límite alcanzado") as a status.

**Verify.**
- VoiceOver + Safari and NVDA + Firefox: post a request → exactly one confirmation, no "Alert" prefix on success; submit a 429 → one error, still present after 10 s.
- Filter switch → "Cargando" announced once; no skeleton text read.
- No focus is moved to a toast; Esc still dismisses the toast.

---

### 3.2 Drafts survive failure and close

**Evidence.**
- TanStack Query: mutation `variables` are **not cleared** when the mutation errors, so the submitted text can still be shown with a retry button; `onMutate` can return context that `onError` uses to roll back: https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates
- Radix Dialog Content exposes `onEscapeKeyDown`, `onPointerDownOutside` and `onInteractOutside`, which is where a dirty-close guard belongs: https://www.radix-ui.com/primitives/docs/components/dialog
- Current app: the comment form calls `reset()` **before** awaiting the request (`CommentSection.jsx:65-72`), and the wizard's `handleClose` calls `reset()` on every Esc/backdrop/close-button path (`NewPrayerRequestForm.jsx:141-146`, `:170`).

**Technique (no new dependency).**
- Comment: clear the textarea only after `mutateAsync` resolves. On error, restore the exact text and focus the textarea; the optimistic comment already has an `isPending` mark (`CommentItem.jsx:32,45-47`), so keep it visible with a retry affordance instead of silently dropping it.
- Wizard: derive `isDirty` from react-hook-form; when dirty, `e.preventDefault()` in `onEscapeKeyDown` and `onInteractOutside` and show a small discard confirmation (Radix AlertDialog, already installed) or autosave `{ step, body, isAnonymous }` to `sessionStorage` and restore on reopen.
- Only call `reset()` after a successful submit or an explicit discard.

**Verify.**
- DevTools → Offline, send a comment → text is still in the field with focus and a retry; go online → retry succeeds and the optimistic entry reconciles.
- Type a prayer, press Esc, click the backdrop, press the close button → each path either preserves the draft or asks first. Repeat with keyboard only.

---

### 3.3 Reversible moderation and one destructive pattern

**Evidence.**
- WCAG 3.3.4: when a page deletes user-controllable data, it must be reversible, checked, or confirmed; sufficient techniques for deletion are G99 (recover deleted information) and G168 (confirmation): https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html
- Radix AlertDialog is the interrupt-and-respond pattern: modal, focus-trapped, with Title/Description and visually distinguished Cancel/Action: https://www.radix-ui.com/primitives/docs/components/alert-dialog
- Radix Toast supports an `Action` with `altText`, a longer `duration` for foreground toasts, and pauses closing on hover, focus and window blur: https://www.radix-ui.com/primitives/docs/components/toast
- Current app: hide/archive fire immediately with no undo or restore view; only delete uses AlertDialog (Assessment A, F11; `RequestDisplay.jsx:301-365`).

**Technique (no new dependency).**
- Hide/archive (reversible): optimistic mutation + toast "Petición oculta · Deshacer" with a 7–10 s window; Undo re-applies the previous status. Keep a moderator view of hidden/archived items with a Restore action so the toast is not the only recovery.
- Delete (harder to reverse): AlertDialog confirmation naming the request, then, because the API soft-deletes (`isDeleted` in the data model), a toast with Undo if a restore endpoint exists.
- Use the same AlertDialog for comment deletion instead of `window.confirm` (`CommentSection.jsx:120-129`), and keep `window.confirm` nowhere.
- Do not use AlertDialog for routine, reversible actions; Radix positions it as an interrupt that expects a response.

**Verify.**
- Hide → Undo before expiry restores the slip and the count; after expiry the slip is absent from the wall but present in the moderator view with Restore.
- Keyboard: toast action is reachable (Radix viewport hotkey is F8 by default), AlertDialog traps focus and returns it to the trigger.
- Screen reader hears the toast once and can ignore it without losing the action.

---

### 3.4 Accessible names and visible labels

**Evidence.**
- WCAG 2.5.3: the accessible name must contain the visible label text; the Understanding doc explicitly says placeholder text is not an appropriate label and that `aria-label` should be avoided when a visible label exists: https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html
- WCAG 3.3.2: labels or instructions are required for user input: https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html
- APG Radio Group: `radiogroup` + `radio` + `aria-checked`, group label, arrow-key interaction: https://www.w3.org/WAI/ARIA/apg/patterns/radio/
- Current app: `RipplePrayedButton.jsx:52` sets `aria-label` that omits the visible count at `:62`; guest name and comment textarea are placeholder-only (`CommentSection.jsx:175-207`); identity cards are plain buttons with no selected state (`NewPrayerRequestForm.jsx:287-309`).

**Technique (no new dependency).**
- Pray control: put the number in the name exactly as shown, e.g. `aria-label="Ora por esta petición, 3 oraciones"` / `"Ya oraste, 3 oraciones"` (or use `aria-labelledby` on a visible label + count). Keep the count in the DOM; do not just `aria-hidden` it.
- Guest name and comment field: real `<label>` (may be visually hidden) plus `aria-describedby` for limits. The send icon already has an `aria-label`.
- Identity step: use native radio inputs (visually styled) or `role="radiogroup"` with `role="radio"` and `aria-checked`; the APG pattern defines both the roles and the arrow-key behavior.
- Icon-only buttons: every one needs a name; a tooltip is an addition, not the name (see 5).

**Verify.**
- Voice control (Windows Voice Access / macOS Voice Control): saying the visible label of the pray button activates it at 3 and at 10 prayers.
- Screen reader: the guest field announces a name, not just a placeholder; arrow keys move the identity selection and the choice is spoken.
- Axe "label" may pass placeholder-only inputs; check 3.3.2 manually because automated rules are a subset of the criterion.

---

### 3.5 Filter semantics: full tabs or plain toggles

**Evidence.**
- APG Tabs requires a `tablist` of `tab`s, each with `aria-controls` pointing to a `tabpanel`, the panel labelled by its tab, roving focus and arrow/Home/End keys: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
- Radix Tabs implements the APG pattern including keyboard navigation: https://www.radix-ui.com/primitives/docs/components/tabs
- Current app: `PrayerWallPage.jsx:220-237` sets `role="tablist"`, `role="tab"`, `aria-selected` but renders no `tabpanel`, no `aria-controls`, and has no arrow-key handling.

**Technique (no new dependency for the small option).**
- Option A, smallest and recommended: remove `tablist`/`tab`/`aria-selected`; render two buttons with `aria-pressed` inside a labelled group ("Filtrar peticiones") or a fieldset. The feed below is not a tabpanel; it is the same feed filtered.
- Option B: if the two views are genuinely separate panels, use Radix Tabs with `Tabs.Content` wrapping each list; then `aria-controls`, `aria-labelledby` and arrow keys come from the primitive.
- Do not keep the half pattern: a tab that owns no panel is worse than a plain button because it promises behavior that never arrives.

**Verify.**
- Keyboard: with toggles, Tab moves between the two buttons and Space toggles; with tabs, arrow keys move focus and activate, and Tab moves into the active panel.
- Screen reader: "toggle button, pressed" vs "tab, selected" is announced honestly, and `aria-controls` resolves when tabs are used.

---

### 3.6 Target size, skip link, and focus

**Evidence.**
- WCAG 2.5.8 (AA): pointer targets are at least 24×24 CSS px, or spaced so 24 px circles do not intersect; the inline-text exception covers links inside sentences: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- WCAG 2.4.1 bypass blocks, with G1 as the skip-link technique: https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html
- WCAG 2.4.11: a sticky header can fully hide a focused item; C43 uses `scroll-padding` to un-obscure content: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
- `scrollIntoView()` scrolls every ancestor container by default (`container: "all"`), which is why opening comments can scroll the card away: https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollIntoView
- Current app: `base.css:4` already sets `scroll-padding-top`, which is good; no skip link exists; standalone auth/footer links measured 234×19 px (Audit, P2).

**Technique (no new dependency).**
- Add a skip link as the first focusable element: visually hidden until focus, then `href="#main"`; give `<main id="main" tabIndex="-1">`.
- Standalone links get `min-height: 24px` via padding-block (44 px on coarse pointers, matching `DESIGN.md`); inline links in sentences stay untouched.
- Comment section: when it closes while focus is inside, return focus to the toggle. When it opens, keep focus on the toggle and scroll the section into view with `{ block: 'nearest', container: 'nearest' }` rather than scrolling the page to the end sentinel.
- Keep the existing focus-visible ring; do not remove outlines for aesthetics.

**Verify.**
- Press Tab at the top: the skip link appears first; Enter lands on main.
- Measure each standalone link's bounding box at 320 px width; ≥24 px high.
- Open comments with the keyboard, close with Esc → `document.activeElement` is the toggle; the card remains in view.
- At 400% zoom, tab through the page and confirm nothing focused is fully behind the sticky header.

---

### 3.7 Reduced motion for JS-driven motion

**Evidence.**
- Motion docs: `MotionConfig reducedMotion="user"` disables transform and layout animations for all motion components while preserving opacity/backgroundColor fades; `useReducedMotion` covers bespoke cases: https://motion.dev/docs/react-accessibility
- MDN: `prefers-reduced-motion` detects the OS setting for minimizing non-essential motion: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- web.dev: JS animations must listen to `matchMedia('(prefers-reduced-motion: reduce)')` themselves and handle changes, unlike CSS: https://web.dev/articles/prefers-reduced-motion
- WCAG 2.3.3 (AAA): interaction-triggered motion must be disableable: https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html
- Current app: `base.css:26` guards CSS animations and transitions, but not Framer Motion springs (`PrayerDetailModal.jsx`, `ToastContainer.jsx`, `NewPrayerRequestForm.jsx`) nor the JS smooth scroll in `CommentSection.jsx:55`.

**Technique (no new dependency).**
- Wrap the app once in `<MotionConfig reducedMotion="user">`. Keep opacity fades, remove x/y/scale/height springs under reduced motion.
- For imperative scrolling, check `window.matchMedia('(prefers-reduced-motion: reduce)').matches` and pass `behavior: 'instant'`.
- For view transitions (if added), add an explicit guard: `@media (prefers-reduced-motion: reduce) { ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; } }`. The existing `*` guard in `base.css` matches elements and `::before/::after`, not the view-transition pseudo-elements described by MDN.
- Ripple: under reduced motion, replace the scaling ripple with a brief background tint (no scale).

**Verify.**
- Enable reduced motion (Windows 11: Settings → Accessibility → Visual effects → Animation effects; MDN lists the OS paths), then open the modal, a toast, a wizard step and the comments: only opacity changes remain; smooth scroll is instant.
- Change the OS setting while the app is open and repeat (matchMedia change listener).
- CSS media emulation in DevTools is not sufficient for JS paths; test the real OS setting at least once.

---

### 3.8 Light-theme gold text

**Evidence.**
- WCAG 1.4.3: 4.5:1 for normal text, 3:1 only for large text (≥24 px regular or ≥18.66 px bold): https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- `DESIGN.md` already states the Gilded Underline Rule: small gold type must never have to carry a contrast it cannot; keep text ivory and gild the rule beneath.
- `tokens.css:58` sets light `--color-accent: oklch(62% 0.12 78)`; Assessment A F1 measures 3.35:1 on paper and 3.06:1 on paper-2. The intention text is 1.2 rem (19.2 px) at weight 500 (`DESIGN.md` typography), so the large-text 3:1 exception does not apply.

**Technique (one token split, no dependency).**
- Keep `--color-accent` for fills, rules and icons. Add `--color-accent-text` used only for small gold text: in light, reuse the already-darker `--color-link` (oklch(47% 0.11 72)) or darken until the measured ratio is ≥4.5:1 against both paper and paper-2; in dark, the current gold (9.58:1 per F1).
- Apply to `.wall-intentions`, `.trust-eyebrow`, and any other small gold text. Alternatively, follow the Gilded Underline Rule literally: ink text, gold underline.
- Do not "fix" it by making the text bigger; that changes the hierarchy to satisfy a contrast rule.

**Verify.**
- Recompute contrast with the WCAG relative-luminance formula for every text/background pair in both themes (target 4.5:1 normal, 3:1 large).
- Axe color-contrast on the light theme, plus a screenshot at 200% zoom.

---

## 4. Accessibility-required vs optional delight

### Required to meet the product's WCAG 2.2 AA target (`PRODUCT.md`)
- Spoken status messages and busy state (4.1.3) — item 1.
- Names that contain visible labels, and real labels (2.5.3, 3.3.2, 4.1.2) — item 4.
- Honest widget semantics for the filter (4.1.2 / APG) — item 5.
- 24 px pointer targets (2.5.8), skip mechanism (2.4.1), focus not obscured (2.4.11) — item 6.
- Text contrast 4.5:1 in both themes (1.4.3) — item 8.
- Reversible or confirmed deletion (3.3.4) — item 3.
- Tooltip content, if added, must be dismissible, hoverable and persistent (1.4.13).

### Required by the product's own commitments (not WCAG AA)
- Reduced-motion coverage for JS animation. WCAG 2.3.3 is AAA, but `PRODUCT.md` lists reduced motion as a principle and `DESIGN.md` says no animation may lack a `prefers-reduced-motion` path.
- Bilingual parity of every new message (EN/ES) per `PRODUCT.md`.

### Optional delight (keep it quiet)
- A reduced-motion-guarded view-transition crossfade on filter change (item 15).
- Count stability with `tabular-nums` and reserved width (item 12) — this is a detail, not delight, but it is cheap.
- A one-shot gold hairline settle when a request becomes answered; no confetti.
- A toast "Undo" that slides away gently rather than snapping (opacity/translate only).

---

## 5. What NOT to add

| Pattern | Why | Source |
|---|---|---|
| Height/layout animations for the comment section or list reordering | Layout-triggering properties reflow the page; CLS guidance says use `transform` instead of changing height/width | https://web.dev/articles/animations-guide · https://web.dev/articles/cls |
| Confetti, particle bursts, bouncing springs on pray/answered | Unnecessary interaction animation; vestibular harm; breaks the reverent tone | https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html · `DESIGN.md` |
| Parallax, scroll-jacking, autoplaying background video | Classic motion-sickness triggers; must be optional or absent | https://web.dev/articles/prefers-reduced-motion |
| `will-change` on every animated element | Forces layers and costs memory; the browser usually chooses better | https://web.dev/articles/animations-guide |
| Tooltips as the only label, or `title` as the accessible name | Hover content must be dismissible/hoverable/persistent; labels are required independently | https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html · https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html |
| Keeping `role=tablist`/`role=tab` without tabpanels | Violates the APG ownership model and misleads AT | https://www.w3.org/WAI/ARIA/apg/patterns/tabs/ |
| A toast for every tap, or stacked assertive alerts | Live regions get chatty and interrupt; `role=alert` is assertive by default | https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions |
| AlertDialog for every reversible action | Alert dialogs are interrupts; undo is lighter for reversible actions | https://www.radix-ui.com/primitives/docs/components/alert-dialog |
| A second accent hue, card shadows, glassmorphism on more surfaces | Breaks the One Flame / One Raised Plane rules | `DESIGN.md` |

---

## 6. Open questions for the owner

1. **Filter model:** Are "pending" and "answered" two panels of one view (real tabs) or two filters of one feed (toggle buttons)? The answer decides between the small fix and Radix Tabs.
2. **Light theme status:** Is the light theme a first-class theme or a preview? That decides whether to invest in a separate text-accent token or to retire small gold text there entirely.
3. **Undo window and moderator view:** How long should undo live (7 s? 10 s?), and should hidden/archived requests be visible to moderators with a Restore action?
4. **Draft persistence and privacy:** Is it acceptable to store prayer text in `sessionStorage` (or `localStorage`) to survive reloads? Sensitive disclosures are common, so the storage lifetime and a "clear draft" affordance need an explicit decision.
5. **Motion override:** Is the OS `prefers-reduced-motion` setting enough, or should the app offer its own motion toggle for users who cannot change the OS setting?
6. **View Transitions:** Is a Chrome-only enhancement acceptable with an instant fallback, or should the app avoid cross-browser differences and use opacity/transform only?
7. **Candle behavior:** Should the flame also pause when the tab is hidden and/or offer a pause control, given that it runs indefinitely? (The intention carousel already has a pause button.)
8. **Answered moment:** Should marking a request answered produce a celebratory state at all, or is a single gold rule change the right amount of ceremony?
9. **Guest name persistence:** Should a guest's name survive sessions (convenience) or reset (pseudonymity)?
