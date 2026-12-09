# Verification reliability · 2026-12-09

## Wall proof

Final local run on the merged interface-fix build:

- page 1: 20 requests, `totalPages: 2`, `totalCount: 28`
- page 2: 8 requests
- feed end reached, answered filter empty state, **0 page errors**
- evidence: `%TEMP%\opencode\verify-prayer-board\20261208-110625\` (not committed)

The proof is also the required `verify` check in CI, which now runs the frontend unit suite and lint first.

## MongoDB test binary

`mongodb-memory-server` downloads its `mongod` binary in a postinstall script that the local npm policy can block, producing `spawn EFTYPE` or a truncated cached binary. Fix:

```bash
cd prayer-board/server
node node_modules/mongodb-memory-server/postinstall.js
```

or approve the script once with `npm install-scripts approve mongodb-memory-server`.

## Flaky comment focus test

History: `CommentSection.test.jsx` failed twice in full-suite runs at the 1 s `waitFor` timeout, always on the "empty submit focuses the field" assertion, and passed in isolation.

Evidence: three shuffled runs (`--sequence.shuffle`) each passed 15/15, and the full suite has passed repeatedly since. The root cause was not reproduced.

Decision: keep the 3 s timeout as a documented margin (commented in the test) rather than reverting to 1 s and knowingly re-introducing the flake. If it fails again at 3 s, the next step is to trace the pending focus restore from the preceding dialog test.
