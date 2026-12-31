-- Phase 4A follow-up hardening.
-- Serialize operations for each unordered pair to prevent simultaneous reverse
-- requests from racing into the unique pair index. Also make username prefix
-- search treat %, _ and backslash as literal characters.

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
  order by pg_catalog.lower(p.username) asc
  limit 20;
$$;

revoke all on function public.send_friend_request(uuid) from public, anon;
grant execute on function public.send_friend_request(uuid) to authenticated;
revoke all on function public.search_users_by_username(text) from public, anon;
grant execute on function public.search_users_by_username(text) to authenticated;
