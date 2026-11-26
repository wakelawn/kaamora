# KAAMORA — System Architecture

## High-level architecture

```mermaid
flowchart LR
  subgraph Client["Browser / PWA"]
    UI["Next.js App Router\nRSC + Client Components"]
    SW["Service Worker\nstatic assets only"]
    Map["Leaflet + OpenStreetMap"]
    Voice["Web Speech API"]
  end

  subgraph Server["Next.js server (port 3000)"]
    MW["Edge middleware\nJWT verify + RBAC"]
    RSC["Server Components\n(direct Prisma reads)"]
    API["Route Handlers\n/api/*"]
    FE["features/\nbooking engine · community · AI"]
  end

  subgraph Data
    DB[("Prisma + SQLite\n(demo) / PostgreSQL + PostGIS (prod)")]
    FS[("uploads/\nprivate verification docs")]
    AI["z-ai-web-dev-sdk\nmultimodal LLM + vision"]
  end

  Client -->|HTTPS| MW --> RSC
  MW --> API --> FE --> DB
  FE --> AI
  FS -->|authorized stream| API
  UI -.->|relative /api paths| API
```

- **Reads** go through React Server Components querying Prisma directly (fast, no client waterfalls).
- **Writes** go through `/api/*` route handlers that re-verify the session, validate with zod, and execute the relevant feature service (booking engine, community, urgent, payments).
- **Authorization** is enforced twice: edge middleware for route prefixes, and per-handler role/participant checks. Admin-only handlers call `requireRole("ADMIN")`.
- **The booking state machine is the single source of truth** — pages and UI actions map onto it; nothing writes `booking.status` directly except the engine and the community-group service.

## Booking lifecycle

```mermaid
stateDiagram-v2
  [*] --> REQUESTED
  REQUESTED --> ACCEPTED: professional (skill-matched)
  REQUESTED --> REJECTED: professional
  REQUESTED --> CANCELLED: customer
  ACCEPTED --> QUOTATION_SUBMITTED: professional
  QUOTATION_SUBMITTED --> QUOTATION_APPROVED: customer
  QUOTATION_SUBMITTED --> CANCELLED: customer
  QUOTATION_APPROVED --> SCHEDULED: customer / professional (datetime)
  SCHEDULED --> PROFESSIONAL_EN_ROUTE: professional
  SCHEDULED --> RESCHEDULED: either party
  RESCHEDULED --> SCHEDULED: either party
  PROFESSIONAL_EN_ROUTE --> IN_PROGRESS: professional
  IN_PROGRESS --> COMPLETED: professional (+ completion photos)
  COMPLETED --> PAYMENT_CONFIRMED: customer (requires PAID payment record)
  PAYMENT_CONFIRMED --> REVIEWED: customer (requires review record)
  IN_PROGRESS --> DISPUTED: customer
  COMPLETED --> DISPUTED: customer
  DISPUTED --> IN_PROGRESS: admin arbitration
  DISPUTED --> CANCELLED: admin arbitration
```

Rules enforced server-side (`src/lib/constants.ts` + `src/features/bookings/service.ts`):
- every transition writes `booking_status_history` and notifies the counterparty;
- `COMPLETED` increments the professional's job counter;
- payment gate: `PAYMENT_CONFIRMED` requires a `PAID` payment (demo or Razorpay-verified, idempotent by `bookingId`);
- review gate: `REVIEWED` requires a submitted review, which recomputes the professional's aggregate rating.

## Database relationships (core)

```mermaid
erDiagram
  USER ||--o| PROFESSIONAL_PROFILE : "role=PROFESSIONAL"
  USER ||--o{ BOOKING : "customer"
  USER ||--o{ CUSTOMER_ADDRESS : owns
  USER ||--o{ NOTIFICATION : receives
  CITY ||--o{ LOCALITY : contains
  LOCALITY ||--o{ BOOKING : scoped
  SERVICE_CATEGORY ||--o{ SERVICE : groups
  SERVICE_CATEGORY ||--o{ PROFESSIONAL_SKILL : enables
  PROFESSIONAL_PROFILE ||--o{ PROFESSIONAL_SKILL : has
  PROFESSIONAL_PROFILE ||--o{ PROFESSIONAL_DOCUMENT : "private"
  PROFESSIONAL_PROFILE ||--o{ BOOKING : fulfils
  BOOKING ||--o{ BOOKING_STATUS_HISTORY : timeline
  BOOKING ||--o{ QUOTATION : "line items"
  BOOKING ||--o| PAYMENT : "idempotent"
  BOOKING ||--o| REVIEW : "unique"
  BOOKING ||--o| DISPUTE : escalates
  COMMUNITY_REQUEST ||--o{ COMMUNITY_PARTICIPANT : households
  COMMUNITY_REQUEST ||--o| QUOTATION : "group quote + shares"
  URGENT_REQUEST ||--o| BOOKING : "FixNow link"
  QUOTATION ||--o{ QUOTATION_SHARE : "per household"
```

Full field-level schema: `prisma/schema.prisma` (SQLite demo) and `supabase/migrations/0001_init.sql` (Postgres with enums, PostGIS, RLS).

## AI Fix Assistant data flow

```mermaid
sequenceDiagram
  participant C as Customer
  participant A as /api/ai/assistant
  participant SDK as z-ai-web-dev-sdk
  participant DB as AiConversation
  C->>A: POST {message, imageDataUrl?, sessionKey}
  A->>A: rate limit (12/min per user/IP)
  alt photo attached
    A->>SDK: chat.completions.createVision (system prompt + image)
  else text only
    A->>SDK: chat.completions.create (strict JSON system prompt)
  end
  SDK-->>A: JSON triage
  A->>A: zod validate → fallback classifyRuleBased() on failure
  A->>A: emergency keyword override (fire/gas/live wire → hotlines)
  A->>DB: append user+assistant messages
  A-->>C: {category, urgency, action, price range, professional_type, hotline?}
```

Hard safety rules: never step-by-step repair guidance; hazards route to 112/101/1906 first; outputs labelled "preliminary guidance".

## FixNow dispatch

```mermaid
sequenceDiagram
  participant Cu as Customer
  participant S as /api/urgent
  participant P as Professionals
  Cu->>S: POST urgent request (category whitelisted)
  S->>P: notify verified + skill-matched + within service radius
  P->>S: PUT accept — race-safe (UPDATE ... WHERE status=OPEN)
  Note over S: first accept wins; losers get 409
  S->>S: arrival window = band(distance) 30/60/90 min
  S->>S: create linked booking (ACCEPTED) → normal quotation flow
```
