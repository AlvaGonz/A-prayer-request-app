# ADR 0001 — Spanish-first document language

**Status:** Accepted (2026-12-07)

## Context

The app is bilingual EN/ES. The served document said `lang="es"` with Spanish metadata, but the UI defaulted to English and the single URL had no hreflang. Search and AI crawlers saw a contradictory language signal, and the English and Spanish keyword clusters cannibalized the same page.

## Decision

The served document, static metadata and default UI are **Spanish**. English remains a selectable locale; a saved `prayerBoard_language` choice is honored. Distinct `/en` and `/es` URLs with reciprocal hreflang are deferred until there is a content reason to split the page.

## Consequences

- `html lang`, static title/description/OG, per-route head tags and the static H1 are Spanish.
- New visitors land in Spanish; English members keep their saved choice.
- The Spanish cluster is the primary ranking target; English remains a UI locale, not a separate indexable page.
- If English search visibility becomes a goal, add language URLs and hreflang rather than serving both from one URL.
