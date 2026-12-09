# Impeccable Critique — Prayer Board

Method: dual-agent (A: general subagent · B: general subagent)
Target: `prayer-board/src` (Operate surface, web)
Date: 2026-12-08
Evidence: `impeccable-shots` (16 renders, 390/768/1440/1920, dark + light), local Lighthouse, detector scans, source read.

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | Loading silent to AT; no post success; auth errors not announced |
| 2 | Match System / Real World | 3 | Trust pages Spanish-only; raw role enum; answered empty copy |
| 3 | User Control and Freedom | 3 | Wizard discards drafts; hide/archive with no undo; no header on auth |
| 4 | Consistency and Standards | 2 | Light gold contrast; missing i18n key; placeholder labels; tab roles without behavior |
| 5 | Error Prevention | 3 | Testimony called optional but required |
| 6 | Recognition Rather Than Recall | 3 | Guest name retyped per card; intention not browsable |
| 7 | Flexibility and Efficiency | 2 | No skip link; no moderator queue |
| 8 | Aesthetic and Minimalist Design | 3 | Intention carousel asks without offering choice |
| 9 | Error Recovery | 2 | Comment draft lost; raw API message; wrong share/shared error |
| 10 | Help and Documentation | 2 | Trust docs footer-only, no contextual help |
| **Total** | | **26/40** | **Good** |

## Design Specificity Verdict

**Specific.** The votive candle, the intention line drawn from Christian prayer practice, the answered-with-testimony lifecycle, the Spanish-first document with an English locale, and the shared request display are product-specific. The generic scaffolding (sticky header, filter row, card grid, wizard) is ordinary furniture, not the identity.

**Deterministic scan:** 0 findings on the wall at 390×844 and 1440×900, 0 on `/login`; 1 on `/about` (`kicker-above-heading`, `.trust-eyebrow`). The source scan returned 0, so it misses rendered-page rules.

## Overall Impression

A genuinely authored, reverent prayer wall with a strong shared component and a complete one-tap prayer interaction. The weakest areas are localization/accessibility details, lost drafts and comments on failure, and a moderator surface that offers power without safety.

## What's Working

1. One request display for wall and share link, with capabilities as adapters.
2. The prayer response is a complete interaction: optimistic count, rollback, persistence, `aria-pressed`, shared cache write, no account required.
3. A restrained coherent visual language: oklch tokens, one accent, Playfair/Fira, a votive that pauses off-screen and under reduced motion; EN/ES dictionaries at exact parity (225 keys).

## Priority Issues

### [F1 · P2] Light-theme gold text fails AA
- **Where:** `src/styles/tokens.css:58` (`--color-accent` light) used by `.wall-intentions` (`PrayerWallPage.css:41-52`) and `.trust-eyebrow`.
- **Why:** 3.35:1 on paper, 3.06:1 on paper-2; dark theme is 9.58:1.
- **Fix:** a text-only light accent at ≥4.5:1; keep the 62% gold for borders/fills.
- **Command:** `/impeccable polish`

### [F7, F10 · P2] Drafts are destroyed on failure or accidental close
- **Where:** `CommentSection.jsx:65-72` clears before the send resolves; `NewPrayerRequestForm.jsx:141-146,170` resets on Esc/backdrop.
- **Why:** the most emotionally costly input is lost exactly when the user needs it.
- **Fix:** clear on success only; restore and focus on failure; confirm discard or autosave a draft.
- **Command:** `/impeccable harden`

### [F11 · P2] Moderation acts without safety
- **Where:** `RequestDisplay.jsx:301-365`; hide/archive fire immediately, no undo, no restore view; only delete is confirmed.
- **Fix:** confirm or undo toast; a moderator view including hidden/archived; same dialog for comment delete.
- **Command:** `/impeccable harden`

### [F2, F3, F4, F14 · P2] Localization and accessibility fragmentation
- **Where:** missing `comments.hide/show` keys (`RippleCommentButton.jsx:26`); unlabeled guest name and comment textarea (`CommentSection.jsx:175-207`); identity buttons with no announced selection (`NewPrayerRequestForm.jsx:287-309`); Spanish-only trust pages.
- **Fix:** real labels, `aria-pressed`/radiogroup, existing keys, English summary of trust pages.
- **Command:** `/impeccable clarify` then `/impeccable adapt`

### [F8, F6, F9 · P2] Silent outcomes
- **Where:** `PrayerWallPage.jsx:102-104`; loading skeletons `aria-hidden`; auth/profile messages without live regions.
- **Fix:** success toast after posting; `aria-busy` + `sr-only` status; `role="alert"`/`role="status"`; keep success until the next edit.
- **Command:** `/impeccable clarify`

## Persona Red Flags

- **Sam (accessibility):** no skip link; "comments.hide" announced; unlabeled fields; no announced selection on the privacy step; 3.35:1 light gold; silent loading and auth errors. Works: Radix focus traps, `aria-pressed` on pray, `aria-hidden` candle.
- **Marisol (community member, phone, Spanish):** no confirmation after posting; cannot remove her own request; guest identity/prayer state silently lost after clearing the browser; misleading Answered empty copy.
- **Rafael (moderator):** hide/archive with no undo or restore view; only delete gets the good dialog; icon actions lack tooltips; no queue or bulk path; raw "admin" role on profile.
- **Alex (power):** intentions cannot be advanced; no search/sort/load-more; no batch moderation.
- **Casey (mobile):** opening comments can scroll the card away; interruption loses drafts.

## Minor Observations

- Footer stays Spanish in an English UI (F13); role enum and several accessible names are hardcoded English (F15-F20).
- Filter tabs declare tab roles without `aria-controls`/tabpanel/arrow keys (F21).
- Card body is a click-only div (F22); two delete-confirmation patterns (F23); confirm-password lacks the eye toggle (F24).
- Language popover lacks Esc and `aria-expanded` (F25); comments auto-scroll the page (F26); guest name not persisted (F27).
- Answered empty state is wrong for the filter and has no CTA (F28); filter switch keeps scroll (F29); intention cannot be advanced (F30).
- No contextual help (F31); no moderator queue (F32); raw API error possible (F33); share failure blames the wrong step (F34); shared page says "not found" for network errors (F35); testimony says optional but is required (F36).

## Questions to Consider

1. If praying is one tap, why does a guest's first comment cost six controls and lose the words when the network blinks?
2. The privacy policy is the most legally sensitive copy and the only surface with no English version: is the bilingual promise kept?
3. A hidden prayer disappears in one click with no undo and no restore view: where does it go, and who tells the author?
4. Light-theme gold is 3.35:1: is the light theme a real theme or a preview for people who do not need it?
5. After the wizard closes, what tells you it worked?

## All Findings

36 findings (F1–F36), 0 P0, 0 P1, 14 P2, 22 P3. Full detail in the Assessment A report; the table above carries every P2, the minor observations carry the P3 list.

Questions skipped: autonomous run, owner unavailable; findings recorded for the fix passes.
