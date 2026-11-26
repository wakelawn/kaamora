-- KAAMORA — production PostgreSQL schema (Supabase path).
-- Applies: native enums, PostGIS geography columns + GIST indexes, triggers
-- (updated_at), and row-level security policies for the Supabase deployment.
-- The sandbox demo runs the equivalent Prisma/SQLite schema (prisma/schema.prisma).

create extension if not exists "uuid-ossp";
create extension if not exists postgis;

-- ─── Enums ───
create type user_role as enum ('CUSTOMER', 'PROFESSIONAL', 'ADMIN');
create type booking_status as enum ('REQUESTED','ACCEPTED','QUOTATION_SUBMITTED','QUOTATION_APPROVED',
  'SCHEDULED','RESCHEDULED','PROFESSIONAL_EN_ROUTE','IN_PROGRESS','COMPLETED','PAYMENT_CONFIRMED',
  'REVIEWED','CANCELLED','REJECTED','DISPUTED');
create type booking_kind as enum ('STANDARD','FIXNOW','COMMUNITY');
create type community_status as enum ('OPEN','GROUPED','PROFESSIONAL_ASSIGNED','QUOTATION_SUBMITTED','IN_PROGRESS','COMPLETED','CANCELLED');
create type urgent_status as enum ('OPEN','ACCEPTED','EN_ROUTE','IN_PROGRESS','COMPLETED','CANCELLED','EXPIRED');
create type verification_status as enum ('UNVERIFIED','PENDING','VERIFIED','REJECTED');
create type payment_status as enum ('CREATED','PAID','FAILED','REFUNDED');
create type dispute_status as enum ('OPEN','UNDER_REVIEW','RESOLVED','REJECTED');

-- ─── Core tables (mirrors prisma/schema.prisma) ───
create table cities (
  id uuid primary key default uuid_generate_v4(),
  name text not null, state text not null,
  center geography(point, 4326) not null,
  is_active boolean not null default true,
  unique (name, state)
);

create table localities (
  id uuid primary key default uuid_generate_v4(),
  city_id uuid not null references cities(id),
  name text not null,
  location geography(point, 4326) not null,
  is_underserved boolean not null default false,
  unique (city_id, name)
);
create index localities_gix on localities using gist (location);

