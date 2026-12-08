# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Community members** who want to share a prayer request, pray for others, comment, and see answers. They use the app on a phone, often in Spanish.
- **Guests** who read the wall or leave a comment without an account.
- **Request authors** who want to mark a prayer answered with a testimony and share it through a link.
- **Moderators/admins** who hide, archive or restore content.

(inferred from the repository and shipped UI; the owner was unavailable to confirm)

## Product Purpose

Prayer Board ("Muro de Oración") is a bilingual community prayer wall. People post prayer requests, pray for them, encourage each other in comments, share a request by link, and mark requests answered. Success is a person feeling accompanied: posting is easy, praying is one tap, and the community's care is visible.

## Positioning

A reverent, bilingual, guest-friendly prayer wall where a stranger can pray without an account and a member can carry a request from open to answered with a testimony. It is not a church management system, a social network or a charity; it is a personal project.

## Operating Context

- Progressive web app, mobile-first, dark sanctuary surface with a light theme.
- Frontend on Vercel; Express + MongoDB API on Render.
- Spanish is the served document language; English is a selectable locale.
- Anonymous posting and guest comments are first-class.
- Sensitive disclosures (health, family) are common; tone and privacy matter.

## Capabilities and Constraints

- Prayer requests with status open/answered/archived/hidden, prayed and comment counts, share tokens.
- JWT accounts, guest comment identity, admin moderation.
- No real-time push; success feedback is a local toast.
- Tech: React 19 + Vite 7 PWA, TanStack Query, Radix UI, Framer Motion, i18next; Express 5 + Mongoose 9.
- No payment, no products, no location.

## Brand Commitments

- Name: Prayer Board; Spanish name Muro de Oración.
- Gold-on-dark reverent identity; Playfair Display headings with Fira Sans body.
- Bilingual EN/ES parity.

## Evidence on Hand

- Live prayer requests and comments in the production database (roughly 28 open requests at the time of writing).
- Real user testimonies only when an author marks a request answered.
- No logos, testimonials, prices or metrics that may be fabricated.

## Product Principles

1. **Reverence over novelty.** Calm, quiet, and respectful of the subject.
2. **Low friction to care.** Praying is one tap; posting and commenting stay short.
3. **Bilingual parity.** Every surface works in Spanish and English; Spanish leads.
4. **Privacy by restraint.** Show only what is needed; never leak guest identity.
5. **Accessible by default.** Keyboard, contrast, reduced motion and real states.

## Accessibility & Inclusion

WCAG 2.2 AA target: visible focus, contrast, touch targets, reduced motion, and content visible without JavaScript where practical.

(inferred from the code and the design system; the owner was unavailable to confirm)
