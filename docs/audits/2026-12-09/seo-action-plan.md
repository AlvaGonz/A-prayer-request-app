# SEO Action Plan — Prayer Board

**Site:** https://prayer-board-virid.vercel.app/  
**Audit:** 2026-12-07 · Health 38/100  
**Recheck:** 2027-01-06

---

## Quick wins (Days 1–7)

### 1. Deploy the SEO build — **Critical**
- **Surface:** Hosting/DNS · **Effort:** Low
- **Why:** `develop` (commit `36d5269`) already contains real `robots.txt`, `sitemap.xml`, per-route metadata, JSON-LD, `X-Robots-Tag` and `/api/og`. Production is serving the old SPA shell.
- **Action:** Merge `develop → main` (or cherry-pick the SEO commit to the production branch) and redeploy Vercel.
- **Verify:** `curl -sI /robots.txt` → `text/plain`; `curl -s /sitemap.xml` starts with `<?xml`; `/api/og` returns `image/png`; homepage HTML contains `application/ld+json` and a static `<h1>`.
- **Leading indicator:** Lighthouse `robots-txt` audit leaves 0; sitemap discovery finds 1 URL.

### 2. Serve real 404s and discovery files — **Critical**
- **Surface:** Codebase/CMS · **Effort:** Low
- **Why:** `/(.*) → /index.html` makes every unknown path `200 text/html`: `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/.well-known/*`, `/nonexistent`.
- **Action:** Deploy `fixes/03-robots-or-llms.txt`; add explicit rewrites for real routes and a 404 for unmatched paths (see the optional section in that file).
- **Verify:** `/nonexistent-xyz` returns 404; `/llms.txt` returns `text/plain` if added; no catch-all 200.
- **Leading indicator:** Crawl space stops being infinite; GSC soft-404 count falls.

### 3. Fix the icon/byte budget — **Critical**
- **Surface:** Codebase/CMS · **Effort:** Low
- **Why:** The 876 KB PNG-in-SVG logo is shown at 38px; logo, `icon-192.svg` and `icon-512.svg` are byte-identical; icons are 78% of 1,685 KiB.
- **Action:** Re-export a real vector or 76px PNG/WebP (~3–8 KB); add distinct 192/512 PNGs; set `Cache-Control: public, max-age=31536000, immutable` on hashed assets.
- **Verify:** Page weight <300 KB; logo transfer <10 KB; Lighthouse performance improves.
- **Leading indicator:** LCP/Speed Index fall; mobile performance >70.

### 4. Add a static H1 and prerender the first page — **Critical**
- **Surface:** Codebase/CMS · **Effort:** Medium
- **Why:** Raw HTML is 0 words, 0 H1, 0 links; the 28 live requests never render for fetch-only crawlers.
- **Action:** Put the wall intro (`<h1>Community Prayer Wall</h1>` + one sentence) in `index.html`; prerender the first 8–10 requests at build time, then hydrate.
- **Verify:** Googlebot/no-JS fetch returns >300 words, one stable H1 and at least 2 H2s.
- **Leading indicator:** Rendered-vs-raw word gap closes; AI/agentic fraction rises from 2/4.

### 5. Fix light-theme contrast — **High**
- **Surface:** Codebase/CMS · **Effort:** Low
- **Why:** Gold `#DDB368` on `#EAEAEA` is 1.63:1 for Sign Up, New Request, active tab, H1 accent and focus ring; dark theme is 8.71:1.
- **Action:** Split the gold token by role; put dark ink on gold surfaces (`#1A1A2E` on `#DDB368`) or darken the gold for text; make the focus ring 3:1.
- **Verify:** Computed contrast ≥3:1 for large text/UI, ≥4.5:1 for body; axe and manual spot-check agree.
- **Leading indicator:** WCAG 1.4.3/1.4.11 findings clear.

