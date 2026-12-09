# Full SEO Audit — Prayer Board

**Site:** https://prayer-board-virid.vercel.app/  
**Audit date:** 2026-12-07  
**Health score:** **38 / 100**  
**Business type:** Community prayer web app (consumer PWA), bilingual EN/ES

---

## Executive verdict

The site is a working product with a healthy API, but it is effectively **invisible to search and AI crawlers** in its current production build.

1. **Production is serving a pre-SEO build.** `robots.txt`, `sitemap.xml`, per-route metadata, JSON-LD, the 1200×630 OG image and `X-Robots-Tag` fixes already exist on `develop` (commit `36d5269`) but are not live. The live bundle is `index-CRuD7zUq.js`; `/api/og` returns `{"error":"Route not found"}`, and `/robots.txt` + `/sitemap.xml` return the SPA HTML shell with `200`.
2. **The shell has no content.** The served HTML is 2,386 bytes with `<div id="root"></div>`, 0 words, 0 links, 0 H1 and 0 structured data. The wall's 28 live requests appear only after JavaScript. Fetch-only crawlers and AI agents get nothing to index or cite.
3. **The product is real; the indexable surface is not.** Lighthouse mobile scores Performance 52 / SEO 92 / Accessibility 100 / Best Practices 100, with LCP 11.5s (93% render delay), TBT 500ms and TTI 11.5s.

Deploying the already-committed SEO work is the single highest-leverage action. Prerendering the first page of requests is the second.

---

## Coverage and data limitations

| Source | Status |
|---|---|
| Pages crawled | **1** (`/`); no internal links in the shell, 0 sitemap URLs |
| HTML pages | 1 (all five routes return the same 2,386-byte shell) |
| Rendered HTML | Captured with Playwright (`render_page.py`) |
| Lighthouse | Local Lighthouse 12.8.2, mobile, simulated Slow 4G / 4× CPU |
| PageSpeed Insights / CrUX | **Unavailable** — HTTP 429, quota `0` (mobile and desktop) |
| GSC / GA4 / URL Inspection | **Unavailable** — no credentials |
| Backlinks | Tier 0 only (Common Crawl + verification crawler); no Moz/Bing/DataForSEO |
| Keyword volumes | **Unmeasured** — `keyword_discover.py` + WebSearch only; all volumes/difficulty `null` |
| AI visibility | Search & Entity Grounding Check (WebSearch Proxy), 6 queries; not a live assistant snapshot |
| WebSearch SERP | Spot-check only, no geo/locale pinning; PAA boxes hidden |

---

## Weighted score

| Category | Score | Weight | Contribution |
|---|---:|---:|---:|
| Technical SEO | 45 | 22% | 9.90 |
| Content Quality | 44 | 23% | 10.12 |
| On-Page SEO | 38 | 20% | 7.60 |
| Schema / Structured Data | 5 | 10% | 0.50 |
| Performance (CWV) | 52 | 10% | 5.20 |
| AI Search Readiness | 29 | 10% | 2.90 |
| Images | 30 | 5% | 1.50 |
| **Health score** | **38** | **100%** | **37.72 → 38** |

Local, e-commerce and maps are **not applicable** (global online PWA; no physical location, products or checkout) and are excluded rather than scored 0.

---

## Top findings

