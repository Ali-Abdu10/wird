-- WIRD Phase 3 Security Remediation Migration
-- Corrective migration: does NOT modify 20261219203500_profiles_and_auth.sql.
-- Safe and repeatable (idempotent) where supported by PostgreSQL.
-- Note: Uses ENABLE ROW LEVEL SECURITY (without FORCE ROW LEVEL SECURITY) so that
-- handle_new_user() (SECURITY DEFINER, owned by the migration role) can insert
-- new user profiles even if applied by a non-superuser role without BYPASSRLS,
-- while anon and authenticated roles remain strictly enforced by RLS and grants.

-- 1. Harden username validator with pg_catalog-first search_path
create or replace function public.is_valid_username(value text)
returns boolean
language sql
immutable
set search_path = pg_catalog, public
as $$
  select value is not null and value ~ '^[A-Za-z][A-Za-z0-9_]{2,23}$';
$$;

-- 2. Add safe IANA timezone validator with pg_catalog-first search_path
create or replace function public.is_valid_timezone(value text)
returns boolean
language sql
stable
set search_path = pg_catalog, public
as $$
  select value is not null
    and exists (
      select 1
      from pg_catalog.pg_timezone_names
      where name = value
    );
$$;

-- 3. Add safe profile image URL validator (https only, no control chars, max 2048 chars)
create or replace function public.is_valid_avatar_url(value text)
returns boolean
language sql
immutable
set search_path = pg_catalog, public
as $$
  select value is null
    or (
      pg_catalog.char_length(value) <= 2048
      and value ~ '^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?(/[^[:space:]<>"''\\]*)?$'
      and value !~* '^https://[^/]*@'
    );
$$;

-- 4. Ensure case-insensitive unique index on username exists for concurrent registration safety
create unique index if not exists profiles_username_lower_idx
  on public.profiles (pg_catalog.lower(username));

-- 5. Add CHECK constraint for avatar_url safety
do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'profiles_avatar_url_safe'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_avatar_url_safe
      check (public.is_valid_avatar_url(avatar_url));
  end if;
end
$$;

-- 6. Harden profile validation & updated_at trigger (enforces IANA timezone + immutable fields)
create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  if not public.is_valid_username(new.username) then
    raise exception 'invalid username';
  end if;

  if pg_catalog.char_length(pg_catalog.btrim(new.display_name)) < 2
     or pg_catalog.char_length(pg_catalog.btrim(new.display_name)) > 80 then
    raise exception 'invalid display name';
  end if;

  if not public.is_valid_timezone(new.timezone) then
    raise exception 'invalid timezone';
  end if;

  if not public.is_valid_avatar_url(new.avatar_url) then
    raise exception 'invalid avatar url';
  end if;

  new.display_name = pg_catalog.btrim(new.display_name);
  new.timezone = pg_catalog.btrim(new.timezone);
  new.updated_at = pg_catalog.now();
  new.id = old.id;
  new.created_at = old.created_at;
  return new;
end;
$$;

-- Also validate fields on direct INSERTs (e.g., via trigger/service role)
create or replace function public.validate_profile_insert()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  if not public.is_valid_username(new.username) then
    raise exception 'invalid username';
  end if;

  if pg_catalog.char_length(pg_catalog.btrim(new.display_name)) < 2
     or pg_catalog.char_length(pg_catalog.btrim(new.display_name)) > 80 then
    raise exception 'invalid display name';
  end if;

  if not public.is_valid_timezone(new.timezone) then
    raise exception 'invalid timezone';
  end if;

  if not public.is_valid_avatar_url(new.avatar_url) then
    raise exception 'invalid avatar url';
  end if;

  new.display_name = pg_catalog.btrim(new.display_name);
  new.timezone = pg_catalog.btrim(new.timezone);
  return new;
end;
$$;

drop trigger if exists profiles_validate_insert on public.profiles;
create trigger profiles_validate_insert
  before insert on public.profiles
  for each row execute function public.validate_profile_insert();

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_profiles_updated_at();

-- 7. Harden SECURITY DEFINER trigger function handle_new_user
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  requested_username text := pg_catalog.btrim(coalesce(new.raw_user_meta_data ->> 'username', ''));
  requested_display_name text := pg_catalog.btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  requested_timezone text := pg_catalog.btrim(coalesce(nullif(new.raw_user_meta_data ->> 'timezone', ''), 'UTC'));
begin
  if not public.is_valid_username(requested_username) then
    raise exception 'invalid username';
  end if;

  if pg_catalog.char_length(requested_display_name) < 2
     or pg_catalog.char_length(requested_display_name) > 80 then
    raise exception 'invalid display name';
  end if;

  if not public.is_valid_timezone(requested_timezone) then
    raise exception 'invalid timezone';
  end if;

  insert into public.profiles (id, username, display_name, timezone)
  values (new.id, requested_username, requested_display_name, requested_timezone);

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- 8. Tighten RLS policies: users can ONLY read and update their own profile.
-- Intentionally avoid FORCE ROW LEVEL SECURITY so the table owner role executing
-- handle_new_user() is never blocked even without BYPASSRLS.
alter table public.profiles enable row level security;
alter table public.profiles no force row level security;

drop policy if exists "Authenticated users can read profiles" on public.profiles;
drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Explicitly ensure no INSERT or DELETE policies exist for ordinary authenticated users
drop policy if exists "Users can insert their own profile" on public.profiles;
drop policy if exists "Users can delete their own profile" on public.profiles;

-- 9. Enforce least-privilege table and column grants
revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name, username, timezone) on table public.profiles to authenticated;
