# Security considerations

## Authentication & sessions
- bcrypt password hashing (cost 10); JWT (HS256, `jose`) in an **httpOnly, SameSite=Lax, Secure-in-prod** cookie, 7-day expiry, issuer-pinned.
- Role is minted server-side at registration (only `CUSTOMER`/`PROFESSIONAL` selectable — **admin self-assignment is impossible**) and re-checked from the database on every authenticated request (`getActiveUser` detects suspension between requests).
- Edge middleware guards `/customer/*`, `/professional/*`, `/admin/*`, `/onboarding/professional` and bounces role mismatches to their own dashboard.

## Authorization
- Every API handler re-verifies the session — no client-trusted data.
- Booking transitions validate the full `(from, to, role)` triple server-side; only participants (or admin arbitration) can act. Accepting professionals must have the matching skill category.
- Payment confirmation requires a `PAID` record; review requires the review record (state gates, not UI gating).
- Verification documents live outside `public/` and stream only through `/api/files/verification/[id]` after an owner-or-admin check with path-traversal containment (`resolved.startsWith(baseDir)`), `no-store` caching and `nosniff`.

## Input validation & injection
- zod schemas on every mutating endpoint (payloads, query params, uploads).
- Prisma parameterised queries throughout — no string-built SQL.
- Uploads: MIME allowlist per purpose (images for public purposes; +PDF for verification), 5 MB cap, random UUID filenames, purpose-scoped directories.

## Headers & CSP
`next.config.ts` sets CSP (self-default; OSM tiles + Razorpay API allowlisted), `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, HSTS, and `Cache-Control: private, no-store` on `/api/*`.

## Rate limiting & abuse
- Fixed-window limiter per key: login 12/min/IP, register 10/min, AI 12/min per user-or-IP, uploads 20/min, urgent 5/min.
- Duplicate booking guard: one active booking per customer+service (409).
- Race-safe FixNow acceptance via conditional `updateMany` on `status="OPEN"`.
- Idempotent payments keyed by booking (`upsert` + 409 on double pay).
- Suspended accounts are blocked at middleware, session-refresh, and login.

## Privacy
- Professional home coordinates never leave the server; public data exposes locality + service radius only.
- Customer exact addresses shared only with the matched professional (booking detail API gates phone/location fields by role).
- City impact data is anonymized, aggregated, and labelled as seeded demonstration data.
- AI conversations store triage exchanges only; no credentials or documents.

## Audit trail
Append-only `audit_logs` for: verifications, suspensions, dispute arbitration, category/city changes, payment confirmations, document submissions, onboarding. Admin Settings page exposes the stream.

## Known demo-mode caveats
- SQLite lacks native RLS — authorization is application-enforced. The Supabase migration ships **row-level security policies** for the production path.
- Password reset returns the token in the response with an explicit DEMO notice (no email provider); wire an email service before production.
- CSRF: sameSite=Lax + JSON-only APIs + same-origin fetch pattern; for defense-in-depth add double-submit tokens when exposing public API forms.
