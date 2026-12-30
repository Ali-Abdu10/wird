-- WIRD Development-Only Seed Data
-- WARNING: Never execute this file against a production Supabase database.
-- Intended for local `supabase db reset` / isolated development environments only.
--
-- Creates two sample confirmed accounts (passwordless placeholders in auth.users;
-- configure passwords or magic links via Supabase Auth Admin/Dashboard for interactive sign-in),
-- their accepted friendship, a private Fajr Circle group, an active wird plan,
-- a reading bookmark, and default notification preferences.

do $$
declare
  alice_id uuid := '11111111-1111-4111-8111-111111111111';
  bob_id   uuid := '22222222-2222-4222-8222-222222222222';
  group_id uuid := '33333333-3333-4333-8333-333333333333';
begin
  -- 1. Development auth users (profiles are created automatically by handle_new_user trigger)
  insert into auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  )
  values
    (
      alice_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'alice.dev@wird.local',
      pg_catalog.now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Amina","username":"amina_dev","timezone":"Asia/Riyadh"}'::jsonb,
      pg_catalog.now(),
      pg_catalog.now()
    ),
    (
      bob_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'omar.dev@wird.local',
      pg_catalog.now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Omar","username":"omar_dev","timezone":"UTC"}'::jsonb,
      pg_catalog.now(),
      pg_catalog.now()
    )
  on conflict (id) do nothing;

  -- 2. Accepted friendship between Amina and Omar
  insert into public.friendships (requester_id, addressee_id, status)
  values (alice_id, bob_id, 'accepted')
  on conflict do nothing;

  -- 3. Sample private group + memberships
  insert into public.groups (id, name, description, creator_id, timezone, is_private)
  values (
    group_id,
    'Fajr Circle',
    'Two calm pages every morning.',
    alice_id,
    'Asia/Riyadh',
    true
  )
  on conflict (id) do nothing;

  insert into public.group_members (group_id, user_id, role)
  values
    (group_id, alice_id, 'owner'),
    (group_id, bob_id, 'member')
  on conflict (group_id, user_id) do nothing;

  -- 4. Active wird plan starting today in group timezone (Asia/Riyadh)
  if not exists (
    select 1 from public.group_wird_plans p where p.group_id = group_id
  ) then
    insert into public.group_wird_plans (
      group_id,
      unit_type,
      target_amount,
      start_reference,
      effective_date,
      created_by
    )
    values (
      group_id,
      'pages',
      2,
      'Al-Baqarah 1',
      (pg_catalog.now() at time zone 'Asia/Riyadh')::date,
      alice_id
    );
  end if;

  -- 5. Sample reading bookmark for Amina
  insert into public.reading_bookmarks (
    user_id,
    surah_number,
    ayah_number,
    page_number,
    surah_name,
    juz_number
  )
  values (alice_id, 2, 1, 2, 'Al-Baqarah', 1)
  on conflict (user_id) do nothing;

  -- 6. Default notification preferences
  insert into public.notification_preferences (
    user_id,
    reminder_enabled,
    reminder_hour,
    reminder_minute,
    quiet_encouragement
  )
  values
    (alice_id, true, 6, 0, true),
    (bob_id, false, 8, 0, true)
  on conflict (user_id) do nothing;
end
$$;
