# Prayer Board — Domain Context

A bilingual community prayer wall. Members and guests read prayer requests, respond with a prayer, comment, and share a request; the author can mark a request answered with a testimony.

## Glossary

- **Prayer request** — the public ask a person posts to the wall: body, optional display name, status, counts, timestamps.
- **Prayer response** — one viewer's pray/unpray decision for one request and the resulting count. The count is public; the viewer's decision is persisted in the browser.
- **Intention** — the rotating phrase at the wall lead ("Pray for: …"); it is copy, not a domain object.
- **Shared prayer** — a prayer request reached through a token link. It is public to the token holder and intentionally not indexed.
- **Guest identity** — the browser-persisted identifier that lets a guest edit or delete their own comment without an account. It is a credential and is never returned by the server.
- **Request view** — the shape of a prayer request as one audience sees it: the wall view includes author identity; the shared view withholds it.
- **Answered** — a request status set by its author with an optional testimony, answered time and actor.
- **Moderation** — admin-only hiding/archiving/restoring of requests and comments; not a guarantee of pre-publication review.

## Decisions

Architecture and product decisions that are costly to reverse live in `docs/adr/`.
