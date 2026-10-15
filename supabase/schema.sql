-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  phone text not null,
  helper_name text,
  helper_phone text,
  disability text not null,
  workplace text,
  residence text,
  photos text[] not null default '{}',
  registered_by text
);

create index if not exists registrations_created_at_idx on public.registrations (created_at desc);
create index if not exists registrations_phone_idx on public.registrations (phone);

-- Lock the table down: only the server (service role key) can touch it.
alter table public.registrations enable row level security;

-- Private bucket for photos (served to admins via short-lived signed links).
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;
