# Answered request and testimony

The author of an open prayer can mark it answered, record how God answered, and see it move from the Pending tab to the Answered tab with a badge and the testimony. The result survives reloads and is visible to everyone on the answered wall.

## Sub-features

- `answered-mark` marks the author's own open request as answered.
- `answered-testimony` saves the testimony with the answered state.
- `answered-filter` moves the card from Pending to Answered.
- `answered-badge` shows the `Answered` status badge on the card.
- `answered-persist` keeps the answered state and testimony after reload.
- `answered-modal` shows the full prayer and testimony in the `Full Prayer` dialog for long bodies.

## How to get to it (user POV)

- Sign in, open your own prayer card, and choose `Mark Answered`.
- Type the testimony in the inline form and choose `Save`.
- Choose the `Answered` tab above the wall.
- Reload the page and choose `Answered` again.

## Driving it with Playwright Test

Preconditions:

- The preview is healthy and `doctor.ps1` passed.
- A dedicated verification account is signed in; see [Share link](./share-link.md) for the account, rate limit, and live-data rules.
- The account owns an open, non-anonymous prayer. The wizard defaults to anonymous; choose the identity card with the display name.
- `doctor.ps1` reports the current `answered` count. On 2026-12-07 the live database had `0`, so the Answered tab is expected to show the empty state before this journey creates one.
- Live-data mutation is approved. The request remains in the live answered wall; the UI has no un-answer control.

- **Open the owner controls.** Sign in and find the authored `article.prayer-card` by its unique body. `[data-testid="mark-answered-btn"]` is visible only on this card.
- **Start the testimony.** Click `[data-testid="mark-answered-btn"]`. The inline `.prayer-card__testimony-form` appears with `.prayer-card__testimony-textarea`; the Save button is disabled until the textarea has non-whitespace text.
- **Save.** Fill a unique testimony and click `[data-testid="save-testimony-btn"]`. Wait for `200 PATCH /api/requests/<id>/answer`. `.testimony-success-message` reads `Praise God! Testimony saved.`; the success/celebration state lasts about 2.5 seconds.
- **Check the Answered tab.** Click `getByRole('tab', { name: 'Answered' })` and wait for `200 GET /api/requests?page=1&limit=20&status=answered`. `article.prayer-card.answered` contains the prayer body and the testimony; `.status-badge.answered` is visible. The card is no longer in the Pending list after its refetch.
- **Confirm persistence.** Reload `/`, switch to `Answered`, and wait for the same GET. The answered card and testimony are still present.
- **Read-only second view.** GET `/api/requests?page=1&limit=20&status=answered`, find the request ID, and confirm `status: "answered"`, `testimony` equal to the saved text, and a non-null `answeredAt`.
- **Long-body modal.** If the body exceeds 200 characters, click the card body or `Tap to read full prayer`. The `Full Prayer` dialog shows the body and `.modal-testimony-text` shows the testimony.
- **Proof.** Capture `answered-form.png` (testimony form), `answered-tab.png` (answered card and badge), and `answered-reload.png`; write `answered-proof.json` with the PATCH response, the answered GET entry, and the reload view.

Run any sibling spec you add for this feature with the same harness:

```powershell
Push-Location prayer-board
npx playwright test --config "$SKILL\helpers\playwright.verify.config.js" 2>&1 | Tee-Object "$EVIDENCE\playwright-answered.log"
Pop-Location
```

## Gotchas

- The UI requires a non-empty testimony: `[data-testid="save-testimony-btn"]` stays disabled for whitespace even though the placeholder says optional. Fill text or the journey cannot proceed.
- `Mark Answered` is author-only. It is absent on anonymous requests, foreign requests, and already-answered cards.
- The success state is transient (about 2.5 seconds) and then the form closes. Wait for the PATCH response and the Answered tab, not for the form to stay open.
- The card disappears from Pending after the query refetches. Do not assert it on Pending after switching tabs.
- The live Answered tab had zero requests on 2026-12-07. Its empty state is valid seed behavior, but it does not prove answered-card rendering; this journey must create its own answered request.
- The UI has no un-answer action. An author can transition `answered -> open` through `PATCH /api/requests/<id>/status` with the auth token, but that is out-of-band cleanup, not a user path. Get approval before creating a permanent answered prayer.
- Testimony is sanitized (HTML stripped) and capped at 1000 characters; assert the rendered text, not raw HTML.
- Auth remains limited to 5 attempts per 15 minutes per IP. A retry loop can lock the account flow for the rest of the window.
