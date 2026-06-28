-- ============================================
-- RIGHT TECH SOLUTIONS — SUPABASE SCHEMA
-- Run this entire file in Supabase SQL Editor
-- ============================================

-- COMPANIES
create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type integer not null default 1, -- 1 = Order-Based, 2 = Retainer
  industry text default 'Automobile',
  contact text,
  notes text,
  created_at timestamptz default now()
);

-- ORDERS
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade,
  label text,
  month integer,
  year integer,
  is_repeat boolean default false,
  notes text,
  created_at timestamptz default now()
);

-- ORDER STAGES (5 per order)
create table if not exists order_stages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  stage_number integer not null, -- 1 to 5
  is_complete boolean default false,
  start_date date,
  end_date date,
  file_url text,
  file_name text,
  notes text,
  created_at timestamptz default now(),
  unique(order_id, stage_number)
);

-- FINANCIALS
create table if not exists financials (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade,
  order_id uuid references orders(id) on delete set null,
  amount_ex_gst numeric default 0,
  gst_amount numeric default 0,
  month integer,
  year integer,
  notes text,
  created_at timestamptz default now()
);

-- REMINDERS
create table if not exists reminders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete set null,
  order_id uuid references orders(id) on delete set null,
  stage integer,
  reminder_date date not null,
  note text not null,
  is_done boolean default false,
  created_at timestamptz default now()
);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- Enable RLS on all tables — only authenticated
-- users can access (Firebase auth not directly
-- integrated with Supabase RLS, so we use
-- open policy for now and rely on Firebase auth
-- in the app layer)
-- ============================================

alter table companies enable row level security;
alter table orders enable row level security;
alter table order_stages enable row level security;
alter table financials enable row level security;
alter table reminders enable row level security;

-- Allow all operations (auth is handled by Firebase in the app)
create policy "allow_all_companies" on companies for all using (true) with check (true);
create policy "allow_all_orders" on orders for all using (true) with check (true);
create policy "allow_all_stages" on order_stages for all using (true) with check (true);
create policy "allow_all_financials" on financials for all using (true) with check (true);
create policy "allow_all_reminders" on reminders for all using (true) with check (true);

-- ============================================
-- STORAGE BUCKET
-- Create this manually in Supabase Dashboard:
-- Storage → New bucket → Name: "documents" → Public: OFF
-- Then add this policy in Storage → Policies:
-- ============================================

-- Storage policy (run after creating the bucket)
-- insert into storage.buckets (id, name, public) values ('documents', 'documents', false);

create policy "allow_all_storage" on storage.objects
  for all using (bucket_id = 'documents') with check (bucket_id = 'documents');
