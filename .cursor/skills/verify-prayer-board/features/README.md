# Prayer Board verification map

This directory is the maintained source for verifying the user-facing behavior of Prayer Board. Read this index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Work in a disposable checkout/worktree, never the architecture PR's working tree.
- Run `npm ci` in `prayer-board` and `npx playwright install chromium` once in that worktree.
- Build and serve the production preview with `$SKILL\helpers\launch.ps1` on port `5173` (fallback `3000` only). The production bundle calls the live API at `https://prayer-board-api.onrender.com`.
- The live API CORS allowlist contains only `http://localhost:5173`, `http://localhost:3000`, and two Vercel origins. Other ports load the shell but every API call fails.
- Put `$SKILL` on the harness copy (`.opencode\skills\verify-prayer-board` or `.cursor\skills\verify-prayer-board`) and run `$SKILL\helpers\doctor.ps1`; require `DOCTOR PASSED`.
- Use a fresh evidence directory under `%TEMP%\opencode\verify-prayer-board\<timestamp>`. Evidence never goes in the repo.
- The guest wall needs no account. Features marked live-data mutation need explicit approval and a dedicated account; they cannot be cleaned up by an owner (request deletion is admin-only).
- Never drive an instance this run did not start; `doctor.ps1` verifies PID and port ownership.

## Driving conventions

- Start every recipe from the baseline state unless its preconditions say otherwise.
- Run Playwright from `prayer-board` with `$SKILL\helpers\playwright.verify.config.js`; require `VERIFY_EVIDENCE_DIR` and `VERIFY_BASE_URL`.
- The config blocks service workers. That is the only allowed boundary: it prevents a stale PWA cache from substituting data, while requests still reach the live API.
- Prefer ARIA roles and accessible names for controls; use the stable classes and `data-testid` values named in each feature for cards and containers.
- Add a fresh browser context for guest-versus-member checks; `localStorage` carries the prayed requests and guest comment identity.
- Treat every command and selector as literal. Keep quoted names unchanged.
- Capture the action and the resulting state, not only the final screen.
- Report an unreachable path with the attempted command and the unmet precondition. Do not report a skipped entry point as verified through a different path.
- Evidence survives cleanup. Never delete the evidence directory.

## Proof and skip reporting

- UI proof includes a screenshot with the app identity visible and an ARIA snapshot of the changed region.
- Network proof records method, URL, status, and the pagination/count payload that proves the side effect.
- Mutation proof includes a read-only second view (API GET or reload) of the stored value.
- Record the feature ID and entry point used with every artifact.
- If live data lacks a precondition (for example, no page 2 because there are 20 or fewer open requests, or zero answered requests), fail or report the journey unverified with the exact reason. Do not weaken the assertion.
- The live API rate-limits auth at 5 requests per 15 minutes per IP and the general API at 100 per hour. A failed run can exhaust both; wait rather than retrying blindly.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with Playwright Test` starts with `Preconditions:` and uses labeled bullets that pair each user action with a selector/command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

Keep implementation details out of the map. Name only user paths, stable handles, required state, commands, and observable proof.

## Features

- [Prayer wall](./prayer-wall.md) covers the open list, card content, pagination, and Pending/Answered filters.
- [Pray and unpray](./pray-unpray.md) covers the heart control on the wall and the shared page, including count restoration.
- [Comments](./comments.md) covers guest and member comments, counts, editing, deleting, and the client-side rate limit.
- [Share link](./share-link.md) covers author link generation, the guest shared page, shared-page prayer, and invalid tokens.
- [Answered request and testimony](./answered-testimony.md) covers marking your own request answered, the testimony, the Answered tab, and persistence.