### 6. Paste the verified JSON-LD — **High**
- **Surface:** Codebase/CMS · **Effort:** Low
- **Action:** Paste `fixes/01-organization-schema.jsonld` into static `<head>`; confirm the 9 `TO CONFIRM` items with the owner before adding `sameAs`, contact or legal name.
- **Verify:** Rich Results Test parses 2 nodes; no warnings; `grep -c application/ld+json` = 1.
- **Leading indicator:** Entity is machine-readable; AI grounding has an anchor.

---

## Strategic investments (Weeks 2–8)

### 7. Per-route metadata + private-route noindex — **High**
- **Surface:** Codebase/CMS + Hosting/DNS · **Effort:** Low–Medium
- **Action:** Route-specific title/description/canonical; `X-Robots-Tag: noindex, follow` for `/login`, `/register`, `/profile`, `/shared/*`; keep `/shared/` disallowed.
- **Verify:** Each route has unique metadata; private routes are excluded in URL Inspection.
- **Leading indicator:** Impressions land on `/`, not duplicate auth URLs.

### 8. Language coherence — **High**
- **Surface:** Codebase/CMS · **Effort:** Medium
- **Action:** Choose one default language for the served document and align `lang`, metadata and UI; if both languages must rank, create distinct URLs with reciprocal `hreflang` (not one URL).
- **Verify:** Served `lang` matches visible default copy; hreflang self-references valid.
- **Leading indicator:** One language cluster stops cannibalizing the other.

### 9. Trust surface — **High**
- **Surface:** Codebase/CMS · **Effort:** Medium
- **Action:** Publish real About, Privacy, Terms, Contact and moderation/anonymity pages; link them in a persistent footer. The app collects emails and sensitive disclosures.
- **Verify:** Each page has non-empty rendered content and a footer link; privacy policy matches actual data handling.
- **Leading indicator:** E-E-A-T Trust rises from 11/30; AI answers have a citable operator.

### 10. Performance hardening — **High**
- **Surface:** Codebase/CMS · **Effort:** Medium
- **Action:** Preconnect/self-host fonts, reduce 9 weights to 3–4; route-split and defer Sentry; remove unused JS (48%); add `Access-Control-Max-Age` to the API preflight; stop precaching ~4.6 MB of icons in Workbox.
- **Verify:** LCP <2.5s lab/field, TBT <200ms, font blocking <200ms, cache headers correct.
- **Leading indicator:** Mobile performance >85; TTI <3.5s.

### 11. Content and keyword surface — **Medium**
- **Surface:** Codebase/CMS · **Effort:** Medium
- **Action:** Publish a 400–600 word explainer with a stable H1 and question H2s; target `prayer wall app` and Spanish long-tail, not the craft-board head term; add 3 informational pages.
- **Verify:** Each page has a primary intent, unique title/description, and internal links from `/`.
- **Leading indicator:** First non-brand impressions; 22 mapped keywords start matching URLs.

### 12. Brand and off-site entity — **Medium**
- **Surface:** Off-Site Accounts · **Effort:** Medium
- **Action:** Disambiguate “Prayer Board” from `prayerboard.co` (qualified title, About copy, consistent slug); fix the GitHub About (PostgreSQL → MongoDB); earn a few real, followed links; keep the repo README link non-nofollow.
- **Verify:** Brand SERP no longer returns only craft boards/competitor; entity facts agree across GitHub/README/site.
- **Leading indicator:** Branded search impressions; 1–3 followed referring domains.

---

## 30-day recheck protocol

| Check | Success signal |
|---|---|
| Production deploy | Real robots/sitemap/llms, 404s, static H1, JSON-LD, `/api/og` |
| Lighthouse mobile | Performance >70, LCP <4s, TBT <300ms, robots-txt pass |
| No-JS crawl | >300 words, 1 stable H1, 2+ H2s, 8+ request cards |
| Metadata | Unique title/description/canonical per route; private routes noindex |
| Contrast | ≥3:1 UI, ≥4.5:1 body |
| AI grounding | 6 queries re-run; at least 1 citation or branded mention |
| Backlinks | 1–3 followed referring domains (currently 0) |

**Dependencies:** Deploy is a hard prerequisite for checks 1–6. Content/prerender depends on the Hallmark redesign landing; re-run the full audit after that deploy.
