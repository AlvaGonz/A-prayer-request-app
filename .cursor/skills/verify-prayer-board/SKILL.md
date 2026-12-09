---
name: verify-prayer-board
description: "Verify the Prayer Board PWA (React 19 + Vite, web UI) end to end against its live Render API. Launches the production preview with Playwright, drives user-facing prayer-wall, prayer, comment, share, and answered flows, and captures screenshots, ARIA snapshots, and network evidence. Use when proving Prayer Board behavior or when an agent needs a scripted UI check."
---

# Verify Prayer Board

Prayer Board is a bilingual prayer-wall PWA. The primary user surface is the web UI at `/` plus `/shared/:token`, `/login`, `/register`, and `/profile`. The API at `https://prayer-board-api.onrender.com` is a secondary surface: the UI already exercises it, so drive the UI unless the API itself is the question.

This skill is committed twice with identical content: `.cursor/skills/verify-prayer-board/` and `.opencode/skills/verify-prayer-board/` (OpenCode is the active harness here). Set `$SKILL` to the copy for your harness and use it for every command below.

```powershell
$SKILL = "$PWD\.opencode\skills\verify-prayer-board"   # OpenCode
# $SKILL = "$PWD\.cursor\skills\verify-prayer-board"   # Cursor
```

## Launch

Prerequisites, once per fresh worktree:

```powershell
cd prayer-board
npm ci
npx playwright install chromium
cd ..
```

`npm ci` is required (the worktree has no `node_modules`). `npx playwright install chromium` is preferred even when a global browser cache exists: Playwright 1.58.2 resolves its own revision and fails with `Executable doesn't exist` otherwise. npm 12 may block install scripts; the Vite build still works.

If the browser download stalls after extraction starts (observed on this Windows host), the config falls back to installed Google Chrome through `helpers/browser.js`. To force another Chrome/Edge build, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path before driving. The doctor prints which browser will launch (`playwright-bundled` or `system-chrome`); both are valid, but record which one the proof used.

Launch the repo's production preview from the repository root:

```powershell
$RUN_ID = Get-Date -Format 'yyyyMMdd-HHmmss'
$EVIDENCE = Join-Path $env:TEMP "opencode\verify-prayer-board\$RUN_ID"
New-Item -ItemType Directory -Force $EVIDENCE | Out-Null

powershell -NoProfile -ExecutionPolicy Bypass -File "$SKILL\helpers\launch.ps1" -EvidenceDir $EVIDENCE
```

The script:

1. Refuses to continue if the chosen port already has a listener; it never kills an unknown process.
2. Runs `npm run build` in `prayer-board` (skip with `-SkipBuild` only when `dist` is known current).
3. Starts `node node_modules/vite/bin/vite.js preview --port 5173 --strictPort` as a process it owns, with PID and logs under `$EVIDENCE`.
4. Waits for the preview to answer HTTP 200 and for the live API health check to return `{"status":"ok"}` (Render free-tier cold start can take up to two minutes).
5. Writes `run.json` with `port`, `pid`, `baseUrl`, `evidenceDir`, `apiBase`, and `startedAt`.

Ready means the wall is usable, not just that a port answers: the build is a production bundle (so `src/api/index.js` selects the live API), the preview serves it, and the live API answers. There is no local database, migration, or seed; all data is the live database.

Port rules: use `5173`. The live API's CORS allowlist contains only `http://localhost:5173`, `http://localhost:3000`, and two Vercel origins. If `5173` is taken, pass `-Port 3000`. Any other port will load the shell but every API call fails CORS. Bind `localhost`, not `127.0.0.1`: the origin string must match the allowlist exactly.

Do not use `npm run dev:client` for this skill. In dev mode `src/api/index.js` hardcodes `http://localhost:5000`, and no local backend/MongoDB is available. `VITE_API_URL` is documented in `AGENTS.md` and `.env.example` but is not read by the API client in this branch; do not expect it to redirect the app.

