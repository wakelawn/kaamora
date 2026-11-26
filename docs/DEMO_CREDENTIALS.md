# Buildathon demo credentials & scenario

## Accounts (development seed only — never use in production)

All passwords: `Demo@1234`

| Role | Email | Notes |
| --- | --- | --- |
| Customer (primary) | `customer@demo.kaamora.in` | Priyanka Sharma, Tarajan — has bookings across the lifecycle |
| Professional (primary) | `professional@demo.kaamora.in` | Bhaskar Neog — verified, plumbing/pump specialist, 4.8★ |
| Administrator | `admin@demo.kaamora.in` | Operations Admin |
| Neighbour customers | `neighbor@demo.kaamora.in` / `neighbor2@demo.kaamora.in` | For Community Fix demos |
| Other professionals | `jitumoni.das@` · `anil.bora@` · `rukminipegu@` · `deep.hazarika@demo.kaamora.in` | Verified, various trades |
| Pending professional | `parash.gogoi@demo.kaamora.in` | **PENDING** — ID document awaiting admin review |

## 10-step demonstration scenario (spec §23)

Best executed with `node scripts/e2e-demo.mjs` (runs all 24 checks automatically), or by hand:

1. **Customer** (`customer@`) — sign in → AI Fix Assistant → type *"My water pump is running but no water is coming into the tank."* → shows Water Pump Repair / urgency / price range.
2. Or describe a *leaking water pipe* → suggested category Plumbing → **Book this service** → fill the booking dialog (address preselects from saved addresses) → booking appears REQUESTED.
3. **Professional** (`professional@`) — Available Jobs shows the request ranked by distance → **Accept job**.
4. **Submit quotation** — labour ₹350 + materials ₹180 → customer notified.
5. **Customer** — My Bookings → approve the ₹530 quotation → **Schedule visit** (pick a slot).
6. **Professional** — My Jobs → *Start — en route* → *Begin work* → *Mark completed* (attach any JPG).
7. **Customer** — booking page → **Pay ₹530 & confirm** (clearly-labelled demo payment) → status PAYMENT_CONFIRMED → **Rate this service** (5★) → REVIEWED.
8. **Administrator** (`admin@`) — Overview charts reflect the new booking/payment; notification stream shows every step.
9. **Community Fix** — Customer creates a group ("tank cleaning"), neighbour account joins → progress bar moves; professional accepts the group and submits a group quotation with per-household shares → each household approves its share → group booking materialises.
10. **FixNow** — seeded open request `FIX-DEMO01` → professional accepts (ETA ≤30 min, booking linked) → continue quotation flow in My Jobs.

Also demonstrate: `parash.gogoi@` uploads a document in onboarding → admin Verifications console → **View** the private document (authorized stream) → Approve → badge goes live and the professional is notified. Admin audit log records the decision.

## Reset

```bash
bun run db:push && bun run db:seed
```
