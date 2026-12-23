-- WIRD Phases 5, 6, 7:
--   Phase 5: Versioned Shared Wird Plans & Reading Bookmarks
--   Phase 6: Server-verified Wird Completions & Streak Engine (server time is source of truth)
--   Phase 7: Notifications & Activity Feed

-- Phase 5: Versioned Group Wird Plans (never rewrites history; new version sets effective_date)
create table if not exists public.group_wird_plans (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  unit_type text not null check (unit_type in ('pages', 'juz', 'ayahs', 'surah')),
  target_amount integer not null check (target_amount between 1 and 604),
  start_reference text check (start_reference is null or pg_catalog.char_length(start_reference) <= 80),
  effective_date date not null default current_date,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default pg_catalog.now()
);

create index if not exists group_wird_plans_lookup_idx
  on public.group_wird_plans (group_id, effective_date desc, created_at desc);

-- Phase 5: Private Quran Reading Bookmarks
create table if not exists public.reading_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  page_number integer not null check (page_number between 1 and 604),
  surah_name text not null check (pg_catalog.char_length(pg_catalog.btrim(surah_name)) between 1 and 64),
  juz_number integer not null check (juz_number between 1 and 30),
  updated_at timestamptz not null default pg_catalog.now(),
  unique (user_id)
);

-- Phase 6: Server-authoritative Wird Completions (no historical or duplicate completions)
create table if not exists public.wird_completions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  wird_date date not null,
  completed_at timestamptz not null default pg_catalog.now(),
  unique (group_id, user_id, wird_date)
);

create index if not exists wird_completions_group_date_idx
  on public.wird_completions (group_id, wird_date desc);

-- Atomic server RPC: records "I completed my wird" using the GROUP's timezone clock on the server.
-- Clients never pass dates or timestamps.
create or replace function public.record_wird_completion(target_group_id uuid)
returns public.wird_completions
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  grp_tz text;
  server_today date;
  inserted_row public.wird_completions;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  if not public.is_group_member(target_group_id, caller_id) then
    raise exception 'not a member of this group';
  end if;

  select g.timezone into grp_tz
  from public.groups g
  where g.id = target_group_id;

  if grp_tz is null then
    raise exception 'group not found';
  end if;

  -- Compute today's date strictly on the server in the group's timezone
  server_today := (pg_catalog.now() at time zone grp_tz)::date;

  insert into public.wird_completions (group_id, user_id, wird_date, completed_at)
  values (target_group_id, caller_id, server_today, pg_catalog.now())
  on conflict (group_id, user_id, wird_date) do nothing
  returning * into inserted_row;

  if inserted_row.id is null then
    raise exception 'wird already completed for today';
  end if;

  -- Record private activity event
  insert into public.activity_events (user_id, group_id, action, summary)
  values (caller_id, target_group_id, 'wird_completed', 'Completed today''s wird.');

  return inserted_row;
end;
$$;

revoke all on function public.record_wird_completion(uuid) from public, anon;
grant execute on function public.record_wird_completion(uuid) to authenticated;

-- Phase 7: Private Notifications & Activity Events
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('friend_request', 'friend_accepted', 'group_invite', 'wird_reminder', 'wird_completed', 'streak_milestone')),
  title text not null check (pg_catalog.char_length(pg_catalog.btrim(title)) between 1 and 120),
  body text not null check (pg_catalog.char_length(body) <= 300),
  group_id uuid references public.groups(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default pg_catalog.now()
);

create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  group_id uuid references public.groups(id) on delete cascade,
  action text not null check (pg_catalog.char_length(pg_catalog.btrim(action)) between 1 and 64),
  summary text not null check (pg_catalog.char_length(summary) <= 240),
  created_at timestamptz not null default pg_catalog.now()
);

create index if not exists activity_events_user_idx on public.activity_events (user_id, created_at desc);
create index if not exists activity_events_group_idx on public.activity_events (group_id, created_at desc);

-- Enable RLS on all Phase 5-7 tables
alter table public.group_wird_plans enable row level security;
alter table public.reading_bookmarks enable row level security;
alter table public.wird_completions enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_events enable row level security;

-- RLS Policies
create policy "Members can view group wird plans"
  on public.group_wird_plans for select to authenticated
  using (public.is_group_member(group_id, (select auth.uid())));

create policy "Creators can add versioned wird plans"
  on public.group_wird_plans for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.groups g
      where g.id = group_id and g.creator_id = (select auth.uid())
    )
  );

create policy "Users manage their own bookmarks"
  on public.reading_bookmarks for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Members can view group completions"
  on public.wird_completions for select to authenticated
  using (public.is_group_member(group_id, (select auth.uid())));

create policy "Users can view their own notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can mark their own notifications read"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can view own or group activity"
  on public.activity_events for select to authenticated
  using (
    user_id = (select auth.uid())
    or (group_id is not null and public.is_group_member(group_id, (select auth.uid())))
  );

-- Grants (direct INSERT into wird_completions & activity_events intentionally omitted; use server RPC)
revoke all on table public.group_wird_plans from public, anon;
revoke all on table public.reading_bookmarks from public, anon;
revoke all on table public.wird_completions from public, anon, authenticated;
revoke all on table public.notifications from public, anon;
revoke all on table public.activity_events from public, anon, authenticated;

grant select, insert on table public.group_wird_plans to authenticated;
grant select, insert, update, delete on table public.reading_bookmarks to authenticated;
grant select on table public.wird_completions to authenticated;
grant select, update (is_read) on table public.notifications to authenticated;
grant select on table public.activity_events to authenticated;
