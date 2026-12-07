# Prayer wall

The wall is the landing page: visitors see the newest open prayer requests, read each card, scroll for more, and switch between Pending and Answered. It is the guest entry point and needs no account.

## Sub-features

- `wall-open-list` loads the newest open requests, 20 per page, newest first.
- `wall-card-content` shows the author (or `Anonymous`), the prayer body (clamped after 200 characters), relative time, and prayer/comment counts.
- `wall-pagination` loads the next page when the bottom sentinel enters view and ends with `You've seen all prayers 🙏`.
- `wall-filter-open` selects `Pending` by default and returns to open requests.
- `wall-filter-answered` switches to answered requests, showing answered cards or the empty state.
- `wall-empty` shows `No prayer requests yet. Be the first to share!` when a filter has no results.
- `wall-error` shows the load error banner and a `Retry` button when the list request fails.

## How to get to it (user POV)

- Open `/` directly, or choose the `Prayer Board` logo from any page.
- Choose the `Pending` or `Answered` tab above the cards.
- Scroll to the bottom of the list to load the next page.

## Driving it with Playwright Test

Preconditions:

- The preview is healthy at `http://localhost:5173` and `doctor.ps1` reports `DOCTOR PASSED` with `open` and `openPages`.
- At least one open request exists. For `wall-pagination`, the doctor must report `openPages >= 2` (more than 20 open requests).
- `VERIFY_EVIDENCE_DIR` points at the launch evidence directory; `VERIFY_BASE_URL` matches `run.json`.
- The context starts with `prayerBoard_language=en` in `localStorage` so labels are stable.

- **Open the wall.** Navigate to `/` and wait for `200 GET /api/requests?page=1&limit=20&status=open`. The page shows `Prayer Board` in the header, `Pray for:` in the `h1`, and at least one `article.prayer-card`.
- **Read the first card.** In the first `article.prayer-card`, read `.author-name` and `.prayer-text`. Both are non-empty. A body longer than 200 characters shows `Tap to read full prayer` and opens the `Full Prayer` dialog when chosen.
- **Check the default filter.** The `Pending` tab has `aria-selected="true"`; the `Answered` tab is visible and selectable.
- **Paginate.** Read `pagination.totalPages` from the page 1 response; fail the journey if it is below 2. Scroll to `document.body.scrollHeight`; wait for `200 GET /api/requests?page=2&limit=20&status=open` with a non-empty `requests` array. The `.feed-end-message` becomes visible and contains `seen all prayers`.
- **Switch to Answered.** Click `getByRole('tab', { name: 'Answered' })` and wait for `200 GET /api/requests?page=1&limit=20&status=answered`. If the response has requests, an `article.prayer-card.answered` with `.status-badge.answered` is visible; if it is empty, `.wall-content .empty-state` is visible with `No prayer requests yet`.
- **Return to Pending.** Click `getByRole('tab', { name: 'Pending' })`. Open `article.prayer-card` elements are visible again.
- **Proof.** Run `npx playwright test --config "$SKILL\helpers\playwright.verify.config.js"` from `prayer-board`. It writes `wall-initial.png`, `wall-feed-end.png`, `wall-answered.png`, `wall-feed-end.aria.txt`, and `wall-proof.json` to `$VERIFY_EVIDENCE_DIR`; the proof JSON records both page responses and the answered-filter state.

Exact invocation:

```powershell
$run = Get-Content "$EVIDENCE\run.json" | ConvertFrom-Json
$env:VERIFY_EVIDENCE_DIR = $EVIDENCE
$env:VERIFY_BASE_URL = $run.baseUrl
$env:PRAYER_BOARD_DIR = (Resolve-Path prayer-board).Path
Push-Location prayer-board
npx playwright test --config "$SKILL\helpers\playwright.verify.config.js" 2>&1 | Tee-Object "$EVIDENCE\playwright.log"
Pop-Location
```

## Gotchas

- Pagination is data-dependent. With 20 or fewer open requests there is no page 2; report the precondition failure using the doctor's `open`/`openPages` values instead of asserting a fake next page.
- The list is virtualized. Only rows near the viewport exist in the DOM, so never assert a total card count; assert the network pages and the feed-end message.
- The wall defaults to `status=open`. Answered requests never appear on the first render; switch tabs before looking for `.prayer-card.answered`.
- The live database is shared and changes between runs. Record the response counts in the proof; do not hardcode `28` or any other total.
- The `TextLoop` heading rotates words every 3 seconds. Assert `Pray for:` or a card, not the rotating word.
- Service workers must stay blocked in Playwright, otherwise a stale `prayers-cache` can serve an older list and hide the page-2 request.
- The API allows only origins `http://localhost:5173` and `http://localhost:3000`. A preview on any other port renders the wall shell but the list request fails CORS and the empty/error state appears.
