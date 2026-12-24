-- Phase 4A: secure, complete friend lifecycle and private peer summaries.
-- Additive migration: leaves existing tables and historical rows intact.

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
  order by f.updated_at desc;
$$;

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
begin
  if actor_id is null then raise exception 'authentication required'; end if;
  if target_user_id is null or target_user_id = actor_id then
    raise exception 'cannot send a friend request to yourself';
  end if;
  if not exists (select 1 from public.profiles p where p.id = target_user_id) then
    raise exception 'user not found';
  end if;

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
        set status = 'accepted', updated_at = pg_catalog.now()
        where id = existing.id;
      return existing.id;
    end if;
    if existing.status = 'rejected' then
      if existing.requester_id <> actor_id then
        raise exception 'friend request was declined';
      end if;
      update public.friendships
        set status = 'pending', updated_at = pg_catalog.now()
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

create or replace function public.respond_to_friend_request(
  target_friendship_id uuid,
  response_status text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  affected integer;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if response_status not in ('accepted', 'rejected') then
    raise exception 'invalid response';
  end if;
  update public.friendships
    set status = response_status, updated_at = pg_catalog.now()
    where id = target_friendship_id
      and addressee_id = auth.uid()
      and status = 'pending';
  get diagnostics affected = row_count;
  if affected = 0 then raise exception 'friend request not found or no longer pending'; end if;
  return true;
end;
$$;

create or replace function public.cancel_friend_request(target_friendship_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  affected integer;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  delete from public.friendships
    where id = target_friendship_id
      and requester_id = auth.uid()
      and status = 'pending';
  get diagnostics affected = row_count;
  if affected = 0 then raise exception 'outgoing request not found or no longer pending'; end if;
  return true;
end;
$$;

create or replace function public.remove_friend(target_friendship_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  affected integer;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  delete from public.friendships
    where id = target_friendship_id
      and auth.uid() in (requester_id, addressee_id)
      and status = 'accepted';
  get diagnostics affected = row_count;
  if affected = 0 then raise exception 'friendship not found'; end if;
  return true;
end;
$$;

revoke all on function public.list_my_friendships() from public, anon;
revoke all on function public.send_friend_request(uuid) from public, anon;
revoke all on function public.respond_to_friend_request(uuid, text) from public, anon;
revoke all on function public.cancel_friend_request(uuid) from public, anon;
revoke all on function public.remove_friend(uuid) from public, anon;

grant execute on function public.list_my_friendships() to authenticated;
grant execute on function public.send_friend_request(uuid) to authenticated;
grant execute on function public.respond_to_friend_request(uuid, text) to authenticated;
grant execute on function public.cancel_friend_request(uuid) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
