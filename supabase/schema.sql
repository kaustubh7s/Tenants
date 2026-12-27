-- RentFlow Mobile — Supabase PostgreSQL Schema
-- Run this in your Supabase Dashboard -> SQL Editor

create table if not exists public.properties (
  id text primary key,
  name text not null,
  address text not null default '',
  total_floors integer not null default 1,
  main_meter_number text not null default '',
  common_area_electricity_rate numeric not null default 8,
  has_electricity_meter boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.properties add column if not exists has_electricity_meter boolean not null default true;

create table if not exists public.rooms (
  id text primary key,
  property_id text not null references public.properties(id) on delete cascade,
  room_name text not null,
  floor integer not null default 1,
  unit_type text not null default 'Residential',
  base_rent numeric not null default 0,
  default_electricity_rate numeric not null default 8,
  last_meter_reading numeric not null default 0,
  status text not null default 'Vacant',
  created_at timestamptz not null default now()
);

create table if not exists public.tenants (
  id text primary key,
  room_id text not null references public.rooms(id) on delete cascade,
  full_name text not null,
  phone text not null,
  email text,
  move_in_date text not null,
  lease_end_date text not null,
  rent_due_day integer not null default 5,
  security_deposit numeric not null default 0,
  id_proof_type text not null default 'Aadhaar',
  id_proof_data_url text,
  agreement_data_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.monthly_invoices (
  id text primary key,
  month_key text not null,
  room_id text not null references public.rooms(id) on delete cascade,
  room_name text not null,
  tenant_id text not null references public.tenants(id) on delete cascade,
  tenant_name text not null,
  base_rent numeric not null default 0,
  prev_reading numeric not null default 0,
  curr_reading numeric not null default 0,
  units_consumed numeric not null default 0,
  rate_per_unit numeric not null default 8,
  electricity_amount numeric not null default 0,
  extras jsonb not null default '{"water":0,"maintenance":0,"parking":0,"lateFee":0}'::jsonb,
  carried_forward_due numeric not null default 0,
  total_due numeric not null default 0,
  total_paid numeric not null default 0,
  status text not null default 'Overdue',
  created_at timestamptz not null default now()
);

create table if not exists public.payment_records (
  id text primary key,
  invoice_id text not null references public.monthly_invoices(id) on delete cascade,
  room_name text not null,
  tenant_name text not null,
  amount numeric not null,
  mode text not null,
  reference_id text,
  paid_at timestamptz not null default now(),
  receipt_number text not null
);

create table if not exists public.expense_records (
  id text primary key,
  property_id text not null references public.properties(id) on delete cascade,
  room_id text references public.rooms(id) on delete set null,
  category text not null,
  amount numeric not null,
  description text not null,
  date text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id text primary key default 'default',
  landlord_name text not null default '',
  landlord_phone text not null default '',
  landlord_upi_id text not null default '',
  landlord_pan text,
  currency text not null default 'INR',
  default_late_fee numeric not null default 500,
  theme text not null default 'light',
  updated_at timestamptz not null default now()
);

-- Indexes for fast monthly & room queries
create index if not exists idx_rooms_property on public.rooms(property_id);
create index if not exists idx_tenants_room on public.tenants(room_id);
create index if not exists idx_invoices_month on public.monthly_invoices(month_key);
create index if not exists idx_invoices_room on public.monthly_invoices(room_id);
create index if not exists idx_payments_invoice on public.payment_records(invoice_id);
create index if not exists idx_expenses_property on public.expense_records(property_id);

-- Row Level Security (Open for anon key until Auth is added; restrict to auth.uid() when enabling Supabase Auth)
alter table public.properties enable row level security;
alter table public.rooms enable row level security;
alter table public.tenants enable row level security;
alter table public.monthly_invoices enable row level security;
alter table public.payment_records enable row level security;
alter table public.expense_records enable row level security;
alter table public.app_settings enable row level security;

drop policy if exists "Allow all access" on public.properties;
create policy "Allow all access" on public.properties for all using (true) with check (true);

drop policy if exists "Allow all access" on public.rooms;
create policy "Allow all access" on public.rooms for all using (true) with check (true);

drop policy if exists "Allow all access" on public.tenants;
create policy "Allow all access" on public.tenants for all using (true) with check (true);

drop policy if exists "Allow all access" on public.monthly_invoices;
create policy "Allow all access" on public.monthly_invoices for all using (true) with check (true);

drop policy if exists "Allow all access" on public.payment_records;
create policy "Allow all access" on public.payment_records for all using (true) with check (true);

drop policy if exists "Allow all access" on public.expense_records;
create policy "Allow all access" on public.expense_records for all using (true) with check (true);

drop policy if exists "Allow all access" on public.app_settings;
create policy "Allow all access" on public.app_settings for all using (true) with check (true);
