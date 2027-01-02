-- In-app notifications: friend request, request accepted, group invite.
alter table public.notifications
  add column if not exists actor_id uuid references auth.users(id) on delete cascade,
  add column if not exists ref_id uuid;

create unique index if not exists notifications_ref_unique_idx
  on public.notifications (user_id, kind, ref_id) where ref_id is not null;

create or replace function public.put_notification(
  target_user uuid, actor uuid, notification_kind text, ref uuid, target_group uuid
) returns void language sql security definer set search_path = pg_catalog, public as $$
  insert into public.notifications (user_id, actor_id, kind, ref_id, group_id, title, body)
  values (target_user, actor, notification_kind, ref, target_group, 'WIRD', '')
  on conflict (user_id, kind, ref_id) where ref_id is not null
  do update set actor_id = excluded.actor_id, is_read = false, created_at = pg_catalog.now();
$$;

create or replace function public.notify_friendship_change()
returns trigger language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if tg_op = 'DELETE' then
    delete from public.notifications
      where ref_id = old.id and kind in ('friend_request', 'friend_accepted');
    return old;
  end if;
  if tg_op = 'UPDATE' and new.status = old.status then return new; end if;

  if new.status = 'pending' then
    perform public.put_notification(new.addressee_id, new.requester_id, 'friend_request', new.id, null);
  elsif new.status = 'accepted' and tg_op = 'UPDATE' then
    update public.notifications set is_read = true
      where ref_id = new.id and kind = 'friend_request';
    perform public.put_notification(new.requester_id, new.addressee_id, 'friend_accepted', new.id, null);
  elsif new.status = 'rejected' then
    delete from public.notifications where ref_id = new.id and kind = 'friend_request';
  elsif new.status = 'blocked' then
    delete from public.notifications
      where (user_id = new.requester_id and actor_id = new.addressee_id)
         or (user_id = new.addressee_id and actor_id = new.requester_id);
  end if;
  return new;
end;
$$;

create or replace function public.notify_group_invitation_change()
returns trigger language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if tg_op = 'DELETE' then
    delete from public.notifications where ref_id = old.id and kind = 'group_invite';
    return old;
  end if;
  if tg_op = 'UPDATE' and new.status = old.status then return new; end if;

  if new.status = 'pending' then
    delete from public.notifications
      where user_id = new.invitee_id and group_id = new.group_id and kind = 'group_invite';
    perform public.put_notification(new.invitee_id, new.inviter_id, 'group_invite', new.id, new.group_id);
  elsif new.status = 'cancelled' then
    delete from public.notifications where ref_id = new.id and kind = 'group_invite';
  else
    update public.notifications set is_read = true
      where ref_id = new.id and kind = 'group_invite';
  end if;
  return new;
end;
$$;

revoke all on function public.put_notification(uuid, uuid, text, uuid, uuid) from public, anon, authenticated;
revoke all on function public.notify_friendship_change() from public, anon, authenticated;
revoke all on function public.notify_group_invitation_change() from public, anon, authenticated;

drop trigger if exists friendships_notify on public.friendships;
create trigger friendships_notify
  after insert or update of status or delete on public.friendships
  for each row execute function public.notify_friendship_change();

drop trigger if exists group_invitations_notify on public.group_invitations;
create trigger group_invitations_notify
  after insert or update of status or delete on public.group_invitations
  for each row execute function public.notify_group_invitation_change();

create or replace function public.list_my_notifications()
returns table (
  id uuid, user_id uuid, kind text, title text, body text, group_id uuid,
  is_read boolean, created_at timestamptz, actor_id uuid, actor_name text, group_name text
) language sql stable security definer set search_path = pg_catalog, public as $$
  select n.id, n.user_id, n.kind, n.title, n.body, n.group_id,
         n.is_read, n.created_at, n.actor_id, p.display_name, g.name
  from public.notifications n
  left join public.profiles p on p.id = n.actor_id
  left join public.groups g on g.id = n.group_id
  where n.user_id = auth.uid()
  order by n.created_at desc
  limit 50;
$$;
revoke all on function public.list_my_notifications() from public, anon;
grant execute on function public.list_my_notifications() to authenticated;

select public.put_notification(f.addressee_id, f.requester_id, 'friend_request', f.id, null)
  from public.friendships f where f.status = 'pending';
select public.put_notification(i.invitee_id, i.inviter_id, 'group_invite', i.id, i.group_id)
  from public.group_invitations i where i.status = 'pending';
