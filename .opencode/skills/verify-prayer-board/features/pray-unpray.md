# Pray and unpray

A visitor can tap the heart on any prayer card to record a prayer, see the count increment immediately, and tap again to remove it. The same control exists on the public shared page, where the action goes through the share token instead of the request ID.

## Sub-features

- `pray-toggle` records a prayer for a request and switches the heart to the prayed state.
- `pray-count` reflects the server's `prayedCount`, not just an optimistic number.
- `unpray-restore` removes the prayer and restores the previous count.
- `pray-persistence` keeps the prayed state for the same browser after reload.
- `pray-shared` prays and unprays through `/shared/:token`.
- `pray-error` shows a toast and rolls back the count when the request fails.

## How to get to it (user POV)

- On the wall, choose the heart button on any prayer card (`Pray for this request`).
- On a shared link, choose the same heart under the prayer.
- Tap the heart again to unpray.

## Driving it with Playwright Test

Preconditions:

- The preview is healthy and `doctor.ps1` passed.
- At least one open request is visible on `/`.
- The browser context is fresh (`prayedRequests` absent from `localStorage`), so the first tap prays rather than unprays.
- Record the request ID from the first page response and the count currently rendered in `.prayed-count`.
- For `pray-shared`, a valid `/shared/<token>` URL exists and the shared page shows the request.

- **Pray.** In `article.prayer-card` first, read the count `C` and click `.ripple-prayed-button`. Wait for `200 POST /api/requests/<id>/pray`. The response `prayedCount` is `C + 1`; `.prayed-count` reads `C + 1`; the button's accessible name becomes `You have prayed for this request`; a `.toast-notification` contains `Your prayer has been noted`.
- **Confirm the stored value.** GET `/api/requests?page=1&limit=20&status=open` and find the same ID. Its `prayedCount` is `C + 1`. Reload `/`; the same button still has the prayed accessible name and the count remains `C + 1` for this browser.
- **Unpray.** Click the same `.ripple-prayed-button`. Wait for `200 POST /api/requests/<id>/unpray`. The response `prayedCount` is `C`; `.prayed-count` reads `C`; the accessible name returns to `Pray for this request`.
- **Shared page.** Open `/shared/<token>` in a fresh context. The heart starts at the shared request's count. Click it, wait for `200 POST /api/shared/<token>/pray`, assert count `+1`; click again, wait for `200 POST /api/shared/<token>/unpray`, assert the original count.
- **Proof.** Capture `pray-before.png` and `pray-after.png` around the first tap, and record both network responses plus the API GET in a `pray-proof.json`. Always unpray in a `finally` block so the live count returns to `C` even when an assertion fails.

Run any sibling spec you add for this feature with the same harness:

```powershell
Push-Location prayer-board
npx playwright test --config "$SKILL\helpers\playwright.verify.config.js" 2>&1 | Tee-Object "$EVIDENCE\playwright-pray.log"
Pop-Location
```

## Gotchas

- The count updates optimistically before the response arrives. Wait for the `/pray` or `/unpray` response before asserting the number, or a rollback can race the assertion.
- `prayedRequests` is `localStorage` state for this origin. Reusing a context after a failed run can make the next first tap an unpray. Start a fresh context or unpray first.
- The server clamps the count at zero. Never unpray a card whose count is `0` and expect `-1`.
- The live count is shared. Always restore it in cleanup; a failed proof must still attempt the second tap.
- The API rate-limits prayer actions at 30 per minute per IP. Do not loop the toggle to "prove" it.
- The wall button and the shared button use different transports (`/api/requests/:id/pray` versus `/api/shared/:token/pray`); assert the URL that matches the surface.
- The shared page opens comments by default and can be long; scroll the shared `article` into view before reading the count.
