# KAAMORA — Making Local Work.

Hyperlocal service marketplace for India's Tier 2 & Tier 3 cities, starting with **Jorhat, Assam**. Connects households, businesses and communities with trusted local professionals — with AI triage, community group bookings, an urgent-repair network and a portable Digital Passport for workers.

![brand](public/brand/logo-horizontal.svg)

---

## Quick start

```bash
bun install            # dependencies
bun run db:push        # create SQLite schema (Prisma)
bun run db:seed        # seed Jorhat demo data
bun run dev            # http://localhost:3000 (managed by the sandbox)
```

Demo accounts (development only, password `Demo@1234` for all):

| Role | Email |
| --- | --- |
| Customer | `customer@demo.kaamora.in` |
| Professional | `professional@demo.kaamora.in` |
| Administrator | `admin@demo.kaamora.in` |
| Extra neighbours | `neighbor@demo.kaamora.in`, `neighbor2@demo.kaamora.in` |

Other demo professionals: `jitumoni.das@`, `anil.bora@`, `rukminip@` (oops — `rukminipegu@`), `deep.hazarika@`, `parash.gogoi@demo.kaamora.in` (Parash is **pending verification** for the admin demo).

## What's inside

- **Landing page** — 10 sections per spec: sticky nav, split hero with city selector + search, 12-category service grid, interactive AI Fix Assistant, Community Fix with live progress, How-it-works scroll animations (GSAP), Find Work, Trust & Safety, Leaflet city-impact map (labelled demo data), FAQ, footer.
- **Auth** — email/password with bcrypt + JWT (jose) httpOnly sessions, three roles, edge middleware RBAC, password reset (demo-mode token disclosure), professional onboarding with private document upload.
- **Booking lifecycle** — `REQUESTED → ACCEPTED → QUOTATION_SUBMITTED → QUOTATION_APPROVED → SCHEDULED → PROFESSIONAL_EN_ROUTE → IN_PROGRESS → COMPLETED → PAYMENT_CONFIRMED → REVIEWED` plus `CANCELLED / REJECTED / DISPUTED / RESCHEDULED`. Server-side transition engine with role checks, timeline history, line-item quotations (server-computed totals), demo payments, reviews with aggregate rating recompute.
- **AI Fix Assistant** — multimodal (text/photo/voice) via `z-ai-web-dev-sdk`, strict JSON schema validation, emergency detection (fire/gas/live-wire → hotlines, never repair instructions), rule-based fallback, rate limiting, persisted conversation history.
- **Community Fix** — group requests, join with dedupe + capacity, shareable invite links, professional self-assignment, single group quotation with per-household shares, share approval, coordinated group booking creation.
- **FixNow** — urgent network for burst pipes, electrical outages, pump/lock/appliance failures; category whitelist, distance-ranked professionals, race-safe exclusive acceptance (`updateMany` guard on `OPEN`), arrival window from real distance, linked booking continues the normal lifecycle.
- **Digital Passport** — worker ID, verified skills, ratings, portfolio, QR code linking to the public profile `/p/[passportCode]` (no phone/home address/documents ever public).
- **Admin** — verification console with authorized private-doc viewer, user suspension, bookings/community/urgent monitors, category manager, city enablement, analytics charts (Recharts), payments ledger, dispute arbitration (resume-or-cancel), platform-wide notification stream, append-only audit log.
- **Platform** — PWA (manifest + static-asset service worker), security headers (CSP/HSTS/nosniff/frame-deny), per-route rate limiting, idempotent payment records, zod validation everywhere.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn/ui · GSAP + Framer Motion · Lucide · React Hook Form + Zod · Prisma (SQLite demo) · Leaflet/OpenStreetMap · Recharts · `z-ai-web-dev-sdk` (server-side AI) · qrcode.

## Demo-mode integrations (clearly labelled, not faked as configured)

| Integration | Status in this build |
| --- | --- |
| Database | SQLite via Prisma (sandbox). Production path: PostgreSQL + PostGIS DDL in `supabase/migrations/`. |
| Payments | Demo payment flow works end-to-end; Razorpay order/signature-verify implemented at `src/app/api/payments/razorpay` and activates with `RAZORPAY_KEY_ID/SECRET`. |
| Email/SMS | Password-reset link is returned in the API response in demo mode with an explicit notice. |
| Geospatial | Haversine in app code; PostGIS + RLS provided for Supabase deployment. |

## Repository layout

```
src/
  app/            (marketing) / (auth) / customer / professional / admin / onboarding / api/
  components/     ui (shadcn) · layout · marketing · booking · services · dashboards
  features/       ai-assistant · bookings (state machine engine) · community · professionals · dashboards
  lib/            auth · constants (state machine) · geo · api helpers · audit · notify
  schemas/        zod validation
  middleware.ts   edge RBAC
prisma/           schema.prisma
scripts/          seed.ts · e2e-demo.mjs · gen-brand-assets.mjs
supabase/         migrations (Postgres + PostGIS + RLS path)
docs/             architecture, demo, deployment, security, testing
tests/            vitest unit tests
```

## Verification performed

- `bunx tsc --noEmit` — clean (project source)
- `bun run lint` — 0 errors
- `bunx vitest run` — 17/17 unit tests (state machine, AI fallback, geo, code generators)
- `node scripts/e2e-demo.mjs` — **24/24** golden-path checks (full lifecycle, RBAC, duplicate guards, FixNow exclusivity, community joins, admin visibility)
- Every page route smoke-tested 200 with real sessions for all three roles.

See `docs/` for architecture diagrams (Mermaid), security notes, deployment and the demo script.
