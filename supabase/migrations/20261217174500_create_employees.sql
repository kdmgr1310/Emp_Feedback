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
