# KAAMORA

Local skilled-services marketplace for Tier 2 and Tier 3 cities in India (seeded for Jorhat, Assam). Handles service discovery, AI issue triage, line-item quotations, group bookings, urgent dispatch, and worker digital passports.

## Setup

Requires [Bun](https://bun.sh) (or Node 20+).

```bash
bun install
cp .env.example .env
bun run db:generate
bun run db:push
bun run db:seed
bun run dev
```

App runs at `http://localhost:3000`.

## Environment Variables

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | `file:../db/custom.db` | SQLite path (relative to `prisma/schema.prisma`) or Postgres URL |
| `AUTH_SECRET` | Prod only | Dev fallback | 32+ byte random string (`openssl rand -hex 32`) |
| `UPLOAD_DIR` | No | `./uploads` | Private storage for verification documents |
| `RAZORPAY_KEY_ID` | No | — | Enables Razorpay test/live orders when paired with secret |
| `RAZORPAY_KEY_SECRET` | No | — | Enables HMAC payment verification; otherwise runs in simulated mode |
| `NVIDIA_NIM_API_KEY` | No | — | Enables NVIDIA NIM for the AI Fix Assistant (falls back to rule-based triage) |
| `NVIDIA_NIM_MODEL` | No | `nvidia/nemotron-3.5-super-vl-120b-a12b` | Primary text model ID on NVIDIA NIM |
| `NVIDIA_NIM_VISION_MODEL` | No | `nvidia/nemotron-3.5-super-vl-120b-a12b` | Primary vision model ID on NVIDIA NIM when photos are attached |

## Demo Accounts

Password for all seeded accounts: `Demo@1234`

| Role | Email |
| --- | --- |
| Customer | `customer@demo.kaamora.in` |
| Professional | `professional@demo.kaamora.in` |
| Admin | `admin@demo.kaamora.in` |
| Neighbours (Community Fix) | `neighbor@demo.kaamora.in`, `neighbor2@demo.kaamora.in` |
| Pending verification pro | `parash.gogoi@demo.kaamora.in` |

## Commands

```bash
bun run dev              # Development server on port 3000
bun run build            # Production standalone build
bun run start            # Run production build
bun run lint             # ESLint
bunx tsc --noEmit        # TypeScript check
bunx vitest run          # Unit tests
node scripts/e2e-demo.mjs # End-to-end check against running server
```

## Production Deployment (Option B: Docker / Railway / Render)

Production container configs are included: `Dockerfile`, `docker-entrypoint.sh`, `railway.toml`, `render.yaml`, and `/api/health`.

- Mount a persistent volume at `/data` with `DATABASE_URL=file:/data/db/custom.db`, `UPLOAD_DIR=/data/uploads`, and a generated `AUTH_SECRET`.
- In `NODE_ENV=production`, demo credential banners are hidden automatically unless `NEXT_PUBLIC_DEMO_MODE=true`.
- See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for Railway, Render, Docker, and Vercel + Supabase instructions.

## Structure

```
src/
  app/          App Router pages and API routes
  components/   UI primitives, marketing sections, booking dialogs, dashboard shell
  features/     Booking state machine, AI triage engine, community logic
  lib/          Auth (JWT/bcrypt), Prisma client, geo helpers, rate limiter, audit log
  schemas/      Zod schemas
prisma/         SQLite schema
supabase/       PostgreSQL + PostGIS + RLS migration (production path)
scripts/        Database seed and E2E verification script
tests/          Vitest unit tests
docs/           Architecture, deployment, security, and testing notes
```
