# Deployment

## Option A — Local development

- SQLite at `db/custom.db` via Prisma; dev server on port 3000.
- `bun run db:push && bun run db:seed && bun run dev`

## Option B — Production Container (Railway, Render, or Docker + Persistent Volume)

This repo includes a production multi-stage `Dockerfile`, `docker-entrypoint.sh`, `railway.toml`, and `render.yaml` designed for single-container deployment with a persistent disk mounted at `/data`.

### How it works

- **Standalone Next.js + Bun**: Builds with `NODE_ENV=production` (`typescript.ignoreBuildErrors: false`), copies `.next/standalone`, `.next/static`, `public`, and Prisma runtime into a slim `oven/bun:1-debian` image.
- **Persistent storage (`/data`)**: `docker-entrypoint.sh` creates `/data/db`, `/data/uploads`, and `/data/public-uploads`, symlinks `public/uploads` to `/data/public-uploads` so user avatars/portfolio/booking photos survive redeploys, and applies the Prisma schema via `bunx prisma db push --skip-generate`.
- **Healthcheck**: `GET /api/health` runs `SELECT 1` against the database and returns `200 { ok: true, status: "healthy" }` (or `503` if DB is unreachable).
- **Production UI & security**: Demo credential boxes and buildathon banners are automatically hidden when `NODE_ENV=production` (unless `NEXT_PUBLIC_DEMO_MODE=true` is explicitly set). `AUTH_SECRET` is required and fails closed if missing.

### 1. Deploy to Render Free ($0/month) + Free Postgres (Neon or Supabase)

1. Create a free PostgreSQL database on [Neon](https://neon.tech) or [Supabase](https://supabase.com) and copy the `postgresql://...` connection string.
2. Push the repository to GitHub (`git push origin main`).
3. In Render, click **New + → Web Service**, select the repo, choose **Docker**, and pick the **Free ($0/month)** plan.
4. Set environment variables:
   - `NODE_ENV=production`
   - `DATABASE_URL=<your postgresql://... connection string>`
   - `UPLOAD_DIR=/tmp/uploads`
   - `AUTH_SECRET` (click **Generate**)
   - `AUTO_SEED=true` (seeds Jorhat cities/categories automatically on first boot if the DB is empty)
5. Set **Health Check Path** to `/api/health` and click **Deploy web service**.
6. `docker-entrypoint.sh` automatically switches Prisma to `postgresql`, pushes the schema, and seeds on first boot. *(Note: uploaded files on `/tmp` or container disk are ephemeral on Render Free; use a persistent `/data` disk on Starter or external object storage for permanent uploads.)*

### 2. Deploy to Render Paid (Blueprint with Persistent Disk)

1. Push the repository to GitHub.
2. In Render, choose **New → Blueprint** and select the repo (`render.yaml` is detected automatically).
3. Render provisions the Docker web service, attaches a 5 GB persistent disk at `/data`, sets `DATABASE_URL=file:/data/db/custom.db` and `UPLOAD_DIR=/data/uploads`, generates `AUTH_SECRET`, and monitors `/api/health`.
4. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` if using live/test Razorpay checkout.

### 2. Deploy to Railway

1. Create a new Railway project from the GitHub repo (`railway.toml` configures the `DOCKERFILE` builder and `/api/health` healthcheck).
2. Attach a **Volume** mounted at `/data`.
3. Set environment variables:
   - `NODE_ENV=production`
   - `DATABASE_URL=file:/data/db/custom.db`
   - `UPLOAD_DIR=/data/uploads`
   - `AUTH_SECRET=<output of openssl rand -hex 32>`
   - `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` (optional)

### 3. Deploy with Docker directly

```bash
docker build -t kaamora:prod .
docker run -d --name kaamora \
  -p 3000:3000 \
  -v kaamora_data:/data \
  -e NODE_ENV=production \
  -e DATABASE_URL="file:/data/db/custom.db" \
  -e UPLOAD_DIR="/data/uploads" \
  -e AUTH_SECRET="$(openssl rand -hex 32)" \
  kaamora:prod
```

### Seeding initial reference data

On a fresh production volume, run the seed script once inside the running container (or change demo passwords / remove demo users before opening to the public):

```bash
bun scripts/seed.ts
```

## Option C — Serverless / Managed Postgres (Vercel + Supabase)

1. **Supabase project** → copy the connection string (pooler port 6543 for serverless).
2. **Apply the production schema**: `supabase/migrations/0001_init.sql` (tables, enums, PostGIS geometry columns, GIST indexes, RLS policies, triggers). Run in the Supabase SQL editor or `supabase db push`.
3. **Seed reference data** (cities, localities, categories, services) — run `DATABASE_URL=... bun scripts/seed.ts`. Set all demo users' passwords to fresh values; delete demo rows before launch.
4. **Vercel project** → import the repo, set environment variables from `.env.example`:
   - `DATABASE_URL` (Supabase pooler URL)
   - `AUTH_SECRET` (`openssl rand -hex 32`)
   - `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`
   - `UPLOAD_DIR` → replace private-file storage with Supabase Storage (private bucket + signed URLs); `src/app/api/files/verification/[id]` is the single choke point to swap.
5. **Post-deploy checklist**
   - [ ] `AUTH_SECRET` rotated, `.env` not committed
   - [ ] Prisma `db push` / migrations applied, reference data seeded
   - [ ] Razorpay webhook endpoint configured + secret verified (`PUT /api/payments/razorpay`)
   - [ ] Healthcheck `/api/health` returning `200`
   - [ ] Smoke: register → book → quote → approve → pay → review; admin verification round-trip

### Switching to PostGIS

`0001_init.sql` already models `localities(lat lng)`, booking addresses and professional bases as `geometry(Point, 4326)` with GIST indexes. Swap the haversine helpers for `ST_DWithin`/`<->` KNN queries in `src/app/api/professionals/route.ts` and `src/features/bookings` — the function signatures are the same.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `P1001` can't reach DB | wrong `DATABASE_URL` or unmounted `/data` | verify volume mount at `/data` and `DATABASE_URL` |
| 429 on login | per-IP rate limit (12/min) | wait or raise limit in `src/lib/api.ts` |
| AI 500 with photo >4.5 MB | body cap | client downscales to 1024px; check upload size |
| Map tiles blocked | CSP | `img-src` already allows OSM tiles — verify domain |
| Leaflet `window is not defined` | SSR import | keep the `city-map-lazy` dynamic wrapper |
