-- WIRD Phase P0 Security & Integrity Remediation
-- Corrective, additive migration: does NOT modify prior migrations.
-- Closes:
--   0.1 Group self-join vulnerability on public.group_members and non-atomic writes
--   0.2 Private friend-only group invitations system (public.group_invitations)
--   0.3 group_wird_plans unit-aware target_amount limits & group-timezone effective_date
--   0.6 Friend blocking (blocked_by + block_user/unblock_user RPCs) and decline cooldown

-- ============================================================================
-- 1. Harden groups & group_members (remove self-join & direct writes)
-- ============================================================================

drop policy if exists "Creators can add initial or invited members" on public.group_members;
drop policy if exists "Users can leave or creators can remove members" on public.group_members;
drop policy if exists "Users can create groups" on public.groups;
drop policy if exists "Creators can update their groups" on public.groups;

drop policy if exists "Members can view their groups" on public.groups;
create policy "Members can view their groups"
  on public.groups for select
  to authenticated
  using (public.is_group_member(id, (select auth.uid())));

revoke insert, update, delete on table public.groups from public, anon, authenticated;
grant select on table public.groups to authenticated;

revoke insert, update, delete on table public.group_members from public, anon, authenticated;
grant select on table public.group_members to authenticated;

-- Atomic group creation: creates the group and owner membership in one transaction.
create or replace function public.create_group_atomic(
  group_name text,
  group_description text default null,
  group_timezone text default 'UTC'
)
returns public.groups
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  clean_name text := pg_catalog.btrim(coalesce(group_name, ''));
  clean_description text := nullif(pg_catalog.btrim(coalesce(group_description, '')), '');
  clean_timezone text := pg_catalog.btrim(coalesce(nullif(group_timezone, ''), 'UTC'));
  created_group public.groups;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  if pg_catalog.char_length(clean_name) < 2 or pg_catalog.char_length(clean_name) > 80 then
    raise exception 'invalid group name';
  end if;

  if clean_description is not null and pg_catalog.char_length(clean_description) > 300 then
    raise exception 'invalid group description';
  end if;

  if not public.is_valid_timezone(clean_timezone) then
    raise exception 'invalid timezone';
  end if;

  insert into public.groups (name, description, creator_id, timezone, is_private)
  values (clean_name, clean_description, caller_id, clean_timezone, true)
  returning * into created_group;

  insert into public.group_members (group_id, user_id, role)
  values (created_group.id, caller_id, 'owner');

  return created_group;
end;
$$;

-- Owner-only group details update.
create or replace function public.update_group_details(
  target_group_id uuid,
  group_name text,
  group_description text default null,
  group_timezone text default null
)
returns public.groups
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  existing_group public.groups;
  clean_name text := pg_catalog.btrim(coalesce(group_name, ''));
  clean_description text := nullif(pg_catalog.btrim(coalesce(group_description, '')), '');
  clean_timezone text;
  updated_group public.groups;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  select * into existing_group
  from public.groups g
  where g.id = target_group_id
  for update;

  if not found then
    raise exception 'group not found';
  end if;

  if existing_group.creator_id <> caller_id then
    raise exception 'only the group owner can perform this action';
  end if;

  if pg_catalog.char_length(clean_name) < 2 or pg_catalog.char_length(clean_name) > 80 then
    raise exception 'invalid group name';
  end if;

  if clean_description is not null and pg_catalog.char_length(clean_description) > 300 then
    raise exception 'invalid group description';
  end if;

  if group_timezone is null or pg_catalog.btrim(group_timezone) = '' then
    clean_timezone := existing_group.timezone;
  else
    clean_timezone := pg_catalog.btrim(group_timezone);
    if not public.is_valid_timezone(clean_timezone) then
      raise exception 'invalid timezone';
    end if;
  end if;

  update public.groups
  set
    name = clean_name,
    description = clean_description,
    timezone = clean_timezone,
    updated_at = pg_catalog.now()
  where id = target_group_id
  returning * into updated_group;

  return updated_group;
end;
$$;

