# Comments

Every prayer card can open a comment thread. Guests can encourage without an account (optional name: the typed name is shown, blank falls back to `Someone who prays 🙏`), members comment under their display name, and authors can edit or delete their own comments. The shared page opens the thread by default.

## Sub-features

- `comments-open` expands and collapses the thread from the card and from the shared page.
- `comments-guest-post` posts an encouragement as a guest and increments the count.
- `comments-guest-delete` deletes the guest's own comment using the browser's guest identity.
- `comments-member-post` posts under the signed-in display name.
- `comments-edit` edits an owned comment and marks it edited.
- `comments-quick-replies` appends a quick reply chip to the draft.
- `comments-rate-limit` blocks a fourth comment on the same request in the same browser.

## How to get to it (user POV)

- Choose the comment button on any wall card (`Add a comment` or `Comments (N)`).
- Open any `/shared/<token>` link; its comments are already expanded.
- Choose a quick reply chip, type in the textarea, and choose Send.
- Choose the pencil to edit or the trash icon to delete an owned comment.

## Driving it with Playwright Test

Preconditions:

- The preview is healthy and `doctor.ps1` passed; at least one open request is visible.
- For guest checks, use a fresh context so `prayer_guest_comment_id` is new and `prayer_comments_<requestId>` is absent.
- For member checks, a dedicated account is signed in; see [Share link](./share-link.md) for the account and rate-limit rules.
- Record the request ID and the count shown in the comment button before opening.

- **Open the thread.** In the first `article.prayer-card`, click `.ripple-comment-button`. Wait for `200 GET /api/requests/<id>/comments`; the request carries the `X-Guest-Id: <uuid>` header. The `.comment-section` is visible with heading `Comments (N)` and either `.comment-item` rows or `Be the first to offer encouragement and prayers`.
- **Post as a guest.** Fill `.guest-name-input` with a unique name and `.comment-form textarea` with a unique marker such as `verify-<timestamp>`; click `button.submit-comment-btn` (accessible name `Send comment`). Wait for `201 POST /api/requests/<id>/comments`. A `.comment-item` containing the marker appears, `.comment-author-name` reads the typed guest name, and the card's `.comment-text` count increases by one. Clear the name and post again to see the `Someone who prays 🙏` fallback.
- **Confirm persistence.** Reload `/`, reopen the same card's comments, and wait for the GET. The marker is still present.
- **Delete the guest comment.** Register `page.on('dialog', dialog => dialog.accept())` before clicking, then click `.comment-delete-btn` inside the marker's `.comment-item`. Wait for `200 DELETE /api/comments/<commentId>` carrying the same `X-Guest-Id` header. The row disappears and the count returns to its original value.
- **Post as a member.** With the member context on the wall, open comments and post the marker. The `.comment-author-name` shows the account's display name (not `Someone who prays`), and `.comment-item` exposes edit/delete controls.
- **Edit a member comment.** Click `.comment-edit-btn`, change the textarea, click `.comment-save-btn`. Wait for `200 PUT /api/comments/<commentId>`. The new body renders and `(editado)` appears in `.comment-time`.
- **Quick reply.** Click a `.comment-section__chip`. Its text is appended to `.comment-form textarea`; no request is sent until Send.
- **Rate limit.** Post three comments on one request in one context, then attempt a fourth. A `.toast-notification` with `shared a lot of love` appears and no POST is sent. Do not run this routinely; the client counter is not reset by deleting comments.
- **Proof.** Capture `comments-open.png` before posting and `comments-posted.png` after; write `comments-proof.json` with the GET, POST, DELETE statuses, the marker, and the before/after counts. Delete every comment the run created before finishing.

Run any sibling spec you add for this feature with the same harness:

```powershell
Push-Location prayer-board
npx playwright test --config "$SKILL\helpers\playwright.verify.config.js" 2>&1 | Tee-Object "$EVIDENCE\playwright-comments.log"
Pop-Location
```

## Gotchas

- Guest comments show the typed name when provided; a blank name falls back to `Someone who prays 🙏`. Assert the name you typed, or the fallback, not both.
- The current client sends the guest identity in the `X-Guest-Id` header on comment GET and DELETE. The server also accepts `guestId` in the body/query for older clients; do not assert the legacy query form.
- Deleting calls `window.confirm`. Playwright dismisses dialogs by default, so register an accept handler before clicking the trash icon.
- Comments are ordered oldest first. Scroll `.comment-section` or use the marker to find a new comment; it is at the bottom.
- The UI caps drafts at 300 characters even though the API accepts 500. Assert against the rendered body, not the draft.
- The client blocks a fourth comment per request per browser and leaves the counter in `prayer_comments_<requestId>` even after deletion. Use a fresh context for later runs.
- Guest delete requires the same guest identity and the same browser context. Reloading is fine; a new context is not the same guest.
- The shared page opens comments automatically and uses the same `/api/requests/:id/comments` endpoints. Do not look for a separate shared comment API.
- Comments are live data. If the delete assertion fails, the encouragement stays on a real person's prayer; report it and clean it manually rather than silently moving on.
