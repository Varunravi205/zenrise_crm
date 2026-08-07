-- =====================================================================
-- Zenrise Operations Suite — initial schema
-- Run this once in Supabase SQL Editor (or via `supabase db push`).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- ENUMS
-- ---------------------------------------------------------------------
create type lead_status as enum ('new', 'contacted', 'site_visit_scheduled', 'quoted', 'won', 'lost');
create type visit_status as enum ('scheduled', 'completed', 'cancelled');
create type quotation_status as enum ('draft', 'sent', 'accepted', 'rejected');
create type project_stage_name as enum ('feasibility', 'subsidy', 'roof_work', 'material', 'installation', 'testing', 'handover');
create type stage_status as enum ('pending', 'in_progress', 'completed');
create type calendar_event_type as enum ('site_visit', 'installation', 'followup', 'testing', 'other');
create type user_status as enum ('active', 'inactive');

-- ---------------------------------------------------------------------
-- updated_at helper trigger
-- ---------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ---------------------------------------------------------------------
-- COMPANY SETTINGS (single row)
-- ---------------------------------------------------------------------
create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Zenrise',
  logo_url text,
  quotation_prefix text not null default 'QT',
  project_prefix text not null default 'PRJ',
  financial_year_start_month smallint not null default 4, -- 4 = April
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_companies_updated_at before update on companies
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- ROLES + APP USERS (profile row per auth.users)
-- ---------------------------------------------------------------------
create table roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  permissions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table app_users (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  email text not null unique,
  phone text,
  role_id uuid references roles (id) on delete set null,
  status user_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_app_users_updated_at before update on app_users
  for each row execute function set_updated_at();

-- auto-create an app_users profile whenever someone signs up via Supabase Auth
create or replace function handle_new_auth_user()
returns trigger as $$
begin
  insert into app_users (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', new.email), new.email)
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_auth_user();

-- ---------------------------------------------------------------------
-- LOOKUPS
-- ---------------------------------------------------------------------
create table lead_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table districts (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- CUSTOMERS
-- ---------------------------------------------------------------------
create table customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  district_id uuid references districts (id) on delete set null,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_customers_updated_at before update on customers
  for each row execute function set_updated_at();

create table customer_documents (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers (id) on delete cascade,
  file_name text not null,
  file_url text not null,
  uploaded_by uuid references app_users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- LEADS
-- ---------------------------------------------------------------------
create table leads (
  id uuid primary key default gen_random_uuid(),
  lead_code text not null unique,
  customer_name text not null,
  phone text not null,
  email text,
  interest_kw numeric(6, 2),
  source_id uuid references lead_sources (id) on delete set null,
  district_id uuid references districts (id) on delete set null,
  assigned_to uuid references app_users (id) on delete set null,
  status lead_status not null default 'new',
  next_followup_date date,
  notes text,
  customer_id uuid references customers (id) on delete set null,
  created_by uuid references app_users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_leads_status on leads (status);
create index idx_leads_assigned_to on leads (assigned_to);
create index idx_leads_next_followup on leads (next_followup_date);
create trigger trg_leads_updated_at before update on leads
  for each row execute function set_updated_at();

create table follow_ups (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads (id) on delete cascade,
  followup_date date not null,
  notes text,
  is_done boolean not null default false,
  created_by uuid references app_users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index idx_follow_ups_lead on follow_ups (lead_id);

create table notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads (id) on delete cascade,
  customer_id uuid references customers (id) on delete cascade,
  body text not null,
  created_by uuid references app_users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint notes_target_chk check (lead_id is not null or customer_id is not null)
);

-- ---------------------------------------------------------------------
-- SITE VISITS
-- ---------------------------------------------------------------------
create table site_visits (
  id uuid primary key default gen_random_uuid(),
  visit_code text not null unique,
  customer_id uuid references customers (id) on delete set null,
  lead_id uuid references leads (id) on delete set null,
  engineer_id uuid references app_users (id) on delete set null,
  visit_date timestamptz not null,
  status visit_status not null default 'scheduled',
  roof_type text,
  building_type text,
  roof_area_sqft numeric(10, 2),
  current_load_kw numeric(8, 2),
  proposed_capacity_kw numeric(8, 2),
  notes text,
  created_by uuid references app_users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_site_visits_date on site_visits (visit_date);
create index idx_site_visits_status on site_visits (status);
create trigger trg_site_visits_updated_at before update on site_visits
  for each row execute function set_updated_at();

create table site_visit_photos (
  id uuid primary key default gen_random_uuid(),
  site_visit_id uuid not null references site_visits (id) on delete cascade,
  file_url text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- QUOTATIONS
-- ---------------------------------------------------------------------
create table quotations (
  id uuid primary key default gen_random_uuid(),
  quotation_code text not null,
  version int not null default 1,
  customer_id uuid references customers (id) on delete set null,
  lead_id uuid references leads (id) on delete set null,
  amount numeric(12, 2) not null default 0,
  status quotation_status not null default 'draft',
  valid_until date,
  pdf_url text,
  created_by uuid references app_users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (quotation_code, version)
);
create index idx_quotations_status on quotations (status);
create trigger trg_quotations_updated_at before update on quotations
  for each row execute function set_updated_at();

create table quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references quotations (id) on delete cascade,
  description text not null,
  quantity numeric(10, 2) not null default 1,
  unit_price numeric(12, 2) not null default 0,
  amount numeric(12, 2) not null default 0,
  sort_order int not null default 0
);

-- ---------------------------------------------------------------------
-- PROJECTS
-- ---------------------------------------------------------------------
create table projects (
  id uuid primary key default gen_random_uuid(),
  project_code text not null unique,
  customer_id uuid references customers (id) on delete set null,
  quotation_id uuid references quotations (id) on delete set null,
  system_capacity_kw numeric(8, 2),
  coordinator_id uuid references app_users (id) on delete set null,
  engineer_id uuid references app_users (id) on delete set null,
  created_by uuid references app_users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_projects_updated_at before update on projects
  for each row execute function set_updated_at();

create table project_stages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete cascade,
  stage project_stage_name not null,
  status stage_status not null default 'pending',
  sort_order int not null,
  completed_at timestamptz,
  unique (project_id, stage)
);

-- seed the 7 fixed stages whenever a project is created
create or replace function seed_project_stages()
returns trigger as $$
begin
  insert into project_stages (project_id, stage, sort_order)
  values
    (new.id, 'feasibility', 1),
    (new.id, 'subsidy', 2),
    (new.id, 'roof_work', 3),
    (new.id, 'material', 4),
    (new.id, 'installation', 5),
    (new.id, 'testing', 6),
    (new.id, 'handover', 7);
  return new;
end;
$$ language plpgsql;

create trigger trg_projects_seed_stages after insert on projects
  for each row execute function seed_project_stages();

create table project_activities (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete cascade,
  description text not null,
  created_by uuid references app_users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- VENDORS
-- ---------------------------------------------------------------------
create table vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  contact_name text,
  contact_phone text,
  contact_email text,
  rating numeric(2, 1),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_vendors_updated_at before update on vendors
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- CALENDAR
-- ---------------------------------------------------------------------
create table calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_type calendar_event_type not null default 'other',
  event_date timestamptz not null,
  related_lead_id uuid references leads (id) on delete set null,
  related_project_id uuid references projects (id) on delete set null,
  related_site_visit_id uuid references site_visits (id) on delete set null,
  created_by uuid references app_users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index idx_calendar_events_date on calendar_events (event_date);

-- ---------------------------------------------------------------------
-- ACTIVITY LOG (dashboard "Recent Activities" + per-entity timelines)
-- ---------------------------------------------------------------------
create table activity_log (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  description text,
  actor_id uuid references app_users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index idx_activity_log_entity on activity_log (entity_type, entity_id);
create index idx_activity_log_created_at on activity_log (created_at desc);

-- =====================================================================
-- ROW LEVEL SECURITY
-- All app data is only ever read/written by the FastAPI backend using
-- the Supabase SERVICE ROLE key, which bypasses RLS entirely. We still
-- enable RLS on every table with zero policies attached, so the anon
-- and authenticated keys (used only for Supabase Auth on the frontend)
-- can never read or write these tables directly even if leaked.
-- =====================================================================
do $$
declare
  t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security;', t);
  end loop;
end $$;