1. **Critical — stale deployment.** The SEO build is in the repo but not live. `/robots.txt`, `/sitemap.xml`, `/llms.txt` and all common sitemap paths return the SPA shell with `200 text/html`. Lighthouse reports 41 robots.txt parse errors.
2. **Critical — no server-rendered content.** 2,386-byte shell, 0 words, 0 links, 0 H1, 0 JSON-LD. The 28 live requests (27 Spanish) never enter the HTML. SXO and agentic both rate this the top blocker.
3. **Critical — LCP 11.5s / TTI 11.5s.** The LCP element is a React-rendered `<p>` tagline; 93% of LCP is render delay. JS boot (265 KB gz, 48% unused), 1.2s script eval and 3.8s main-thread work bound the page. The 11.5s is a Lantern projection; observed unthrottled LCP was 2.08s, but the byte budget is real.
4. **Critical — 1.35 MB of unoptimized icons.** The header logo is an 876 KB PNG-in-SVG shown at 38px; the logo, `icon-192.svg` and `icon-512.svg` are byte-identical. Icons are 78% of page bytes.
5. **High — every route shares the homepage metadata.** `/login`, `/register`, `/profile` and `/shared/:token` carry the same title, description and canonical to `/`, with no noindex signal. Only `/` can rank as itself; the shared token space is unbounded.
6. **High — zero structured data.** No JSON-LD, Microdata or RDFa anywhere, including the rendered DOM and the 796 KB bundle. No Organization, WebSite or WebApplication entity.
7. **High — no trust surface.** No About, Privacy, Terms, Contact or moderation policy, despite collecting emails and sensitive prayer disclosures. E-E-A-T Trust is 11/30.
8. **High — brand collision and language contradiction.** “Prayer Board” is owned by `prayerboard.co` and craft-board SERPs (Amazon kits, Pinterest, Shutterstock). The page says `lang="es"` with Spanish metadata but defaults to an English UI; one URL serves both languages with no hreflang.
9. **High — light-theme contrast.** Gold `#DDB368` on `#EAEAEA` is **1.63:1** for “Sign Up”, “New Request”, the active tab, the H1 accent and the focus ring. Dark theme passes at 8.71:1.
10. **High — floating CTA covers content.** The fixed “New Request” pill overlaps card copy/actions at 768×1024 and 1366×768 and hides a Share button on mobile; 0 overlaps at 1920.

---

## Quick wins

- **Deploy `develop` to production.** It already contains `robots.txt`, `sitemap.xml`, per-route head tags, JSON-LD, `X-Robots-Tag` and `/api/og`.
- Replace the 876 KB logo and duplicate 192/512 icons with real vector/PNG assets under 10 KB each; add immutable cache headers.
- Fix the light-theme gold token so CTAs and focus rings clear 3:1 (use the dark-theme pairing).
- Add a static H1 and the first page of requests to the served HTML before hydration.
- Paste the verified Organization + WebSite JSON-LD into `index.html <head>`.
- Add `X-Robots-Tag: noindex, follow` for `/login`, `/register`, `/profile`, `/shared/*`; return real 404s for unknown paths.

---

## Keyword opportunities

22 rows across 7 clusters (EN product, EN church use case, EN how-to, answered prayers, ES muro de oración, ES peticiones, brand/terminology). **All volumes, difficulty scores and positions are `null`** — no GSC/DataForSEO/Ahrefs.

Key insight: “prayer board” / “muro de oración” SERPs are dominated by **Pinterest/YouTube DIY craft boards**, not products. Products surface under `prayer wall` + software modifiers. Recommended category term: **`prayer wall app`**; reserve “Prayer Board” for the brand.

SERP-inferred competitor set: `prayer-wall.app`, `prayerplatform.org`, `upliftprayer.com`; adjacent `prayingwall.com` already advertises EN/ES. All three win on indexable surface area; none on product depth.

**12 PAA/questions**, all `answered_on_site: false` (question-mining fallback; live PAA box hidden in WebSearch). **10 content gaps**, 2 Critical: a crawlable product page and per-language URLs.

---

## AI and agent readiness

- **GEO 10/100** (citability 5, structure 10, multi-modal 10, authority 5, technical 20).
- **Agentic 48/100** heuristic; Lighthouse Agentic Browsing **2/4** mobile and desktop.
- AI crawlers are **not blocked** — no robots group disallows GPTBot, OAI-SearchBot, ClaudeBot, Claude-SearchBot, PerplexityBot or Google-Extended. The problem is the empty shell.
- `llms.txt`, `/ai.txt`, `/.well-known/*` and `/index.md` all return the same 200 HTML shell.
- **0/6** Search & Entity Grounding queries appeared or cited the domain, including the exact-hostname query. “Prayer Board” is owned by `prayerboard.co`.
- Off-site entity is thin and contradictory: GitHub repo About says PostgreSQL, README/AGENTS.md say MongoDB; brand vs repo slug `A-prayer-request-app` vs “Muro de Oración”; no YouTube/X/LinkedIn-company/Wikidata.

---

## Ready-to-paste fix kit

All files are in `fixes/`:

| File | Purpose |
|---|---|
| `01-organization-schema.jsonld` | Verified Organization + WebSite `@graph`; 9 `TO CONFIRM` items, no invented facts |
| `03-robots-or-llms.txt` | `robots.txt` + one-URL `sitemap.xml` + optional explicit 404 rewrites |
| `04-titles-and-descriptions.csv` | Three verified per-route metadata rows (≤60/160 chars) |
| `README.md` | Deploy order and notes |
| `05-copy-and-offsite.md` | Trust-page and brand-disambiguation guidance |

