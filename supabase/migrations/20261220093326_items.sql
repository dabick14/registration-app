-- Things handed out to registered people, and a record of who got what.

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  active boolean not null default true
);

create table if not exists public.deliveries (
  registration_id uuid not null references public.registrations (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  given_at timestamptz not null default now(),
  given_by text,
  primary key (registration_id, item_id)
);

create index if not exists deliveries_item_idx on public.deliveries (item_id);

-- Same lockdown as registrations: server (service role key) only.
alter table public.items enable row level security;
alter table public.deliveries enable row level security;
