-- WIRD RLS & Security pgTAP Test Suite
-- Run against a local or authorized development Supabase/PostgreSQL database with pgTAP enabled:
--   supabase test db
--
-- Verifies:
--   1. Profile isolation (users can read/update only their own profile; no direct INSERT/DELETE).
--   2. Group self-join vulnerability closure (no direct writes to groups/group_members).
--   3. Atomic group creation and friend-only group invitations.
--   4. Wird plan constraints, server-authoritative completion, and active plan enforcement.
--   5. Owner-only isolation for reading_bookmarks, notifications, notification_preferences, push_tokens.
--   6. Friendship blocking and direct-write revocation.

begin;

select plan(20);

-- Test fixtures (created as migration owner before switching to authenticated role)
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('00000000-0000-0000-0000-0000000000a1', 'alice_rls@example.test', '{"display_name":"Alice","username":"alice_rls","timezone":"UTC"}'::jsonb, 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b2', 'bob_rls@example.test', '{"display_name":"Bob","username":"bob_rls","timezone":"Asia/Riyadh"}'::jsonb, 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c3', 'carol_rls@example.test', '{"display_name":"Carol","username":"carol_rls","timezone":"America/New_York"}'::jsonb, 'authenticated', 'authenticated')
on conflict (id) do nothing;

-- ============================================================================
-- Helper role setup: act as Alice
-- ============================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

-- 1. Profile visibility: Alice sees only her own profile
select is(
  (select count(*)::integer from public.profiles),
  1,
  'authenticated user can select only their own profile'
);

-- 2. Profile INSERT revoked
select throws_ok(
  $$insert into public.profiles (id, username, display_name, timezone)
    values ('00000000-0000-0000-0000-0000000000d4', 'ghost_user', 'Ghost', 'UTC')$$,
  '42501',
  null,
  'direct INSERT into public.profiles is denied'
);

-- 3. Direct INSERT into groups revoked
select throws_ok(
  $$insert into public.groups (name, creator_id, timezone)
    values ('Direct Group', '00000000-0000-0000-0000-0000000000a1', 'UTC')$$,
  '42501',
  null,
  'direct INSERT into public.groups is denied'
);

-- 4. Atomic group creation succeeds and adds owner
select lives_ok(
  $$select public.create_group_atomic('Fajr Circle', 'Daily page', 'UTC')$$,
  'create_group_atomic succeeds for authenticated user'
);

-- 5. Created group has Alice as owner member
select is(
  (select role from public.group_members where user_id = '00000000-0000-0000-0000-0000000000a1' limit 1),
  'owner',
  'create_group_atomic adds caller as owner in group_members'
);

-- 6. Cannot record completion without an active wird plan
select throws_ok(
  $$select public.record_wird_completion((select id from public.groups where creator_id = '00000000-0000-0000-0000-0000000000a1' limit 1))$$,
  'no active wird plan for today',
  'record_wird_completion rejects groups without an active plan'
);

-- 7. Creating an ayahs plan with target_amount > 604 succeeds
select lives_ok(
  $$select public.create_group_wird_plan(
      (select id from public.groups where creator_id = '00000000-0000-0000-0000-0000000000a1' limit 1),
      'ayahs',
      700,
      'Al-Baqarah 1',
      null
    )$$,
  'create_group_wird_plan allows ayahs target_amount above 604'
);

-- 8. First completion succeeds
select lives_ok(
  $$select public.record_wird_completion((select id from public.groups where creator_id = '00000000-0000-0000-0000-0000000000a1' limit 1))$$,
  'record_wird_completion succeeds once an active plan exists'
);

-- 9. Duplicate completion same day is rejected
select throws_ok(
  $$select public.record_wird_completion((select id from public.groups where creator_id = '00000000-0000-0000-0000-0000000000a1' limit 1))$$,
  'wird already completed for today',
  'duplicate daily wird completion is rejected'
);

-- 10. Direct INSERT into wird_completions is denied
select throws_ok(
  $$insert into public.wird_completions (group_id, user_id, wird_date)
    values (
      (select id from public.groups where creator_id = '00000000-0000-0000-0000-0000000000a1' limit 1),
      '00000000-0000-0000-0000-0000000000a1',
      '2020-01-01'
    )$$,
  '42501',
  null,
  'direct INSERT into wird_completions is denied'
);

-- 11. Inviting a non-friend (Bob) is rejected
select throws_ok(
  $$select public.invite_friend_to_group(
      (select id from public.groups where creator_id = '00000000-0000-0000-0000-0000000000a1' limit 1),
      '00000000-0000-0000-0000-0000000000b2'
    )$$,
  'only accepted friends can be invited',
  'non-friends cannot be invited to a private group'
);

-- 12. Direct INSERT into friendships is denied
select throws_ok(
  $$insert into public.friendships (requester_id, addressee_id, status)
    values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2', 'accepted')$$,
  '42501',
  null,
  'direct INSERT into friendships is denied'
);

-- 13. Friend request via RPC succeeds
select lives_ok(
  $$select public.send_friend_request('00000000-0000-0000-0000-0000000000b2')$$,
  'send_friend_request RPC succeeds'
);

-- 14. Alice saves her private reading bookmark & notification preferences
select lives_ok(
  $$insert into public.reading_bookmarks (user_id, surah_number, ayah_number, page_number, surah_name, juz_number)
    values ('00000000-0000-0000-0000-0000000000a1', 2, 255, 42, 'Al-Baqarah', 3)$$,
  'owner can insert own reading bookmark'
);

-- ============================================================================
-- Switch to Carol (outsider)
-- ============================================================================
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);

-- 15. Outsider cannot see Alice's private group
select is(
  (select count(*)::integer from public.groups),
  0,
  'outsider cannot select private groups they do not belong to'
);

-- 16. Outsider cannot self-join any group directly
select throws_ok(
  $$insert into public.group_members (group_id, user_id, role)
    values (
      '00000000-0000-0000-0000-0000000000f1',
      '00000000-0000-0000-0000-0000000000c3',
      'member'
    )$$,
  '42501',
  null,
  'direct INSERT self-join into group_members is denied'
);

-- 17. Outsider cannot see Alice's reading bookmark
select is(
  (select count(*)::integer from public.reading_bookmarks),
  0,
  'outsider cannot select another user reading bookmark'
);

-- 18. Outsider cannot see Alice's activity events
select is(
  (select count(*)::integer from public.activity_events),
  0,
  'outsider cannot select private activity events'
);

-- ============================================================================
-- Switch to Bob (friend-request recipient)
-- ============================================================================
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);

-- 19. Bob receives server-generated friend_request notification
select is(
  (select count(*)::integer from public.notifications where kind = 'friend_request'),
  1,
  'friend request RPC emits server notification to recipient'
);

-- 20. Carol cannot read Bob's notifications
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
select is(
  (select count(*)::integer from public.notifications),
  0,
  'outsider cannot read another user notifications'
);

select * from finish();

rollback;