No ratings, prices, testimonials, addresses or `sameAs` were invented.

---

## Category findings

### Technical SEO — 45/100

Critical: stale deploy. High: SPA-shell robots/sitemap; one metadata set for every route; 100% client rendering (0 raw words/links/H1); poor mobile CWV. Medium: soft 404s for unknown paths; `lang="es"` vs English UI; no live structured data; five security headers missing; www TLS mismatch. Works: TLS 1.3, strong HSTS, single-hop HTTPS, mobile viewport/target-size/font-size, no mixed content.

### Content Quality — 44/100

E-E-A-T 30/100 (Trust 11/30, Expertise 7/25, Authoritativeness 4/25, Experience 8/20). Managed copy is 25 words; live re-render is 468 words, ~443 anonymous UGC. No About/author/org/contact/moderation; only H1 rotates; no H2/H3. Metadata duplicated across every route; `/login` and `/register` indexable. Search intent is product-only; AI citation readiness 15/100. Trust gap is the top blocker.

### On-Page SEO — 38/100

All routes share one title/description/canonical; private routes have no noindex; the H1 rotates; `lang` disagrees with the UI; no H2/H3; raw HTML has 0 headings. Title 30 chars, description 94 chars — lengths are fine, but they are brand-first and identical everywhere.

### Schema — 5/100

0 JSON-LD, 0 Microdata, 0 RDFa. No Organization, WebSite, WebApplication or BreadcrumbList. No invalid markup and no fake ratings to clean up. Fix: paste the verified `Organization` + `WebSite` graph into static `<head>`, not React-injected.

### Performance — 52/100

LCP 11.5s, TBT 500ms, TTI 11.5s, FCP 3.1s, Speed Index 5.9s, CLS 0.0003. 1,685 KiB total; 78% icons. Fonts: `@import` inside the bundle, 998ms blocking, 9 weights, no preconnect. JS: 265 KB gz, 48% unused, 1.2s eval, 3.8s main thread; `Sentry.init()` before `createRoot`. API preflight 1,044ms with no `Access-Control-Max-Age`. All assets `max-age=0, must-revalidate`; Workbox precaches ~4.6 MB.

### Images — 30/100

876 KB PNG-in-SVG logo; duplicate 192/512 icons; OG image 512×512 while `summary_large_image` expects 1200×630; `/api/og` 404 live; manifest SVG-only. No CLS from images and no missing alt in the rendered app.

### AI Search Readiness — 29/100

See AI/agent readiness above. The two P0s are no server-rendered content and no robots policy. P1s: catch-all 200s, no Markdown delivery, no Content-Signal, no WebMCP tools.

---

## Supplementary

- **SXO 35/100** — page type is aligned (8/8 SERP results are prayer-wall tools), but the tool output never renders; personas: poster 57, Spanish believer 45, leader 23, researcher 19, craft searcher 9 (weighted 43). Weakest in-scope: church leader; systemic weakness: Trust.
- **Visual 62/100** — 11 screenshots; contrast 1.63:1 in light theme; floating CTA overlaps; rotating H1; no-JS body renders zero text; targets ≥24px pass.
- **Backlinks — insufficient data** (tier 0). Common Crawl: not crawled. Only verified link is the project’s own GitHub README, `rel=nofollow`; 0 followed inbound links measured. No DA/PA invented.
- **Google data 28/100 subscore** — no GSC/GA4/CrUX; PSI 429. Lab evidence only.
- **Local / E-commerce / Maps — N/A** with evidence; no GBP, no products, no location.

---

## 30-day recheck protocol (2027-01-06)

1. Re-run Lighthouse mobile; compare LCP/TBT/TTI after deploy and icon/font fixes.
2. `curl` `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/nonexistent`; confirm content-type and 404s.
3. Validate JSON-LD in Rich Results Test; confirm one stable H1 in no-JS HTML.
4. Re-run the 6 WebSearch grounding queries; check brand disambiguation.
5. Re-check light-theme contrast and floating CTA overlap at 768/1366.
6. Add GSC/GA4/CrUX credentials when available; re-score with field data.