create table users (
  id uuid primary key default uuid_generate_v4(),
  email text unique not null,
  password_hash text not null,
  role user_role not null default 'CUSTOMER',
  name text not null, phone text, avatar_url text,
  city_id uuid references cities(id),
  onboarding_complete boolean not null default false,
  is_active boolean not null default true,
  suspended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table customer_addresses (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references users(id),
  label text not null default 'Home',
  line1 text not null,
  locality_id uuid references localities(id),
  city_id uuid references cities(id),
  location geography(point, 4326) not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table professional_profiles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid unique not null references users(id),
  headline text not null default '', bio text not null default '',
  experience_years int not null default 0,
  service_radius_km real not null default 8,
  city_id uuid references cities(id),
  locality_id uuid references localities(id),
  base_location geography(point, 4326),
  is_online boolean not null default false,
  verification_status verification_status not null default 'UNVERIFIED',
  verification_note text, verified_at timestamptz,
  completed_jobs_count int not null default 0,
  avg_rating real not null default 0, rating_count int not null default 0,
  passport_code text unique not null default uuid_generate_v4()::text,
  profile_completion int not null default 20,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index professional_profiles_gix on professional_profiles using gist (base_location);

create table service_categories (
  id uuid primary key default uuid_generate_v4(),
  name text unique not null, slug text unique not null,
  description text not null default '', icon text not null default 'wrench',
  base_price_from int not null default 0,
  is_active boolean not null default true, sort_order int not null default 0
);

create table services (
  id uuid primary key default uuid_generate_v4(),
  category_id uuid not null references service_categories(id),
  name text not null, slug text unique not null,
  description text not null default '',
  base_price_from int not null default 0,
  duration_minutes int not null default 60,
  is_active boolean not null default true
);

create table professional_skills (
  id uuid primary key default uuid_generate_v4(),
  professional_id uuid not null references professional_profiles(id),
  category_id uuid not null references service_categories(id),
  service_id uuid references services(id),
  experience_years int not null default 1,
  unique (professional_id, category_id, service_id)
);

create table professional_documents (
  id uuid primary key default uuid_generate_v4(),
  professional_id uuid not null references professional_profiles(id),
  doc_type text not null, file_name text not null,
  storage_path text not null, mime_type text not null,
  status text not null default 'PENDING',
  reviewed_by uuid references users(id), reviewed_at timestamptz, review_note text,
  created_at timestamptz not null default now()
);

create table professional_availability (
  id uuid primary key default uuid_generate_v4(),
  professional_id uuid not null references professional_profiles(id),
  weekday int not null check (weekday between 0 and 6),
  start_minute int not null, end_minute int not null,
  is_enabled boolean not null default true,
  unique (professional_id, weekday, start_minute)
);

create table bookings (
  id uuid primary key default uuid_generate_v4(),
  code text unique not null,
  customer_id uuid not null references users(id),
  professional_id uuid references professional_profiles(id),
  service_id uuid not null references services(id),
  category_id uuid not null references service_categories(id),
  kind booking_kind not null default 'STANDARD',
  status booking_status not null default 'REQUESTED',
  problem_description text not null,
  photos jsonb not null default '[]',
  address_text text not null,
  city_id uuid not null references cities(id),
  locality_id uuid references localities(id),
  location geography(point, 4326) not null,
  address_id uuid references customer_addresses(id),
  scheduled_at timestamptz, rescheduled_from timestamptz,
  accepted_at timestamptz, completed_at timestamptz, payment_confirmed_at timestamptz,
  cancellation_reason text,
  ai_conversation_id uuid, community_request_id uuid, urgent_request_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_customer_idx on bookings (customer_id, status);
create index bookings_professional_idx on bookings (professional_id, status);
create index bookings_gix on bookings using gist (location);

create table booking_status_history (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid not null references bookings(id),
  from_status booking_status, to_status booking_status not null,
  changed_by_role text not null, changed_by_user_id uuid references users(id),
  note text, created_at timestamptz not null default now()
);

create table quotations (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid references bookings(id),
  professional_id uuid not null references professional_profiles(id),
  labour_total real not null default 0, material_total real not null default 0,
  total real not null default 0,
  status text not null default 'SUBMITTED',
  note text, valid_until timestamptz,
  created_at timestamptz not null default now()
);

create table quotation_items (
  id uuid primary key default uuid_generate_v4(),
  quotation_id uuid not null references quotations(id),
  kind text not null check (kind in ('LABOUR','MATERIAL')),
  description text not null, qty real not null default 1,
  unit_price real not null, line_total real not null
);

create table quotation_shares (
  id uuid primary key default uuid_generate_v4(),
  quotation_id uuid not null references quotations(id),
  community_request_id uuid not null,
  participant_user_id uuid not null references users(id),
  share_amount real not null,
  status text not null default 'PENDING', decided_at timestamptz,
  unique (quotation_id, participant_user_id)
);

create table payments (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid unique references bookings(id),
  payer_id uuid not null references users(id),
  payee_id uuid references users(id),
  amount real not null, currency text not null default 'INR',
  method text not null default 'DEMO',
  status payment_status not null default 'CREATED',
  provider_order_id text, provider_payment_id text, signature text,
  idempotency_key text unique not null,
  is_demo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table reviews (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid unique not null references bookings(id),
  customer_id uuid not null references users(id),
  professional_id uuid not null references professional_profiles(id),
  rating int not null check (rating between 1 and 5),
  comment text not null default '', reply text, replied_at timestamptz,
  created_at timestamptz not null default now()
);

create table community_requests (
  id uuid primary key default uuid_generate_v4(),
  code text unique not null,
  creator_id uuid not null references users(id),
  category_id uuid not null references service_categories(id),
  service_id uuid references services(id),
  city_id uuid not null references cities(id),
  locality_id uuid not null references localities(id),
  title text not null, description text not null,
  target_participants int not null default 4,
  current_participants int not null default 1,
  deadline timestamptz not null,
  status community_status not null default 'OPEN',
  proposed_savings_pct real, professional_id uuid references professional_profiles(id),
  group_quotation_id uuid, booking_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index community_requests_gix on community_requests (city_id, locality_id, status);

create table community_participants (
  id uuid primary key default uuid_generate_v4(),
  request_id uuid not null references community_requests(id),
  user_id uuid not null references users(id),
  address_text text not null default '',
  share_approved boolean, share_amount real,
  joined_at timestamptz not null default now(),
  unique (request_id, user_id)
);

create table urgent_requests (
  id uuid primary key default uuid_generate_v4(),
  code text unique not null,
  customer_id uuid not null references users(id),
  category_id uuid not null references service_categories(id),
  service_id uuid references services(id),
  description text not null, address_text text not null,
  city_id uuid not null references cities(id),
  locality_id uuid references localities(id),
  location geography(point, 4326) not null,
  status urgent_status not null default 'OPEN',
  accepted_professional_id uuid references professional_profiles(id),
  accepted_at timestamptz, arrival_window_minutes int,
  booking_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index urgent_requests_gix on urgent_requests using gist (location);

create table ai_conversations (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references users(id),
  session_key text not null,
  messages jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references users(id),
  type text not null, title text not null, body text not null,
  link_url text, is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications (user_id, is_read);

create table disputes (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid unique references bookings(id),
  community_request_id uuid references community_requests(id),
  raised_by_id uuid not null references users(id),
  against_user_id uuid references users(id),
  reason text not null,
  status dispute_status not null default 'OPEN',
  resolution text, resolved_by_id uuid references users(id), resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table audit_logs (
  id uuid primary key default uuid_generate_v4(),
  actor_user_id uuid references users(id),
  action text not null, entity_type text not null, entity_id text,
  metadata jsonb, created_at timestamptz not null default now()
);

create table saved_professionals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references users(id),
  professional_id uuid not null references professional_profiles(id),
  created_at timestamptz not null default now(),
  unique (user_id, professional_id)
);

create table password_reset_tokens (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references users(id),
  token_hash text not null,
  expires_at timestamptz not null, used_at timestamptz,
  created_at timestamptz not null default now()
);

-- ─── Row-Level Security (Supabase auth.uid() semantics) ───
alter table bookings enable row level security;
create policy bookings_read_participant on bookings for select
  using (customer_id = auth.uid()
    or professional_id in (select id from professional_profiles where user_id = auth.uid())
    or exists (select 1 from users u where u.id = auth.uid() and u.role = 'ADMIN'));
create policy bookings_insert_customer on bookings for insert
  with check (customer_id = auth.uid());
-- status transitions remain server-side (service_role) — no client update policy.

alter table professional_documents enable row level security;
create policy docs_owner_or_admin on professional_documents for select
  using (professional_id in (select id from professional_profiles where user_id = auth.uid())
    or exists (select 1 from users u where u.id = auth.uid() and u.role = 'ADMIN'));

alter table notifications enable row level security;
create policy notifications_own on notifications for select using (user_id = auth.uid());

alter table reviews enable row level security;
create policy reviews_public_read on reviews for select using (true);

-- updated_at trigger (apply per table)
create or replace function touch_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;
