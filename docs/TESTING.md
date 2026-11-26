# Testing

## What runs automatically

| Suite | Command | Status at hand-over |
| --- | --- | --- |
| Unit (vitest) | `bunx vitest run` | **17/17 passed** |
| Type check | `bunx tsc --noEmit` | clean (project source) |
| Lint | `bun run lint` | 0 errors (1 known false-positive warning: react-hook-form interop) |
| E2E golden path | `node scripts/e2e-demo.mjs` | **24/24 passed** |
| Page smoke (all roles) | curl with session jars | every dashboard/admin/marketing route 200 |
| Production build | `next build` | not run in sandbox (dev-server environment; skill forbids `bun run build` here) |

## Unit coverage (`tests/`)
- **State machine** — full happy path with correct role attribution, role guards (customer can't accept/complete, professional can't approve quotes/pay), step-skipping blocked, cancellation/dispute/reschedule exits, admin-only arbitration, terminal states.
- **AI fallback engine** — demo pump scenario classification, plumbing/electrical mapping + safety notices, emergency detection (smoke/gas/live wire → hotline + no repair instructions), handyman fallback, schema-valid output for arbitrary input.
- **Geo** — Jorhat→Titabor real-world distance sanity (15–25 km), zero-distance, urgency bandboxes.
- **Code generators** — collision-safety (500 draws), `KMB-/CFX-/FIX-` prefixes.

## E2E coverage (`scripts/e2e-demo.mjs`) — 24 checks
Auth ×3 roles · AI triage · booking create · duplicate 409 · accept · quotation submit (server-computed ₹530) · illegal-transition 409 · quotation approval · schedule · en-route · in-progress · complete · demo payment · payment confirm · review → REVIEWED · community create · join · duplicate join 409 · FixNow exclusive accept (ETA) · second-accept blocked · admin notification stream · admin page render · customer blocked from /admin (307) · anonymous API 401.

Two real bugs were found and fixed by this suite during development: professionals couldn't accept unassigned bookings (participant check), and ACCEPTED didn't assign `professionalId`.

## Playwright (configured, not executed)
The sandbox runs a single managed dev server without the Playwright browser cache; adding a full browser download was out of budget. To enable:
```bash
bun add -d @playwright/test && bunx playwright install chromium
```
Suggested specs mirror the E2E script's checks plus responsive nav and axe-core accessibility runs on `/`, `/services`, `/login`.

## Manual accessibility spot checks (performed)
- Keyboard focus rings visible (`:focus-visible` 2px lime) across nav, dialogs, forms.
- `aria-pressed` on toggle chips, `aria-current` on sidebar links, labelled selects, `role="radiogroup"` star rating, skip-free tab order on booking dialog.
- `prefers-reduced-motion` disables GSAP timelines and floating animations; booking actions never depend on animation state.
- Mobile bottom nav (5 items, ≥56px targets) + safe-area padding; sticky footer pattern (`min-h-screen flex flex-col` + `mt-auto`).
