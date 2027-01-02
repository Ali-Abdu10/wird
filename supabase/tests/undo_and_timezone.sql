-- WIRD database checks: undo-for-today and group timezone.
--
-- Run ONLY on a disposable local database. It creates fixed test users and groups.
-- Order: local-auth-stubs.sql, every migration in supabase/migrations (sorted), then this file.
--   psql -d wird -v ON_ERROR_STOP=1 -f supabase/tests/local-auth-stubs.sql
--   (apply migrations in name order)
--   psql -d wird -v ON_ERROR_STOP=1 -f supabase/tests/undo_and_timezone.sql
-- Every check prints PASS or stops with FAIL. Re-running needs a fresh database (fixed test users).

\set QUIET 1
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111','owner@x.test','{"username":"owner1","display_name":"Owner One"}'),
  ('22222222-2222-2222-2222-222222222222','member@x.test','{"username":"member2","display_name":"Member Two"}'),
  ('33333333-3333-3333-3333-333333333333','outsider@x.test','{"username":"outsider3","display_name":"Outsider Three"}');

create or replace function pg_temp.expect_error(stmt text, want text) returns void language plpgsql as $expect_error$
declare
  actual_error text;
begin
  -- Catch only errors raised by the statement, not our own assertion below.
  begin
    execute stmt;
  exception when others then
    actual_error := sqlerrm;
  end;

  if actual_error is null then
    raise exception 'FAIL: expected error containing [%] but statement succeeded', want;
  end if;

  if actual_error not ilike '%' || want || '%' then
    raise exception 'FAIL: wrong error [%] (wanted [%])', actual_error, want;
  end if;

  raise notice 'PASS error: %', want;
end $expect_error$;

create or replace function pg_temp.check(cond boolean, label text) returns void language plpgsql as $$
begin
  if not cond then raise exception 'FAIL: %', label; end if;
  raise notice 'PASS: %', label;
end $$;

-- Owner creates group and plan as authenticated user.
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select id as gid from public.create_group_atomic('Test group', null, 'UTC') \gset
select public.create_group_wird_plan(:'gid'::uuid, 'ayahs', 2, null, null);
reset role;
-- Member joins (direct insert as superuser; joining flow is tested elsewhere).
insert into public.group_members (group_id, user_id, role) values (:'gid', '22222222-2222-2222-2222-222222222222', 'member');

-- 1. Undo with nothing recorded today.
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select pg_temp.expect_error(format('select public.undo_wird_completion(%L::uuid)', :'gid'), 'no completion to undo for today');

-- 2. Record today, then a second record the same day must be refused.
select public.record_wird_completion(:'gid'::uuid);
select pg_temp.expect_error(format('select public.record_wird_completion(%L::uuid)', :'gid'), 'wird already completed for today');

-- 3. Undo removes today's completion and its activity event.
select public.undo_wird_completion(:'gid'::uuid);
reset role;
select pg_temp.check(not exists (select 1 from public.wird_completions where group_id = :'gid' and user_id = '22222222-2222-2222-2222-222222222222'), 'undo deletes today completion');
select pg_temp.check(not exists (select 1 from public.activity_events where group_id = :'gid' and user_id = '22222222-2222-2222-2222-222222222222' and action = 'wird_completed'), 'undo deletes its activity event');

-- 4. Yesterday's completion is history: undo must not touch it.
insert into public.wird_completions (group_id, user_id, wird_date, completed_at)
values (:'gid', '22222222-2222-2222-2222-222222222222', current_date - 1, now() - interval '1 day');
insert into public.activity_events (user_id, group_id, action, summary, created_at)
values ('22222222-2222-2222-2222-222222222222', :'gid', 'wird_completed', 'yesterday', now() - interval '1 day');
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select pg_temp.expect_error(format('select public.undo_wird_completion(%L::uuid)', :'gid'), 'no completion to undo for today');
reset role;
select pg_temp.check(exists (select 1 from public.wird_completions where group_id = :'gid' and wird_date = current_date - 1), 'undo leaves yesterday completion intact');
select pg_temp.check(exists (select 1 from public.activity_events where summary = 'yesterday'), 'undo leaves yesterday activity intact');