-- Leave a group. An owner may leave only when no other members remain (deletes the group).
create or replace function public.leave_group(target_group_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  grp public.groups;
  caller_role text;
  other_members integer;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  select * into grp
  from public.groups g
  where g.id = target_group_id
  for update;

  if not found then
    raise exception 'group not found';
  end if;

  select gm.role into caller_role
  from public.group_members gm
  where gm.group_id = target_group_id
    and gm.user_id = caller_id;

  if caller_role is null then
    raise exception 'not a member of this group';
  end if;

  if grp.creator_id = caller_id or caller_role = 'owner' then
    select pg_catalog.count(*)::integer into other_members
    from public.group_members gm
    where gm.group_id = target_group_id
      and gm.user_id <> caller_id;

    if other_members > 0 then
      raise exception 'transfer ownership or remove members before leaving';
    end if;

    delete from public.groups where id = target_group_id;
    return true;
  end if;

  delete from public.group_members
  where group_id = target_group_id
    and user_id = caller_id;

  return true;
end;
$$;

-- Owner-only removal of a non-owner member.
create or replace function public.remove_group_member(
  target_group_id uuid,
  target_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  grp public.groups;
  affected integer;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  if target_user_id is null then
    raise exception 'user not found';
  end if;

  select * into grp
  from public.groups g
  where g.id = target_group_id
  for update;

  if not found then
    raise exception 'group not found';
  end if;

  if grp.creator_id <> caller_id then
    raise exception 'only the group owner can perform this action';
  end if;

  if target_user_id = caller_id then
    raise exception 'use leave_group to leave';
  end if;

  delete from public.group_members
  where group_id = target_group_id
    and user_id = target_user_id;

  get diagnostics affected = row_count;
  if affected = 0 then
    raise exception 'not a member of this group';
  end if;

  return true;
end;
$$;

-- ============================================================================
-- 2. Group Invitations (friends-only, consent-based membership)
-- ============================================================================

create table if not exists public.group_invitations (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  inviter_id uuid not null references auth.users(id) on delete cascade,
  invitee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  responded_at timestamptz,
  constraint group_invitations_no_self check (inviter_id <> invitee_id)
);

create unique index if not exists group_invitations_pending_unique_idx
  on public.group_invitations (group_id, invitee_id)
  where status = 'pending';

create index if not exists group_invitations_invitee_idx
  on public.group_invitations (invitee_id, status, created_at desc);

create index if not exists group_invitations_group_idx
  on public.group_invitations (group_id, status, created_at desc);

alter table public.group_invitations enable row level security;

drop policy if exists "Participants can view group invitations" on public.group_invitations;
create policy "Participants can view group invitations"
  on public.group_invitations for select
  to authenticated
  using (
    invitee_id = (select auth.uid())
    or inviter_id = (select auth.uid())
    or exists (
      select 1
      from public.groups g
      where g.id = group_id
        and g.creator_id = (select auth.uid())
    )
  );

revoke all on table public.group_invitations from public, anon, authenticated;
grant select on table public.group_invitations to authenticated;

create or replace function public.invite_friend_to_group(
  target_group_id uuid,
  target_invitee_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  grp public.groups;
  lock_key text;
  created_id uuid;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  if target_invitee_id is null or target_invitee_id = caller_id then
    raise exception 'cannot invite yourself';
  end if;

  select * into grp
  from public.groups g
  where g.id = target_group_id
  for update;

  if not found then
    raise exception 'group not found';
  end if;

  if grp.creator_id <> caller_id then
    raise exception 'only the group owner can perform this action';
  end if;

  lock_key := 'group_invite:' || target_group_id::text || ':' || target_invitee_id::text;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(lock_key, 0)
  );

  if not exists (select 1 from public.profiles p where p.id = target_invitee_id) then
    raise exception 'user not found';
  end if;

  -- Invitee must be an accepted friend (also excludes blocked/pending/declined pairs).
  if not exists (
    select 1
    from public.friendships f
    where f.status = 'accepted'
      and (
        (f.requester_id = caller_id and f.addressee_id = target_invitee_id)
        or (f.requester_id = target_invitee_id and f.addressee_id = caller_id)
      )
  ) then
    raise exception 'only accepted friends can be invited';
  end if;

  -- Query group_members directly inside SECURITY DEFINER (is_group_member only checks auth.uid()).
  if exists (
    select 1
    from public.group_members gm
    where gm.group_id = target_group_id
      and gm.user_id = target_invitee_id
  ) then
    raise exception 'already a member of this group';
  end if;

  if exists (
    select 1
    from public.group_invitations gi
    where gi.group_id = target_group_id
      and gi.invitee_id = target_invitee_id
      and gi.status = 'pending'
  ) then
    raise exception 'invitation already pending';
  end if;

  insert into public.group_invitations (group_id, inviter_id, invitee_id, status)
  values (target_group_id, caller_id, target_invitee_id, 'pending')
  returning id into created_id;

  return created_id;
end;
$$;

create or replace function public.respond_to_group_invitation(
  target_invitation_id uuid,
  response_status text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  inv public.group_invitations;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  if response_status not in ('accepted', 'declined') then
    raise exception 'invalid response';
  end if;

  select * into inv
  from public.group_invitations gi
  where gi.id = target_invitation_id
    and gi.invitee_id = caller_id
    and gi.status = 'pending'
  for update;

  if not found then
    raise exception 'invitation not found or no longer pending';
  end if;

  if response_status = 'accepted' then
    if exists (
      select 1
      from public.friendships f
      where f.status = 'blocked'
        and (
          (f.requester_id = caller_id and f.addressee_id = inv.inviter_id)
          or (f.requester_id = inv.inviter_id and f.addressee_id = caller_id)
        )
    ) then
      update public.group_invitations
      set status = 'cancelled', updated_at = pg_catalog.now()
      where id = inv.id;
      raise exception 'invitation unavailable';
    end if;

    insert into public.group_members (group_id, user_id, role)
    values (inv.group_id, caller_id, 'member')
    on conflict (group_id, user_id) do nothing;
  end if;

  update public.group_invitations
  set
    status = response_status,
    responded_at = pg_catalog.now(),
    updated_at = pg_catalog.now()
  where id = inv.id;

  return true;
end;
$$;

create or replace function public.cancel_group_invitation(
  target_invitation_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  affected integer;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  update public.group_invitations gi
  set
    status = 'cancelled',
    updated_at = pg_catalog.now()
  where gi.id = target_invitation_id
    and gi.status = 'pending'
    and (
      gi.inviter_id = caller_id
      or exists (
        select 1
        from public.groups g
        where g.id = gi.group_id
          and g.creator_id = caller_id
      )
    );

  get diagnostics affected = row_count;
  if affected = 0 then
    raise exception 'invitation not found or no longer pending';
  end if;

  return true;
end;
$$;

-- Returns incoming and outgoing invitations with minimal group/user metadata
-- without opening public.groups or public.profiles SELECT to outsiders.
create or replace function public.list_my_group_invitations()
returns table (
  invitation_id uuid,
  group_id uuid,
  group_name text,
  group_description text,
  group_timezone text,
  inviter_id uuid,
  inviter_username text,
  inviter_display_name text,
  inviter_avatar_url text,
  invitee_id uuid,
  invitee_username text,
  invitee_display_name text,
  invitee_avatar_url text,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  responded_at timestamptz
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    gi.id,
    gi.group_id,
    g.name,
    g.description,
    g.timezone,
    inviter.id,
    inviter.username,
    inviter.display_name,
    inviter.avatar_url,
    invitee.id,
    invitee.username,
    invitee.display_name,
    invitee.avatar_url,
    gi.status,
    gi.created_at,
    gi.updated_at,
    gi.responded_at
  from public.group_invitations gi
  join public.groups g on g.id = gi.group_id
  join public.profiles inviter on inviter.id = gi.inviter_id
  join public.profiles invitee on invitee.id = gi.invitee_id
  where auth.uid() is not null
    and (
      gi.invitee_id = auth.uid()
      or gi.inviter_id = auth.uid()
      or g.creator_id = auth.uid()
    )
  order by gi.updated_at desc;
$$;

-- ============================================================================
-- 3. Harden group_wird_plans constraints & group-timezone effective_date
-- ============================================================================

do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select c.conname
    from pg_catalog.pg_constraint c
    where c.conrelid = 'public.group_wird_plans'::regclass
      and c.contype = 'c'
      and c.conname <> 'group_wird_plans_target_amount_by_unit'
      and pg_catalog.pg_get_constraintdef(c.oid) ilike '%target_amount%'
  loop
    execute pg_catalog.format(
      'alter table public.group_wird_plans drop constraint %I',
      constraint_name
    );
  end loop;

  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'group_wird_plans_target_amount_by_unit'
      and conrelid = 'public.group_wird_plans'::regclass
  ) then
    alter table public.group_wird_plans
      add constraint group_wird_plans_target_amount_by_unit
      check (
        (unit_type = 'pages' and target_amount between 1 and 604)
        or (unit_type = 'juz' and target_amount between 1 and 30)
        or (unit_type = 'surah' and target_amount between 1 and 114)
        or (unit_type = 'ayahs' and target_amount between 1 and 6236)
      );
  end if;
end
$$;

alter table public.group_wird_plans
  alter column effective_date drop default;

create or replace function public.enforce_group_wird_plan_date()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  grp_tz text;
  group_today date;
begin
  select g.timezone into grp_tz
  from public.groups g
  where g.id = new.group_id;

  if grp_tz is null then
    raise exception 'group not found';
  end if;

  group_today := (pg_catalog.now() at time zone grp_tz)::date;

  if new.effective_date is null then
    new.effective_date := group_today;
  elsif new.effective_date < group_today then
    raise exception 'effective_date cannot be in the past';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_group_wird_plan_date() from public, anon, authenticated;

drop trigger if exists group_wird_plans_enforce_date on public.group_wird_plans;
create trigger group_wird_plans_enforce_date
  before insert on public.group_wird_plans
  for each row execute function public.enforce_group_wird_plan_date();

drop policy if exists "Creators can add versioned wird plans" on public.group_wird_plans;
revoke insert, update, delete on table public.group_wird_plans from public, anon, authenticated;
grant select on table public.group_wird_plans to authenticated;

create or replace function public.create_group_wird_plan(
  target_group_id uuid,
  p_unit_type text,
  p_target_amount integer,
  p_start_reference text default null,
  p_effective_date date default null
)
returns public.group_wird_plans
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  grp public.groups;
  group_today date;
  clean_ref text := nullif(pg_catalog.btrim(coalesce(p_start_reference, '')), '');
  chosen_date date;
  created_plan public.group_wird_plans;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  select * into grp
  from public.groups g
  where g.id = target_group_id
  for update;

  if not found then
    raise exception 'group not found';
  end if;

  if grp.creator_id <> caller_id then
    raise exception 'only the group owner can perform this action';
  end if;

  if p_unit_type not in ('pages', 'juz', 'ayahs', 'surah') then
    raise exception 'invalid unit type';
  end if;

  if p_target_amount is null
     or (p_unit_type = 'pages' and p_target_amount not between 1 and 604)
     or (p_unit_type = 'juz' and p_target_amount not between 1 and 30)
     or (p_unit_type = 'surah' and p_target_amount not between 1 and 114)
     or (p_unit_type = 'ayahs' and p_target_amount not between 1 and 6236)
  then
    raise exception 'invalid target amount';
  end if;

  if clean_ref is not null and pg_catalog.char_length(clean_ref) > 80 then
    raise exception 'invalid start reference';
  end if;

  group_today := (pg_catalog.now() at time zone grp.timezone)::date;
  chosen_date := coalesce(p_effective_date, group_today);

  if chosen_date < group_today then
    raise exception 'effective_date cannot be in the past';
  end if;

  insert into public.group_wird_plans (
    group_id,
    unit_type,
    target_amount,
    start_reference,
    effective_date,
    created_by
  )
  values (
    target_group_id,
    p_unit_type,
    p_target_amount,
    clean_ref,
    chosen_date,
    caller_id
  )
  returning * into created_plan;

  return created_plan;
end;
$$;

-- Require an active shared wird plan (effective_date <= group's server-computed today)
-- before allowing a member to record today's completion.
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

  -- Compute today's date strictly on the server in the group's timezone.
  server_today := (pg_catalog.now() at time zone grp_tz)::date;

  if not exists (
    select 1
    from public.group_wird_plans p
    where p.group_id = target_group_id
      and p.effective_date <= server_today
  ) then
    raise exception 'no active wird plan for today';
  end if;

  insert into public.wird_completions (group_id, user_id, wird_date, completed_at)
  values (target_group_id, caller_id, server_today, pg_catalog.now())
  on conflict (group_id, user_id, wird_date) do nothing
  returning * into inserted_row;

  if inserted_row.id is null then
    raise exception 'wird already completed for today';
  end if;

  insert into public.activity_events (user_id, group_id, action, summary)
  values (caller_id, target_group_id, 'wird_completed', 'Completed today''s wird.');

  return inserted_row;
end;
$$;

-- ============================================================================
-- 4. Friendship security hardening (blocked_by, block/unblock, cooldown)
-- ============================================================================

alter table public.friendships
  add column if not exists blocked_by uuid references auth.users(id) on delete set null;

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'friendships_blocked_by_consistent'
      and conrelid = 'public.friendships'::regclass
  ) then
    alter table public.friendships
      add constraint friendships_blocked_by_consistent
      check (status = 'blocked' or blocked_by is null);
  end if;
end
$$;

-- Only show a blocked relationship row to the user who created the block.
drop policy if exists "Participants can view friendships" on public.friendships;
create policy "Participants can view friendships"
  on public.friendships for select
  to authenticated
  using (
    (select auth.uid()) in (requester_id, addressee_id)
    and (status <> 'blocked' or blocked_by = (select auth.uid()))
  );

create or replace function public.list_my_friendships()
returns table (
  friendship_id uuid,
  requester_id uuid,
  addressee_id uuid,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  peer_id uuid,
  peer_username text,
  peer_display_name text,
  peer_avatar_url text
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    f.id, f.requester_id, f.addressee_id, f.status,
    f.created_at, f.updated_at,
    p.id, p.username, p.display_name, p.avatar_url
  from public.friendships f
  join public.profiles p
    on p.id = case
      when f.requester_id = auth.uid() then f.addressee_id
      else f.requester_id
    end
  where auth.uid() is not null
    and auth.uid() in (f.requester_id, f.addressee_id)
    and (f.status <> 'blocked' or f.blocked_by = auth.uid())
  order by f.updated_at desc;
$$;

-- Exclude blocked pairs from username search in both directions.
create or replace function public.search_users_by_username(query_text text)
returns table (
  id uuid,
  username text,
  display_name text,
  avatar_url text
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select p.id, p.username, p.display_name, p.avatar_url
  from public.profiles p
  where auth.uid() is not null
    and p.id <> auth.uid()
    and pg_catalog.char_length(pg_catalog.btrim(coalesce(query_text, ''))) >= 2
    and pg_catalog.lower(p.username) like
      pg_catalog.lower(
        pg_catalog.replace(
          pg_catalog.replace(
            pg_catalog.replace(pg_catalog.btrim(query_text), E'\\', E'\\\\'),
            '%', E'\\%'
          ),
          '_', E'\\_'
        )
      ) || '%' escape E'\\'
    and not exists (
      select 1
      from public.friendships f
      where f.status = 'blocked'
        and (
          (f.requester_id = auth.uid() and f.addressee_id = p.id)
          or (f.requester_id = p.id and f.addressee_id = auth.uid())
        )
    )
  order by pg_catalog.lower(p.username) asc
  limit 20;
$$;

-- Enforce a 7-day cooldown after a declined friend request before retrying.
create or replace function public.send_friend_request(target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  actor_id uuid := auth.uid();
  existing public.friendships%rowtype;
  created_id uuid;
  pair_key text;
begin
  if actor_id is null then raise exception 'authentication required'; end if;
  if target_user_id is null or target_user_id = actor_id then
    raise exception 'cannot send a friend request to yourself';
  end if;
  if not exists (select 1 from public.profiles p where p.id = target_user_id) then
    raise exception 'user not found';
  end if;

  pair_key := least(actor_id::text, target_user_id::text)
    || ':' || greatest(actor_id::text, target_user_id::text);
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(pair_key, 0)
  );

  select * into existing
  from public.friendships f
  where (f.requester_id = actor_id and f.addressee_id = target_user_id)
     or (f.requester_id = target_user_id and f.addressee_id = actor_id)
  for update;

  if found then
    if existing.status = 'accepted' then raise exception 'already friends'; end if;
    if existing.status = 'blocked' then raise exception 'friend request unavailable'; end if;
    if existing.status = 'pending' then
      if existing.requester_id = actor_id then
        raise exception 'friend request already sent';
      end if;
      update public.friendships
        set status = 'accepted', blocked_by = null, updated_at = pg_catalog.now()
        where id = existing.id;
      return existing.id;
    end if;
    if existing.status = 'rejected' then
      if existing.requester_id <> actor_id then
        raise exception 'friend request was declined';
      end if;
      if existing.updated_at > pg_catalog.now() - interval '7 days' then
        raise exception 'please wait before sending another friend request';
      end if;
      update public.friendships
        set status = 'pending', blocked_by = null, updated_at = pg_catalog.now()
        where id = existing.id;
      return existing.id;
    end if;
  end if;

  insert into public.friendships (requester_id, addressee_id, status)
  values (actor_id, target_user_id, 'pending')
  returning id into created_id;
  return created_id;
end;
$$;

create or replace function public.block_user(target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  actor_id uuid := auth.uid();
  existing public.friendships%rowtype;
  pair_key text;
  result_id uuid;
begin
  if actor_id is null then
    raise exception 'authentication required';
  end if;

  if target_user_id is null or target_user_id = actor_id then
    raise exception 'action unavailable';
  end if;

  if not exists (select 1 from public.profiles p where p.id = target_user_id) then
    raise exception 'user not found';
  end if;

  pair_key := least(actor_id::text, target_user_id::text)
    || ':' || greatest(actor_id::text, target_user_id::text);
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(pair_key, 0)
  );

  select * into existing
  from public.friendships f
  where (f.requester_id = actor_id and f.addressee_id = target_user_id)
     or (f.requester_id = target_user_id and f.addressee_id = actor_id)
  for update;

  if found then
    if existing.status = 'blocked' then
      if existing.blocked_by = actor_id then
        return existing.id;
      end if;
      raise exception 'action unavailable';
    end if;

    update public.friendships
    set
      status = 'blocked',
      blocked_by = actor_id,
      updated_at = pg_catalog.now()
    where id = existing.id
    returning id into result_id;
  else
    insert into public.friendships (requester_id, addressee_id, status, blocked_by)
    values (actor_id, target_user_id, 'blocked', actor_id)
    returning id into result_id;
  end if;

  -- Cancel any pending group invitations between the two users in either direction.
  update public.group_invitations gi
  set
    status = 'cancelled',
    updated_at = pg_catalog.now()
  where gi.status = 'pending'
    and (
      (gi.inviter_id = actor_id and gi.invitee_id = target_user_id)
      or (gi.inviter_id = target_user_id and gi.invitee_id = actor_id)
    );

  return result_id;
end;
$$;

create or replace function public.unblock_user(target_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  actor_id uuid := auth.uid();
  pair_key text;
  affected integer;
begin
  if actor_id is null then
    raise exception 'authentication required';
  end if;

  if target_user_id is null or target_user_id = actor_id then
    raise exception 'action unavailable';
  end if;

  pair_key := least(actor_id::text, target_user_id::text)
    || ':' || greatest(actor_id::text, target_user_id::text);
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(pair_key, 0)
  );

  delete from public.friendships f
  where (
      (f.requester_id = actor_id and f.addressee_id = target_user_id)
      or (f.requester_id = target_user_id and f.addressee_id = actor_id)
    )
    and f.status = 'blocked'
    and f.blocked_by = actor_id;

  get diagnostics affected = row_count;
  if affected = 0 then
    raise exception 'blocked user not found';
  end if;

  return true;
end;
$$;

-- ============================================================================
-- 5. Least-privilege RPC execution grants
-- ============================================================================

revoke all on function public.create_group_atomic(text, text, text) from public, anon;
revoke all on function public.update_group_details(uuid, text, text, text) from public, anon;
revoke all on function public.leave_group(uuid) from public, anon;
revoke all on function public.remove_group_member(uuid, uuid) from public, anon;
revoke all on function public.invite_friend_to_group(uuid, uuid) from public, anon;
revoke all on function public.respond_to_group_invitation(uuid, text) from public, anon;
revoke all on function public.cancel_group_invitation(uuid) from public, anon;
revoke all on function public.list_my_group_invitations() from public, anon;
revoke all on function public.create_group_wird_plan(uuid, text, integer, text, date) from public, anon;
revoke all on function public.record_wird_completion(uuid) from public, anon;
revoke all on function public.list_my_friendships() from public, anon;
revoke all on function public.search_users_by_username(text) from public, anon;
revoke all on function public.send_friend_request(uuid) from public, anon;
revoke all on function public.block_user(uuid) from public, anon;
revoke all on function public.unblock_user(uuid) from public, anon;

grant execute on function public.create_group_atomic(text, text, text) to authenticated;
grant execute on function public.update_group_details(uuid, text, text, text) to authenticated;
grant execute on function public.leave_group(uuid) to authenticated;
grant execute on function public.remove_group_member(uuid, uuid) to authenticated;
grant execute on function public.invite_friend_to_group(uuid, uuid) to authenticated;
grant execute on function public.respond_to_group_invitation(uuid, text) to authenticated;
grant execute on function public.cancel_group_invitation(uuid) to authenticated;
grant execute on function public.list_my_group_invitations() to authenticated;
grant execute on function public.create_group_wird_plan(uuid, text, integer, text, date) to authenticated;
grant execute on function public.record_wird_completion(uuid) to authenticated;
grant execute on function public.list_my_friendships() to authenticated;
grant execute on function public.search_users_by_username(text) to authenticated;
grant execute on function public.send_friend_request(uuid) to authenticated;
grant execute on function public.block_user(uuid) to authenticated;
grant execute on function public.unblock_user(uuid) to authenticated;
