create table if not exists public.employees (
  id text primary key,
  name text not null,
  role text not null,
  email text not null unique,
  created_at timestamptz not null default now()
);

insert into public.employees (id, name, role, email) values
  ('emp-001', 'Aarav Mehta', 'Operations Analyst', 'aarav.mehta@crystalgroup.com'),
  ('emp-002', 'Priya Sharma', 'Product Designer', 'priya.sharma@crystalgroup.com'),
  ('emp-003', 'Rohan Kapoor', 'Frontend Engineer', 'rohan.kapoor@crystalgroup.com'),
  ('emp-004', 'Sneha Nair', 'People Operations', 'sneha.nair@crystalgroup.com'),
  ('emp-005', 'Kabir Singh', 'Sales Executive', 'kabir.singh@crystalgroup.com'),
  ('emp-006', 'Diya Patel', 'Finance Associate', 'diya.patel@crystalgroup.com'),
  ('emp-007', 'Arjun Rao', 'Software Engineer', 'arjun.rao@crystalgroup.com'),
  ('emp-008', 'Maya Iyer', 'Marketing Lead', 'maya.iyer@crystalgroup.com')
on conflict (id) do nothing;

alter table public.employees enable row level security;

drop policy if exists "Prototype employee list" on public.employees;
create policy "Prototype employee list"
  on public.employees for select
  using (true);

drop policy if exists "Prototype employee insert" on public.employees;
create policy "Prototype employee insert"
  on public.employees for insert
  with check (true);

grant select, insert on public.employees to anon, authenticated;

create table if not exists public.reviews (
  id uuid primary key,
  employee_id text not null,
  output_quality integer not null check (output_quality between 1 and 5),
  attendance integer not null check (attendance between 1 and 5),
  teamwork integer not null check (teamwork between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now()
);

create index if not exists reviews_employee_created_idx
  on public.reviews (employee_id, created_at desc);

alter table public.reviews enable row level security;

drop policy if exists "Prototype read access" on public.reviews;
create policy "Prototype read access"
  on public.reviews for select
  using (true);

drop policy if exists "Prototype insert access" on public.reviews;
create policy "Prototype insert access"
  on public.reviews for insert
  with check (true);

grant select, insert on public.reviews to anon, authenticated;

create table if not exists public.ai_rate_limits (
  client_hash text primary key,
  last_request_at timestamptz not null default now()
);

alter table public.ai_rate_limits enable row level security;

create or replace function public.consume_ai_rate_limit(p_client_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  consumed boolean := false;
begin
  insert into public.ai_rate_limits (client_hash, last_request_at)
  values (p_client_hash, now())
  on conflict (client_hash) do update
    set last_request_at = now()
    where public.ai_rate_limits.last_request_at < now() - interval '20 seconds'
  returning true into consumed;

  return coalesce(consumed, false);
end;
$$;

revoke all on public.ai_rate_limits from public, anon, authenticated;
revoke all on function public.consume_ai_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_ai_rate_limit(text) to service_role;