-- 5. Record works again after undo (today).
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select public.record_wird_completion(:'gid'::uuid);
select public.undo_wird_completion(:'gid'::uuid);
select public.record_wird_completion(:'gid'::uuid);
reset role;
select pg_temp.check((select count(*) from public.wird_completions where group_id = :'gid' and user_id = '22222222-2222-2222-2222-222222222222' and wird_date = current_date) = 1, 'record-undo-record leaves exactly one row');

-- 6. Non-member cannot undo or record.
set role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
select pg_temp.expect_error(format('select public.undo_wird_completion(%L::uuid)', :'gid'), 'not a member of this group');
select pg_temp.expect_error(format('select public.record_wird_completion(%L::uuid)', :'gid'), 'not a member of this group');

-- 7. Anonymous callers are rejected.
reset role;
set role anon;
select pg_temp.expect_error(format('select public.undo_wird_completion(%L::uuid)', :'gid'), 'permission denied');
reset role;
select 'ALL UNDO CHECKS DONE' as status;

create or replace function pg_temp.expect_error(stmt text, want text) returns void language plpgsql as $expect_error$
declare
  actual_error text;
begin
  -- Catch only errors raised by the statement, not our own assertion below.
  begin
    execute stmt;
  exception when others then
    actual_error := sqlerrm;
  end;

  if actual_error is null then
    raise exception 'FAIL: expected error containing [%] but statement succeeded', want;
  end if;

  if actual_error not ilike '%' || want || '%' then
    raise exception 'FAIL: wrong error [%] (wanted [%])', actual_error, want;
  end if;

  raise notice 'PASS error: %', want;
end $expect_error$;
create or replace function pg_temp.check(cond boolean, label text) returns void language plpgsql as $$
begin
  if not cond then raise exception 'FAIL: %', label; end if;
  raise notice 'PASS: %', label;
end $$;

-- Owner sets a valid timezone on their own profile (what the profile editor does).
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
update public.profiles set timezone = 'Africa/Addis_Ababa' where id = '11111111-1111-1111-1111-111111111111';
reset role;
select pg_temp.check((select timezone from public.profiles where id = '11111111-1111-1111-1111-111111111111') = 'Africa/Addis_Ababa', 'valid timezone saved on own profile');

-- Invalid timezone is rejected by the trigger.
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select pg_temp.expect_error($q$update public.profiles set timezone = 'Mars/Olympus' where id = '11111111-1111-1111-1111-111111111111'$q$, 'timezone');
-- Cannot edit someone else's profile (0 rows, no error).
update public.profiles set timezone = 'Asia/Riyadh' where id = '22222222-2222-2222-2222-222222222222';
reset role;
select pg_temp.check((select timezone from public.profiles where id = '22222222-2222-2222-2222-222222222222') = 'UTC', 'cannot change another user timezone');

-- Google-style timezone save: updated_at moves, so deviceTimezoneFor will not resave.
select pg_temp.check((select updated_at > created_at from public.profiles where id = '11111111-1111-1111-1111-111111111111'), 'profile edit bumps updated_at (no resave loop)');

-- Group day follows the GROUP timezone, not UTC. Kiritimati is UTC+14.
insert into public.groups (name, creator_id, timezone, is_private)
values ('Kiritimati group', '11111111-1111-1111-1111-111111111111', 'Pacific/Kiritimati', true);
select id as kgid from public.groups where name = 'Kiritimati group' \gset
insert into public.group_members (group_id, user_id, role) values (:'kgid', '11111111-1111-1111-1111-111111111111', 'owner');
insert into public.group_wird_plans (group_id, unit_type, target_amount, effective_date, created_by)
values (:'kgid', 'ayahs', 2, (now() at time zone 'Pacific/Kiritimati')::date, '11111111-1111-1111-1111-111111111111');
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select public.record_wird_completion(:'kgid'::uuid);
reset role;
select pg_temp.check((select wird_date from public.wird_completions where group_id = :'kgid') = (now() at time zone 'Pacific/Kiritimati')::date, 'completion dated by group timezone (Kiritimati)');

-- Undo uses the same group-day boundary.
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select public.undo_wird_completion(:'kgid'::uuid);
reset role;
select pg_temp.check(not exists (select 1 from public.wird_completions where group_id = :'kgid'), 'undo in group timezone removes today row');
select 'ALL TZ CHECKS DONE' as status;
