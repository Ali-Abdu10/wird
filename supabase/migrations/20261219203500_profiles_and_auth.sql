-- WIRD Phase 3: profiles, secure lifecycle, and RLS.
-- Apply only to an authorized development Supabase project.

create or replace function public.is_valid_username(value text)
returns boolean
language sql
immutable
as $$
  select value ~ '^[A-Za-z][A-Za-z0-9_]{2,23}$';
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text not null,
  avatar_url text,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (public.is_valid_username(username)),
  constraint profiles_display_name_length check (char_length(trim(display_name)) between 2 and 80),
  constraint profiles_timezone_not_empty check (char_length(trim(timezone)) > 0)
);

create unique index if not exists profiles_username_lower_idx on public.profiles (lower(username));
create index if not exists profiles_created_at_idx on public.profiles (created_at desc);

create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  new.id = old.id;
  new.created_at = old.created_at;
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
before update on public.profiles
for each row execute function public.set_profiles_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_username text := trim(coalesce(new.raw_user_meta_data ->> 'username', ''));
  requested_display_name text := trim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  requested_timezone text := trim(coalesce(new.raw_user_meta_data ->> 'timezone', 'UTC'));
begin
  if not public.is_valid_username(requested_username) then
    raise exception 'invalid username';
  end if;
  if char_length(requested_display_name) < 2 or char_length(requested_display_name) > 80 then
    raise exception 'invalid display name';
  end if;
  insert into public.profiles (id, username, display_name, timezone)
  values (new.id, requested_username, requested_display_name, requested_timezone);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;

drop policy if exists "Authenticated users can read profiles" on public.profiles;
create policy "Authenticated users can read profiles"
on public.profiles for select
to authenticated
using (true);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

revoke all on public.profiles from anon;
grant select, update on public.profiles to authenticated;
