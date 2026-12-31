-- Phase 4A security hardening.
-- The helper is SECURITY DEFINER to avoid recursive RLS checks, but callers
-- must never be able to probe membership for an arbitrary user ID.
-- Existing RLS policies and record_wird_completion pass auth.uid(), so their
-- behavior remains unchanged.

create or replace function public.is_group_member(
  target_group_id uuid,
  target_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    auth.uid() is not null
    and target_user_id = auth.uid()
    and exists (
      select 1
      from public.group_members gm
      where gm.group_id = target_group_id
        and gm.user_id = auth.uid()
    );
$$;

revoke all on function public.is_group_member(uuid, uuid) from public, anon;
grant execute on function public.is_group_member(uuid, uuid) to authenticated;
