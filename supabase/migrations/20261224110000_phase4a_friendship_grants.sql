-- Phase 4A hardening: friend lifecycle changes must go through the
-- SECURITY DEFINER RPCs, which enforce actor, state and transition rules.
-- Keep authenticated SELECT for participants; remove direct table writes.
revoke insert, update, delete on table public.friendships from authenticated;
grant select on table public.friendships to authenticated;
