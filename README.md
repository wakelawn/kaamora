# KAAMORA — Making Local Work.

Hyperlocal service marketplace for India's Tier 2 & Tier 3 cities, starting with **Jorhat, Assam**. Connects households, businesses and communities with trusted local professionals — with AI triage, community group bookings, an urgent-repair network and a portable Digital Passport for workers.

![brand](public/brand/logo-horizontal.svg)

---

## Quick start

```bash
bun install            # dependencies
bun run db:generate    # generate Prisma Client
bun run db:push        # create SQLite schema (Prisma)
bun run db:seed        # seed Jorhat demo data
bun run dev            # http://localhost:3000
```

### Environment variables

Copy `.env` (and keep secrets out of version control in production):

- `DATABASE_URL` — SQLite path for local development (`"file:../db/custom.db"`) or PostgreSQL pooler URL for Supabase.
- `AUTH_SECRET` — **Required in production** (32+ random bytes, e.g. `openssl rand -hex 32`). Development falls back to a local-only secret.
- `UPLOAD_DIR` — Optional private directory for verification documents (defaults to `./uploads`).
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — Optional Razorpay test/live keys; without them, payments run in clearly labelled demo mode.

Demo accounts (development only, password `Demo@1234` for all):

| Role | Email |
| --- | --- |
| Customer | `customer@demo.kaamora.in` |
| Professional | `professional@demo.kaamora.in` |
| Administrator | `admin@demo.kaamora.in` |
| Extra neighbours | `neighbor@demo.kaamora.in`, `neighbor2@demo.kaamora.in` |

Other demo professionals: `jitumoni.das@`, `anil.bora@`, `rukminipegu@`, `deep.hazarika@`, `parash.gogoi@demo.kaamora.in` (Parash is **pending verification** for the admin demo).

## What's inside

- **Landing page** — Dark emerald-teal frosted-glass design (`#031314`, `#0B2B26`, `#163832`, `#235347`, `#8EB69B`, `#DAF1DE`), interactive `<GradientASCII />` full-page backdrop, `<ParticleText />` hero headline, `<PillNav />` navigation, drag-to-explore trade carousel, numbered directory (`01`–`12`), AI Fix Assistant, Community Fix, How it works, Trust & Safety, Leaflet city-impact map, and FAQ.
- **Auth** — email/password with bcrypt + JWT (`jose`) `httpOnly` sessions, three roles, edge middleware RBAC, password reset (dev-only token disclosure), professional onboarding with private document upload.
- **Booking lifecycle** — `REQUESTED → ACCEPTED → QUOTATION_SUBMITTED → QUOTATION_APPROVED → SCHEDULED → PROFESSIONAL_EN_ROUTE → IN_PROGRESS → COMPLETED → PAYMENT_CONFIRMED → REVIEWED` plus `CANCELLED / REJECTED / DISPUTED / RESCHEDULED`. Server-side transition engine with role checks, timeline history, line-item quotations (server-computed totals), demo/Razorpay payments, and reviews with aggregate rating recomputation.
- **AI Fix Assistant** — multimodal (text/photo/voice) via `z-ai-web-dev-sdk`, strict JSON schema validation, emergency detection (fire/gas/live-wire → hotlines, never repair instructions), rule-based fallback, rate limiting, and persisted conversation history.
- **Community Fix** — group requests, join with dedupe + capacity, shareable invite links, professional self-assignment, single group quotation with per-household shares, share approval, and coordinated group booking creation.
- **FixNow** — urgent network for burst pipes, electrical outages, and pump/lock/appliance failures; category whitelist, distance-ranked professionals, race-safe exclusive acceptance (`updateMany` guard on `OPEN`), arrival window from real distance, and linked booking lifecycle.
- **Digital Passport** — worker ID, verified skills, ratings, portfolio, and QR code linking to the public profile `/p/[passportCode]` (no phone, home address, or documents exposed).
- **Admin** — verification console with authorized private-doc viewer, user suspension, bookings/community/urgent monitors, category manager, city enablement, analytics, payments ledger, dispute arbitration, platform-wide notification stream, and append-only audit log.

## Security hardening

- Production fails closed if `AUTH_SECRET` is unset (`src/lib/auth.ts`, `src/middleware.ts`).
- Razorpay callback verification requires signature fields when `RAZORPAY_KEY_SECRET` is configured and uses `crypto.timingSafeEqual`.
- Password reset tokens are never returned in API responses in production, and suspended accounts cannot obtain sessions via reset confirmation.
- Verification document references are strictly UUID-validated and path-traversal-guarded against `UPLOAD_DIR`.
- Dispute creation enforces booking/community participation before creating a dispute record.
- Production `500` responses redact internal error messages.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn/ui · WebGL2 (`GradientASCII`) · Canvas2D (`ParticleText`) · GSAP + Framer Motion · Lucide · React Hook Form + Zod · Prisma (SQLite demo / PostgreSQL + PostGIS) · Leaflet/OpenStreetMap · `z-ai-web-dev-sdk` · `qrcode`.

## Repository layout

```
src/
  app/            (marketing) / (auth) / customer / professional / admin / onboarding / api/
  components/     ui (shadcn) · layout · marketing (PillNav, Hero, ParticleText, GradientASCII, TradeCarousel, ServicesDirectory) · booking · services · dashboards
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

## Verification

```bash
bunx tsc --noEmit      # TypeScript check
bun run lint           # ESLint
bunx vitest run        # Unit tests (17/17)
bun run build          # Production build
```
