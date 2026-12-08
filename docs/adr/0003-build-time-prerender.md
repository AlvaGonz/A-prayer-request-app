# ADR 0003 — Build-time prerender of the public prayer wall

**Status:** Accepted (2026-12-07)

## Context

The app is a client-rendered Vite SPA. Production served a 2,386-byte shell with zero words, zero links, zero H1 and zero structured data; the 28 live requests existed only after JavaScript. Fetch-only crawlers, social bots and AI agents saw an empty page, and the LCP element was React-rendered.

## Decision

At build time, fetch the first page of public requests from the live API and inject a static fallback into `dist/index.html` inside `#root`: a stable Spanish H1, a short explainer, and up to 8 public request bodies with counts and dates. Exclude author identities, comments, emails and token-scoped content. If the API is cold or unavailable, inject the static H1 and explainer only. React replaces the fallback on boot.

## Consequences

- Crawlers and agents get real content without an SSR rewrite.
- Builds depend on the API being reachable; the fail-soft fallback keeps deploys green.
- Prerendered content is a snapshot and can lag the live wall until the next build.
- A hidden or deleted request remains in the built HTML until the next deploy; moderation that removes content should trigger a redeploy.
- Public prayer text is copied into the static HTML; this is content already public on the wall, but it must not include identity or comments.
- If the wall later needs per-request SEO, this becomes a server-render or per-route prerender problem.
