# Deployment

## A. Sandbox / demo (current)

- SQLite at `db/custom.db` via Prisma; dev server on port 3000.
- `bun run db:push && bun run db:seed && bun run dev`.

## B. Production path — Vercel + Supabase

1. **Supabase project** → copy the connection string (pooler port 6543 for serverless).
2. **Apply the production schema**: `supabase/migrations/0001_init.sql` (tables, enums, PostGIS geometry columns, GIST indexes, RLS policies, triggers). Run in the Supabase SQL editor or `supabase db push`.
3. **Seed reference data** (cities, localities, categories, services) — adapt `scripts/seed.ts` outputs to SQL, or run the seed script locally pointed at Postgres (`DATABASE_URL=... bun scripts/seed.ts`). Set all demo users' passwords to fresh values; delete demo rows before launch.
4. **Vercel project** → import the repo, set environment variables from `.env.example`:
   - `DATABASE_URL` (Supabase pooler URL)
   - `AUTH_SECRET` (`openssl rand -hex 32`)
   - `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` (test keys first)
   - `UPLOAD_DIR` → replace private-file storage with Supabase Storage (private bucket + signed URLs); `src/app/api/files/verification/[id]` is the single choke point to swap.
5. **Build commands**: `bun install && bunx prisma generate && next build` (output: standalone). Vercel uses its own builder; `bun run build` works locally.
6. **Post-deploy checklist**
   - [ ] `AUTH_SECRET` rotated, `.env` not committed
   - [ ] Prisma `db push` / migrations applied, seed reference data only
   - [ ] Razorpay webhook endpoint configured + secret verified (PUT `/api/payments/razorpay`)
   - [ ] CSP reviewed — tighten `script-src` after verifying no inline needs
   - [ ] Service worker cache version bumped (`kaamora-static-v1`)
   - [ ] Smoke: register → book → quote → approve → pay → review; admin verification round-trip

### Switching to PostGIS

`0001_init.sql` already models `localities(lat lng)`, booking addresses and professional bases as `geometry(Point, 4326)` with GIST indexes. Swap the haversine helpers for `ST_DWithin`/`<->` KNN queries in `src/app/api/professionals/route.ts` and `src/features/bookings` — the function signatures are the same.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `P1001` can't reach DB | wrong `DATABASE_URL` | check pooler vs direct port |
| 429 on login | per-IP rate limit (12/min) | wait or raise limit in `src/lib/api.ts` |
| AI 500 with photo >4.5 MB | body cap | client downscales to 1024px; check upload size |
| Map tiles blocked | CSP | `img-src` already allows OSM tiles — verify domain |
| Leaflet `window is not defined` | SSR import | keep the `city-map-lazy` dynamic wrapper |