Teardown is [`Cleanup`](#cleanup). A failed launch stops the process it started before throwing.

## Doctor

Run this before every drive, and first whenever anything looks off:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$SKILL\helpers\doctor.ps1" -EvidenceDir $EVIDENCE | Tee-Object "$EVIDENCE\doctor.log"
```

It is read-only and fails (exit 1) unless all of these hold:

- `run.json` exists, its recorded PID is alive, and its command line is this worktree's `vite.js preview`.
- The listening process on the recorded port is that PID (not a stranger on the same port).
- `GET http://localhost:<port>/` returns 200 with `Prayer Board` in the HTML.
- The served `assets/index-*.js` bundle contains `prayer-board-api.onrender.com` and does not contain `localhost:5000` (proves it is the production build, not dev).
- `GET https://prayer-board-api.onrender.com/api/health` returns 200 with `"status":"ok"`.
- A request carrying `Origin: http://localhost:<port>` receives that exact `Access-Control-Allow-Origin`.
- The Playwright browser executable exists: bundled Chromium preferred, installed Chrome fallback, as reported by `helpers/browser.js`.
- It reports the live `open` request count and `answered` count so the driver knows whether a feature's preconditions can hold.

The guest surface needs no credentials, so the doctor does not check auth. Auth-dependent features need a disposable account supplied by the operator; see their feature files.

## Drive

The harness is the repo's Playwright dependency (same engine and browser cache as `e2e/`). A small config lets the skill keep its specs beside the map without copying them into the app.

```powershell
$run = Get-Content "$EVIDENCE\run.json" | ConvertFrom-Json
$env:VERIFY_EVIDENCE_DIR = $EVIDENCE
$env:VERIFY_BASE_URL = $run.baseUrl
$env:PRAYER_BOARD_DIR = (Resolve-Path prayer-board).Path

Push-Location prayer-board
npx playwright test --config "$SKILL\helpers\playwright.verify.config.js" 2>&1 | Tee-Object "$EVIDENCE\playwright.log"
$proofExit = $LASTEXITCODE
Pop-Location
if ($proofExit -ne 0) { throw "Proof failed; see $EVIDENCE\playwright.log" }
```

The config blocks service workers (stale PWA caches would hide the live response), runs one worker serially, and writes Playwright output under `$EVIDENCE`. It loads `@playwright/test` from `prayer-board/package.json` via `createRequire`, so the config can live outside the app package. Always run the command from `prayer-board/`.

Only `helpers/wall.spec.js` is scripted today. It proves `prayer-wall` (list, first-card render, pagination to the end). Each feature file under `features/` carries the exact selectors and observable results for the remaining journeys; encode them in a sibling spec beside `wall.spec.js` using the same config and evidence pattern.

## Evidence

Every run writes to `$EVIDENCE = <TEMP>\opencode\verify-prayer-board\<yyyyMMdd-HHmmss>\`, never into the repo. A complete proof contains:

- `build.log`, `preview.out.log`, `preview.err.log`, `launch.log` — what was built and served.
- `run.json` — port, PID, base URL, live API base.
- `doctor.log` — the read-only health transcript.
- `playwright.log` — the drive transcript.
- `wall-initial.png` — first render of the wall, identity and first card visible.
- `wall-feed-end.png` — after pagination reaches the end.
- `wall-answered.png` — after switching to the Answered filter (cards or empty state).
- `wall-feed-end.aria.txt` — ARIA snapshot of the wall main region at the end.
- `wall-proof.json` — feature ID, entry point, page-1 and page-2 response data, first card author/body, feed-end text, console/page errors.
- `playwright-output/` — traces and failure screenshots when the run fails.

Proof standards:

- Read `wall-proof.json` and `wall-feed-end.aria.txt` first: they answer most questions about counts, pagination, filters and errors. Open a screenshot only when they cannot, and at most one per check at the target viewport. Raw image reads are the most expensive evidence in the run.

- Drive the real user path (`/`, scroll, network page 2); never call internal setters or test-only endpoints.
- Capture the action and the resulting state. For pagination: page 1 rendered, the `page=2` network response, the feed-end message, and a final screenshot.
- Verify side effects alongside the visible screen. The proof JSON records the actual API pagination (`totalPages`, request counts), not just a screenshot.
- Do not mock API responses. The only allowed boundary is Playwright's service-worker block, which prevents the PWA cache from substituting stale data; the network still reaches Render.
- Record the feature ID and entry point in the proof JSON.
- If a precondition fails, fail the drive and write the unmet condition into the feature's Gotchas. Do not swap in a weaker assertion.

Evidence survives cleanup by design: `cleanup.ps1` only stops the process and removes the PID file. Never delete `$EVIDENCE` as part of a run.

## Cleanup

Run after every attempt, including failed ones:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$SKILL\helpers\cleanup.ps1" -EvidenceDir $EVIDENCE
```

The script reads `run.json`, refuses to kill a PID whose command line is not this worktree's `vite.js preview`, stops that PID, waits for the port to release, and deletes only `preview.pid`. It keeps `run.json`, logs, and all proof artifacts. It never kills by process name and never touches another worktree's preview.

Confirm the proof survived:

```powershell
Get-ChildItem $EVIDENCE | Select-Object Name, Length, LastWriteTime
```

## Helpers

All helpers live under `$SKILL\helpers\` and are invoked exactly as shown above.

| Helper | Invocation | Purpose |
| --- | --- | --- |
| `launch.ps1` | `launch.ps1 -EvidenceDir $EVIDENCE [-Port 5173] [-SkipBuild]` | Build, start the preview, wait for app + live API readiness, write `run.json`/PID. |
| `doctor.ps1` | `doctor.ps1 -EvidenceDir $EVIDENCE` | Read-only readiness, build identity, CORS, API, and browser check. Exit 1 on any failure. |
| `cleanup.ps1` | `cleanup.ps1 -EvidenceDir $EVIDENCE` | Stop only the recorded preview process; preserve evidence. |
| `browser.js` | `node "$SKILL\helpers\browser.js" --print` | Resolve the browser the config will launch: bundled Chromium, else Chrome/Edge (honors `PLAYWRIGHT_CHROMIUM_EXECUTABLE`). |
| `playwright.verify.config.js` | `npx playwright test --config "$SKILL\helpers\playwright.verify.config.js"` from `prayer-board` | Playwright config: evidence output, no service workers, one worker. Requires `VERIFY_EVIDENCE_DIR`, uses `VERIFY_BASE_URL`, resolves Playwright from `PRAYER_BOARD_DIR` or cwd. |
| `wall.spec.js` | same command | Proves `prayer-wall`: list renders, pagination fetches page 2 and reaches the feed end, captures evidence. |
