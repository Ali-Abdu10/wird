-- Lets a member undo their own completion for the current day in the group's timezone.
-- Earlier days cannot be removed, so streak history stays fixed.
create or replace function public.undo_wird_completion(target_group_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  grp_tz text;
  removed public.wird_completions;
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

  delete from public.wird_completions wc
  where wc.group_id = target_group_id
    and wc.user_id = caller_id
    and wc.wird_date = (pg_catalog.now() at time zone grp_tz)::date
  returning wc.* into removed;

  if removed.id is null then
    raise exception 'no completion to undo for today';
  end if;

  -- record_wird_completion wrote both rows in one transaction, so the timestamps match.
  delete from public.activity_events ae
  where ae.group_id = target_group_id
    and ae.user_id = caller_id
    and ae.action = 'wird_completed'
    and ae.created_at = removed.completed_at;

  return true;
end;
$$;

revoke all on function public.undo_wird_completion(uuid) from public, anon;
grant execute on function public.undo_wird_completion(uuid) to authenticated;
