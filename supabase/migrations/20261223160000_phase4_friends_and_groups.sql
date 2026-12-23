-- WIRD Phase 4: Private Friends & Groups with strict RLS and least-privilege grants.

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'blocked')),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint friendships_no_self check (requester_id <> addressee_id)
);

-- Enforce a single friendship record per unordered user pair
create unique index if not exists friendships_pair_unique_idx
  on public.friendships (
    least(requester_id, addressee_id),
    greatest(requester_id, addressee_id)
  );

create index if not exists friendships_requester_idx on public.friendships (requester_id);
create index if not exists friendships_addressee_idx on public.friendships (addressee_id);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (pg_catalog.char_length(pg_catalog.btrim(name)) between 2 and 80),
  description text check (description is null or pg_catalog.char_length(description) <= 300),
  creator_id uuid not null references auth.users(id) on delete cascade,
  timezone text not null default 'UTC' check (public.is_valid_timezone(timezone)),
  is_private boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create index if not exists groups_creator_idx on public.groups (creator_id);

create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default pg_catalog.now(),
  primary key (group_id, user_id)
);

create index if not exists group_members_user_idx on public.group_members (user_id);

-- Helper function to avoid RLS recursion on group_members
create or replace function public.is_group_member(target_group_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = target_group_id
      and gm.user_id = target_user_id
  );
$$;

revoke all on function public.is_group_member(uuid, uuid) from public, anon;
grant execute on function public.is_group_member(uuid, uuid) to authenticated;

-- Minimal username lookup RPC without opening public.profiles SELECT to everyone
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
    and pg_catalog.lower(p.username) like pg_catalog.lower(pg_catalog.btrim(query_text)) || '%'
  order by pg_catalog.lower(p.username) asc
  limit 20;
$$;

revoke all on function public.search_users_by_username(text) from public, anon;
grant execute on function public.search_users_by_username(text) to authenticated;

-- Enable RLS
alter table public.friendships enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;

-- Friendships policies
drop policy if exists "Participants can view friendships" on public.friendships;
create policy "Participants can view friendships"
  on public.friendships for select
  to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

drop policy if exists "Users can send friend requests" on public.friendships;
create policy "Users can send friend requests"
  on public.friendships for insert
  to authenticated
  with check ((select auth.uid()) = requester_id and status = 'pending');

drop policy if exists "Addressee can respond to friend requests" on public.friendships;
create policy "Addressee can respond to friend requests"
  on public.friendships for update
  to authenticated
  using ((select auth.uid()) = addressee_id)
  with check ((select auth.uid()) = addressee_id and status in ('accepted', 'rejected', 'blocked'));

drop policy if exists "Participants can remove friendships" on public.friendships;
create policy "Participants can remove friendships"
  on public.friendships for delete
  to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

-- Groups policies
drop policy if exists "Members can view their groups" on public.groups;
create policy "Members can view their groups"
  on public.groups for select
  to authenticated
  using (public.is_group_member(id, (select auth.uid())) or creator_id = (select auth.uid()));

drop policy if exists "Users can create groups" on public.groups;
create policy "Users can create groups"
  on public.groups for insert
  to authenticated
  with check (creator_id = (select auth.uid()));

drop policy if exists "Creators can update their groups" on public.groups;
create policy "Creators can update their groups"
  on public.groups for update
  to authenticated
  using (creator_id = (select auth.uid()))
  with check (creator_id = (select auth.uid()));

-- Group members policies
drop policy if exists "Members can view group roster" on public.group_members;
create policy "Members can view group roster"
  on public.group_members for select
  to authenticated
  using (public.is_group_member(group_id, (select auth.uid())));

drop policy if exists "Creators can add initial or invited members" on public.group_members;
create policy "Creators can add initial or invited members"
  on public.group_members for insert
  to authenticated
  with check (
    exists (
      select 1 from public.groups g
      where g.id = group_id and g.creator_id = (select auth.uid())
    )
    or user_id = (select auth.uid())
  );

drop policy if exists "Users can leave or creators can remove members" on public.group_members;
create policy "Users can leave or creators can remove members"
  on public.group_members for delete
  to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.groups g
      where g.id = group_id and g.creator_id = (select auth.uid())
    )
  );

-- Grants
revoke all on table public.friendships from public, anon;
revoke all on table public.groups from public, anon;
revoke all on table public.group_members from public, anon;

grant select, insert, update, delete on table public.friendships to authenticated;
grant select, insert, update on table public.groups to authenticated;
grant select, insert, delete on table public.group_members to authenticated;
