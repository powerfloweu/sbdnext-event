-- Service-role-only applications for SBD Next volunteers.
-- Apply before deploying the volunteer API. No existing records are changed.
begin;

create table public.volunteer_signups (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  submission_key text not null unique check (submission_key ~ '^[0-9a-f]{64}$'),
  event_slug text not null,
  event_date date not null,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  email text not null check (char_length(email) between 3 and 254 and email = lower(email)),
  full_day boolean not null check (full_day),
  position text not null check (position in ('higiéniai felelős', 'terelő', 'karszalag felelős', 'admin', 'biztonsági')),
  shirt_cut text not null check (shirt_cut in ('Női', 'Férfi')),
  shirt_size text not null check (shirt_size in ('XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'))
);

alter table public.volunteer_signups enable row level security;
revoke all on table public.volunteer_signups from public, anon, authenticated, service_role;
grant select, insert on table public.volunteer_signups to service_role;
create index volunteer_signups_event_created_idx on public.volunteer_signups (event_slug, created_at desc);

commit;
