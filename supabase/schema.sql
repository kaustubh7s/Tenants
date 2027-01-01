-- RentFlow Mobile — Supabase PostgreSQL Schema (with Owner Auth & RLS)
-- Run this in your Supabase Dashboard -> SQL Editor

create table if not exists public.owners (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  ip_lock_enabled boolean not null default true,
  allowed_ips text[] not null default '{}',
  allowed_devices text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.properties (
  id text primary key,
  owner_id uuid not null default auth.uid() references public.owners(id) on delete cascade,
  name text not null,
  address text not null default '',
  total_floors integer not null default 1,
  main_meter_number text not null default '',
  common_area_electricity_rate numeric not null default 8,
  has_electricity_meter boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id text primary key,
  owner_id uuid not null default auth.uid() references public.owners(id) on delete cascade,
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
  owner_id uuid not null default auth.uid() references public.owners(id) on delete cascade,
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
  owner_id uuid not null default auth.uid() references public.owners(id) on delete cascade,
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
  owner_id uuid not null default auth.uid() references public.owners(id) on delete cascade,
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
  owner_id uuid not null default auth.uid() references public.owners(id) on delete cascade,
  property_id text not null references public.properties(id) on delete cascade,
  room_id text references public.rooms(id) on delete set null,
  category text not null,
  amount numeric not null,
  description text not null,
  date text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.meter_readings (
  id text primary key,
  owner_id uuid not null default auth.uid() references public.owners(id) on delete cascade,
  room_id text not null references public.rooms(id) on delete cascade,
  room_name text not null,
  tenant_name text not null default '',
  month_key text not null,
  prev_reading numeric not null default 0,
  curr_reading numeric not null default 0,
  units_consumed numeric not null default 0,
  rate_per_unit numeric not null default 11,
  electricity_amount numeric not null default 0,
  recorded_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id text primary key,
  owner_id uuid not null default auth.uid() references public.owners(id) on delete cascade,
  landlord_name text not null default '',
  landlord_phone text not null default '',
  landlord_upi_id text not null default '',
  landlord_pan text,
  currency text not null default 'INR',
  default_late_fee numeric not null default 500,
  theme text not null default 'light',
  updated_at timestamptz not null default now()
);

-- Safe migrations if tables already existed before owner_id was added
alter table public.owners add column if not exists ip_lock_enabled boolean not null default true;
alter table public.owners add column if not exists allowed_ips text[] not null default '{}';
alter table public.owners add column if not exists allowed_devices text[] not null default '{}';
alter table public.properties add column if not exists has_electricity_meter boolean not null default true;
alter table public.properties add column if not exists owner_id uuid default auth.uid();
alter table public.rooms add column if not exists owner_id uuid default auth.uid();
alter table public.tenants add column if not exists owner_id uuid default auth.uid();
alter table public.monthly_invoices add column if not exists owner_id uuid default auth.uid();
alter table public.payment_records add column if not exists owner_id uuid default auth.uid();
alter table public.expense_records add column if not exists owner_id uuid default auth.uid();
alter table public.app_settings add column if not exists owner_id uuid default auth.uid();

-- Indexes
create index if not exists idx_rooms_property on public.rooms(property_id);
create index if not exists idx_tenants_room on public.tenants(room_id);
create index if not exists idx_invoices_month on public.monthly_invoices(month_key);
create index if not exists idx_invoices_room on public.monthly_invoices(room_id);
create index if not exists idx_payments_invoice on public.payment_records(invoice_id);
create index if not exists idx_expenses_property on public.expense_records(property_id);

-- Row Level Security: Only the signed-in owner can read/write their own rows
alter table public.owners enable row level security;
alter table public.properties enable row level security;
alter table public.rooms enable row level security;
alter table public.tenants enable row level security;
alter table public.monthly_invoices enable row level security;
alter table public.payment_records enable row level security;
alter table public.expense_records enable row level security;
alter table public.meter_readings enable row level security;
alter table public.app_settings enable row level security;

drop policy if exists "Owner self access" on public.owners;
create policy "Owner self access" on public.owners for all using (auth.uid() = id) with check (auth.uid() = id);

-- Automatically insert into public.owners whenever a user signs up in Supabase Auth
create or replace function public.handle_new_owner()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.owners (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_owner();

-- Backfill any existing auth.users into public.owners
insert into public.owners (id, email, full_name)
select id, coalesce(email, ''), coalesce(raw_user_meta_data->>'full_name', '')
from auth.users
on conflict (id) do nothing;

-- Access Requests table (visitors on Login / Locked screen can request IP/Device approval)
create table if not exists public.access_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null default '',
  ip_address text not null default '',
  device_id text not null,
  device_name text not null default '',
  status text not null default 'Pending',
  created_at timestamptz not null default now()
);

alter table public.access_requests enable row level security;

drop policy if exists "Anyone can request access" on public.access_requests;
create policy "Anyone can request access"
  on public.access_requests for insert
  with check (status = 'Pending');

drop policy if exists "Authenticated owner manages requests" on public.access_requests;
create policy "Authenticated owner manages requests"
  on public.access_requests for select
  using (auth.role() = 'authenticated');

drop policy if exists "Authenticated owner updates requests" on public.access_requests;
create policy "Authenticated owner updates requests"
  on public.access_requests for update
  using (auth.role() = 'authenticated');

-- Auto-approve IP & Device into public.owners when status is changed to 'Approved' in Supabase
create or replace function public.handle_access_request_approved()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.status = 'Approved' and old.status is distinct from 'Approved' then
    update public.owners
    set
      allowed_ips = case
        when new.ip_address <> '' and not (new.ip_address = any(allowed_ips))
        then array_append(allowed_ips, new.ip_address)
        else allowed_ips
      end,
      allowed_devices = case
        when new.device_id <> '' and not (new.device_id = any(allowed_devices))
        then array_append(allowed_devices, new.device_id)
        else allowed_devices
      end;
  end if;
  return new;
end;
$$;

drop trigger if exists on_access_request_approved on public.access_requests;
create trigger on_access_request_approved
  after update on public.access_requests
  for each row execute procedure public.handle_access_request_approved();

drop policy if exists "Allow all access" on public.properties;
drop policy if exists "Owner access" on public.properties;
create policy "Owner access" on public.properties for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Allow all access" on public.rooms;
drop policy if exists "Owner access" on public.rooms;
create policy "Owner access" on public.rooms for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Allow all access" on public.tenants;
drop policy if exists "Owner access" on public.tenants;
create policy "Owner access" on public.tenants for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Allow all access" on public.monthly_invoices;
drop policy if exists "Owner access" on public.monthly_invoices;
create policy "Owner access" on public.monthly_invoices for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Allow all access" on public.payment_records;
drop policy if exists "Owner access" on public.payment_records;
create policy "Owner access" on public.payment_records for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Allow all access" on public.expense_records;
drop policy if exists "Owner access" on public.expense_records;
create policy "Owner access" on public.expense_records for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Owner access" on public.meter_readings;
create policy "Owner access" on public.meter_readings for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Allow all access" on public.app_settings;
drop policy if exists "Owner access" on public.app_settings;
create policy "Owner access" on public.app_settings for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
