# Share link

The author of a prayer can generate a public link and send it to anyone. The link opens a guest page with the prayer, an open comment thread, a prayer button, and a call to create an account. An unknown token shows a not-found page instead.

## Sub-features

- `share-generate` creates a token for an authored request and copies its URL.
- `share-guest-view` opens the token as a guest and shows the prayer, author, comments, and prayer control.
- `share-pray` records a prayer through the share token.
- `share-comment` posts a guest encouragement from the shared page.
- `share-invalid-token` shows the not-found page and a link back to the wall.
- `share-cta` offers `Create an Account` and `Visit the Prayer Wall`.

## How to get to it (user POV)

- Sign in, open your own prayer card on the wall, and choose `Share`.
- Open the copied `/shared/<token>` URL in any browser, signed in or not.
- Open an unknown URL such as `/shared/00000000000000000000000000000000` to see the error page.

## Driving it with Playwright Test

Preconditions:

- The preview is healthy and `doctor.ps1` passed.
- A dedicated verification account is signed in (`VERIFY_EMAIL` / `VERIFY_PASSWORD` kept outside the repo), or register exactly once with a unique email. Auth is limited to 5 requests per 15 minutes per IP.
- The account owns an open prayer. Create one through the wizard if needed: `New Request` -> `textarea#prayer-body` (at least 10 characters) -> `Next` -> choose the identity card containing the display name -> `Next` -> `.submit-prayer-btn`.
- Live-data mutation is approved. The request cannot be deleted by its owner (the delete route is admin-only) and the share token persists.
- Clipboard permissions are granted for the preview origin.

- **Sign in.** Go to `/login`, fill `#email` and `#password`, submit. The URL becomes `/` and `header .user-name` shows the display name.
- **Create the prayer if absent.** Choose `.new-request-btn`, fill `textarea#prayer-body`, click the `Next` button, choose the `.identity-card` containing the display name, click `Next`, and click `.submit-prayer-btn`. Wait for `201 POST /api/requests`. An `article.prayer-card` containing the unique body appears with a `.ripple-share-button`.
- **Generate the link.** Wait for `200 POST /api/requests/<id>/share` while clicking `.ripple-share-button` inside the authored card. The response contains `shareUrl: "/shared/<32 hex>"` and a 32-character `shareToken`. A `.toast-notification` reads `Link copied!` when the clipboard path is used.
- **Open as a guest.** In a fresh context with no auth, navigate to the returned `shareUrl` on the same origin. Wait for `200 GET /api/shared/<token>`. `.shared-banner p` reads `Someone is asking for prayer`; `article.prayer-card` contains the prayer body and the author name; `.comment-section` is visible; `.ripple-prayed-button` is visible; `.shared-cta-btn` offers `Create an Account`.
- **Pray from the shared page.** Click `.ripple-prayed-button`; wait for `200 POST /api/shared/<token>/pray`. The count increases by one and the accessible name becomes `You have prayed for this request`. Click again and wait for `/unpray` to restore the count.
- **Invalid token.** Navigate to `/shared/00000000000000000000000000000000`. Wait for `404 GET /api/shared/00000000000000000000000000000000`. `.shared-error h2` reads `Prayer request not found` and `.shared-cta-btn` reads `Visit the Prayer Wall`.
- **Proof.** Capture `share-card.png` (button and authored card), `share-guest-page.png` (banner and prayer), and `share-not-found.png`; write `share-proof.json` with the share response, guest-page response, and token. Do not print the token in reports outside the evidence file.

Run any sibling spec you add for this feature with the same harness:

```powershell
Push-Location prayer-board
npx playwright test --config "$SKILL\helpers\playwright.verify.config.js" 2>&1 | Tee-Object "$EVIDENCE\playwright-share.log"
Pop-Location
```

## Gotchas

- `Share` appears only when the viewer is the author (or an admin). Foreign and anonymous cards have no `.ripple-share-button`; do not assert it globally.
- The share URL is not rendered in the DOM. Read `shareUrl` from the POST response (or the clipboard/toast) and pass it explicitly to the guest page.
- Desktop Chromium has no `navigator.share`, so the flow uses `navigator.clipboard.writeText`. Without clipboard permissions the POST still succeeds but the toast reports `Failed to generate share link`; grant `clipboard-read` and `clipboard-write`, or assert only the network response.
- The shared page must be opened on `http://localhost:5173` (or `3000`). The token page itself is static, but its API calls fail CORS from any other origin.
- Anonymous requests display `Anonymous` on the shared page even when the author is signed in.
- Guest comments on the shared page use `/api/requests/:id/comments`, not a separate shared-comment endpoint. The thread is already open.
- Live-data side effect: the prayer stays on the wall and the token stays valid. There is no owner delete (admin only), so get approval before creating a verification prayer and never use a real person's request.
- Auth attempts share the 5-per-15-minute limiter. Reuse the dedicated account; do not register on every run.
