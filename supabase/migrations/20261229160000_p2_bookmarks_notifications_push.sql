-- WIRD Phase P2: Unified Quran Bookmarks, Server-Generated Notifications,
-- Structured Activity Events, Realtime Publication, Reminder Preferences, & Push Tokens.
-- Additive migration: does NOT modify prior migrations.

-- ============================================================================
-- 1. Extend reading_bookmarks with exact surah_number & ayah_number
-- ============================================================================

alter table public.reading_bookmarks
  add column if not exists surah_number integer not null default 1,
  add column if not exists ayah_number integer not null default 1;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'reading_bookmarks_surah_number_check'
      and conrelid = 'public.reading_bookmarks'::regclass
  ) then
    alter table public.reading_bookmarks
      add constraint reading_bookmarks_surah_number_check
      check (surah_number between 1 and 114);
  end if;

  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'reading_bookmarks_ayah_number_check'
      and conrelid = 'public.reading_bookmarks'::regclass
  ) then
    alter table public.reading_bookmarks
      add constraint reading_bookmarks_ayah_number_check
      check (ayah_number between 1 and 286);
  end if;
end
$$;

-- ============================================================================
-- 2. Structured i18n payloads for notifications & activity_events
-- ============================================================================

alter table public.notifications
  add column if not exists data jsonb not null default '{}'::jsonb;

alter table public.activity_events
  add column if not exists metadata jsonb not null default '{}'::jsonb;

-- ============================================================================
-- 3. Notification preferences & Expo push tokens (strictly owner-scoped RLS)
-- ============================================================================

create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reminder_enabled boolean not null default false,
  reminder_hour smallint not null default 8 check (reminder_hour between 0 and 23),
  reminder_minute smallint not null default 0 check (reminder_minute between 0 and 59),
  quiet_encouragement boolean not null default true,
  updated_at timestamptz not null default pg_catalog.now()
);

alter table public.notification_preferences enable row level security;

drop policy if exists "Users manage their own notification preferences" on public.notification_preferences;
create policy "Users manage their own notification preferences"
  on public.notification_preferences for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on table public.notification_preferences from public, anon;
grant select, insert, update, delete on table public.notification_preferences to authenticated;

create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expo_push_token text not null unique check (pg_catalog.char_length(pg_catalog.btrim(expo_push_token)) between 1 and 256),
  platform text not null check (platform in ('ios', 'android', 'web')),
  timezone text not null default 'UTC' check (public.is_valid_timezone(timezone)),
  updated_at timestamptz not null default pg_catalog.now()
);

create index if not exists push_tokens_user_idx
  on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;

drop policy if exists "Users manage their own push tokens" on public.push_tokens;
create policy "Users manage their own push tokens"
  on public.push_tokens for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on table public.push_tokens from public, anon;
grant select, insert, update, delete on table public.push_tokens to authenticated;

-- ============================================================================
-- 4. Notification & activity helper RPCs
-- ============================================================================

create or replace function public.mark_all_notifications_read()
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  updated_count integer;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  update public.notifications
  set is_read = true
  where user_id = caller_id
    and is_read = false;

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

create or replace function public.list_my_activity_feed(p_limit integer default 50)
returns table (
  id uuid,
  user_id uuid,
  username text,
  display_name text,
  avatar_url text,
  group_id uuid,
  group_name text,
  action text,
  summary text,
  metadata jsonb,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    ae.id,
    ae.user_id,
    pr.username,
    pr.display_name,
    pr.avatar_url,
    ae.group_id,
    g.name as group_name,
    ae.action,
    ae.summary,
    ae.metadata,
    ae.created_at
  from public.activity_events ae
  join public.profiles pr on pr.id = ae.user_id
  left join public.groups g on g.id = ae.group_id
  where auth.uid() is not null
    and (
      ae.user_id = auth.uid()
      or (
        ae.group_id is not null
        and exists (
          select 1
          from public.group_members gm
          where gm.group_id = ae.group_id
            and gm.user_id = auth.uid()
        )
      )
    )
  order by ae.created_at desc
  limit pg_catalog.least(pg_catalog.greatest(coalesce(p_limit, 50), 1), 100);
$$;

-- Include metadata in get_my_dashboard().recent_activity
create or replace function public.get_my_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  user_tz text;
  user_today date;
  all_dates date[];
  personal_streak record;
  week_days_json jsonb;
  groups_count integer;
  friends_count integer;
  groups_json jsonb;
  activity_json jsonb;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  select coalesce(p.timezone, 'UTC') into user_tz
  from public.profiles p
  where p.id = caller_id;

  user_tz := coalesce(user_tz, 'UTC');
  user_today := (pg_catalog.now() at time zone user_tz)::date;

  select pg_catalog.array_agg(distinct wc.wird_date order by wc.wird_date desc)
  into all_dates
  from public.wird_completions wc
  where wc.user_id = caller_id;

  select * into personal_streak
  from public.compute_streak_stats(all_dates, user_today);

  select pg_catalog.jsonb_agg(
    pg_catalog.jsonb_build_object(
      'date', pg_catalog.to_char(d.day, 'YYYY-MM-DD'),
      'done', (all_dates is not null and d.day = any(all_dates))
    )
    order by d.day asc
  )
  into week_days_json
  from pg_catalog.generate_series(user_today - 6, user_today, interval '1 day') as d(day);

  select pg_catalog.count(*)::integer into groups_count
  from public.group_members gm
  where gm.user_id = caller_id;

  select pg_catalog.count(*)::integer into friends_count
  from public.friendships f
  where f.status = 'accepted'
    and caller_id in (f.requester_id, f.addressee_id);

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', gr.id,
        'name', gr.name,
        'description', gr.description,
        'creator_id', gr.creator_id,
        'timezone', gr.timezone,
        'is_private', gr.is_private,
        'role', gr.role,
        'group_today', pg_catalog.to_char(gr.group_today, 'YYYY-MM-DD'),
        'member_count', gr.member_count,
        'completed_today_count', gr.completed_today_count,
        'my_completed_today', gr.my_completed_today,
        'my_current_streak', gr.my_current_streak,
        'my_longest_streak', gr.my_longest_streak,
        'active_plan', gr.active_plan
      )
      order by
        case when gr.active_plan is not null and not gr.my_completed_today then 0
             when gr.active_plan is not null then 1
             else 2
        end,
        gr.created_at desc
    ),
    '[]'::jsonb
  )
  into groups_json
  from (
    select
      g.id,
      g.name,
      g.description,
      g.creator_id,
      g.timezone,
      g.is_private,
      g.created_at,
      gm.role,
      gt.group_today,
      (
        select pg_catalog.count(*)::integer
        from public.group_members m2
        where m2.group_id = g.id
      ) as member_count,
      (
        select pg_catalog.count(*)::integer
        from public.wird_completions wc_cnt
        where wc_cnt.group_id = g.id
          and wc_cnt.wird_date = gt.group_today
      ) as completed_today_count,
      exists (
        select 1
        from public.wird_completions wc_me
        where wc_me.group_id = g.id
          and wc_me.user_id = caller_id
          and wc_me.wird_date = gt.group_today
      ) as my_completed_today,
      st.current_streak as my_current_streak,
      st.longest_streak as my_longest_streak,
      (
        select pg_catalog.jsonb_build_object(
          'id', p.id,
          'group_id', p.group_id,
          'unit_type', p.unit_type,
          'target_amount', p.target_amount,
          'start_reference', p.start_reference,
          'effective_date', pg_catalog.to_char(p.effective_date, 'YYYY-MM-DD'),
          'created_by', p.created_by,
          'created_at', p.created_at
        )
        from public.group_wird_plans p
        where p.group_id = g.id
          and p.effective_date <= gt.group_today
        order by p.effective_date desc, p.created_at desc
        limit 1
      ) as active_plan
    from public.group_members gm
    join public.groups g on g.id = gm.group_id
    cross join lateral (
      select (pg_catalog.now() at time zone g.timezone)::date as group_today
    ) as gt
    left join lateral (
      select pg_catalog.array_agg(wc.wird_date order by wc.wird_date desc) as dates
      from public.wird_completions wc
      where wc.group_id = g.id
        and wc.user_id = caller_id
    ) comp on true
    cross join lateral public.compute_streak_stats(comp.dates, gt.group_today) as st
    where gm.user_id = caller_id
  ) as gr;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', act.id,
        'user_id', act.user_id,
        'username', act.username,
        'display_name', act.display_name,
        'avatar_url', act.avatar_url,
        'group_id', act.group_id,
        'group_name', act.group_name,
        'action', act.action,
        'summary', act.summary,
        'metadata', act.metadata,
        'created_at', act.created_at
      )
      order by act.created_at desc
    ),
    '[]'::jsonb
  )
  into activity_json
  from (
    select
      ae.id,
      ae.user_id,
      pr.username,
      pr.display_name,
      pr.avatar_url,
      ae.group_id,
      g.name as group_name,
      ae.action,
      ae.summary,
      ae.metadata,
      ae.created_at
    from public.activity_events ae
    join public.profiles pr on pr.id = ae.user_id
    left join public.groups g on g.id = ae.group_id
    where ae.user_id = caller_id
       or (
         ae.group_id is not null
         and exists (
           select 1
           from public.group_members gm_vis
           where gm_vis.group_id = ae.group_id
             and gm_vis.user_id = caller_id
         )
       )
    order by ae.created_at desc
    limit 10
  ) as act;

  return pg_catalog.jsonb_build_object(
    'server_today', pg_catalog.to_char(user_today, 'YYYY-MM-DD'),
    'timezone', user_tz,
    'stats', pg_catalog.jsonb_build_object(
      'groups_count', groups_count,
      'friends_count', friends_count,
      'current_streak', coalesce(personal_streak.current_streak, 0),
      'longest_streak', coalesce(personal_streak.longest_streak, 0),
      'last_completed_date',
        case
          when personal_streak.last_completed_date is null then null
          else pg_catalog.to_char(personal_streak.last_completed_date, 'YYYY-MM-DD')
        end,
      'week_days', coalesce(week_days_json, '[]'::jsonb)
    ),
    'groups', groups_json,
    'recent_activity', activity_json
  );
end;
$$;

-- ============================================================================
-- 5. Server-side notifications inside social & completion RPCs
--    (Preserves all P0 security checks, cooldowns, and advisory locks.)
-- ============================================================================

create or replace function public.send_friend_request(target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  actor_id uuid := auth.uid();
  actor_name text;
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

  select p.display_name into actor_name
  from public.profiles p
  where p.id = actor_id;
  actor_name := coalesce(nullif(pg_catalog.btrim(actor_name), ''), 'Someone');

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
        set status = 'accepted', blocked_by = null, updated_at = pg_catalog.now()
        where id = existing.id;

      insert into public.notifications (user_id, kind, title, body, data)
      values (
        existing.requester_id,
        'friend_accepted',
        'Friend request accepted',
        pg_catalog.left(actor_name || ' accepted your friend request.', 300),
        pg_catalog.jsonb_build_object('actor_id', actor_id, 'actor_name', actor_name)
      );

      return existing.id;
    end if;
    if existing.status = 'rejected' then
      if existing.requester_id <> actor_id then
        raise exception 'friend request was declined';
      end if;
      if existing.updated_at > pg_catalog.now() - interval '7 days' then
        raise exception 'please wait before sending another friend request';
      end if;
      update public.friendships
        set status = 'pending', blocked_by = null, updated_at = pg_catalog.now()
        where id = existing.id;

      insert into public.notifications (user_id, kind, title, body, data)
      values (
        target_user_id,
        'friend_request',
        'New friend request',
        pg_catalog.left(actor_name || ' sent you a friend request.', 300),
        pg_catalog.jsonb_build_object('actor_id', actor_id, 'actor_name', actor_name)
      );

      return existing.id;
    end if;
  end if;

  insert into public.friendships (requester_id, addressee_id, status)
  values (actor_id, target_user_id, 'pending')
  returning id into created_id;

  insert into public.notifications (user_id, kind, title, body, data)
  values (
    target_user_id,
    'friend_request',
    'New friend request',
    pg_catalog.left(actor_name || ' sent you a friend request.', 300),
    pg_catalog.jsonb_build_object('actor_id', actor_id, 'actor_name', actor_name)
  );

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
  actor_id uuid := auth.uid();
  actor_name text;
  req public.friendships%rowtype;
begin
  if actor_id is null then raise exception 'authentication required'; end if;
  if response_status not in ('accepted', 'rejected') then
    raise exception 'invalid response';
  end if;

  select * into req
  from public.friendships f
  where f.id = target_friendship_id
    and f.addressee_id = actor_id
    and f.status = 'pending'
  for update;

  if not found then
    raise exception 'friend request not found or no longer pending';
  end if;

  update public.friendships
    set status = response_status, blocked_by = null, updated_at = pg_catalog.now()
    where id = req.id;

  if response_status = 'accepted' then
    select p.display_name into actor_name
    from public.profiles p
    where p.id = actor_id;
    actor_name := coalesce(nullif(pg_catalog.btrim(actor_name), ''), 'Someone');

    insert into public.notifications (user_id, kind, title, body, data)
    values (
      req.requester_id,
      'friend_accepted',
      'Friend request accepted',
      pg_catalog.left(actor_name || ' accepted your friend request.', 300),
      pg_catalog.jsonb_build_object('actor_id', actor_id, 'actor_name', actor_name)
    );
  end if;

  return true;
end;
$$;

create or replace function public.invite_friend_to_group(
  target_group_id uuid,
  target_invitee_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  caller_name text;
  grp public.groups;
  lock_key text;
  created_id uuid;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  if target_invitee_id is null or target_invitee_id = caller_id then
    raise exception 'cannot invite yourself';
  end if;

  select * into grp
  from public.groups g
  where g.id = target_group_id
  for update;

  if not found then
    raise exception 'group not found';
  end if;

  if grp.creator_id <> caller_id then
    raise exception 'only the group owner can perform this action';
  end if;

  lock_key := 'group_invite:' || target_group_id::text || ':' || target_invitee_id::text;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(lock_key, 0)
  );

  if not exists (select 1 from public.profiles p where p.id = target_invitee_id) then
    raise exception 'user not found';
  end if;

  if not exists (
    select 1
    from public.friendships f
    where f.status = 'accepted'
      and (
        (f.requester_id = caller_id and f.addressee_id = target_invitee_id)
        or (f.requester_id = target_invitee_id and f.addressee_id = caller_id)
      )
  ) then
    raise exception 'only accepted friends can be invited';
  end if;

  if exists (
    select 1
    from public.group_members gm
    where gm.group_id = target_group_id
      and gm.user_id = target_invitee_id
  ) then
    raise exception 'already a member of this group';
  end if;

  if exists (
    select 1
    from public.group_invitations gi
    where gi.group_id = target_group_id
      and gi.invitee_id = target_invitee_id
      and gi.status = 'pending'
  ) then
    raise exception 'invitation already pending';
  end if;

  insert into public.group_invitations (group_id, inviter_id, invitee_id, status)
  values (target_group_id, caller_id, target_invitee_id, 'pending')
  returning id into created_id;

  select p.display_name into caller_name
  from public.profiles p
  where p.id = caller_id;
  caller_name := coalesce(nullif(pg_catalog.btrim(caller_name), ''), 'Someone');

  insert into public.notifications (user_id, kind, title, body, group_id, data)
  values (
    target_invitee_id,
    'group_invite',
    'Group invitation',
    pg_catalog.left(caller_name || ' invited you to join "' || grp.name || '".', 300),
    target_group_id,
    pg_catalog.jsonb_build_object(
      'actor_id', caller_id,
      'actor_name', caller_name,
      'group_name', grp.name,
      'invitation_id', created_id
    )
  );

  return created_id;
end;
$$;

create or replace function public.record_wird_completion(target_group_id uuid)
returns public.wird_completions
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  grp public.groups;
  server_today date;
  inserted_row public.wird_completions;
  comp_dates date[];
  st record;
  allow_milestone boolean := true;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  if not public.is_group_member(target_group_id, caller_id) then
    raise exception 'not a member of this group';
  end if;

  select * into grp
  from public.groups g
  where g.id = target_group_id;

  if not found then
    raise exception 'group not found';
  end if;

  server_today := (pg_catalog.now() at time zone grp.timezone)::date;

  if not exists (
    select 1
    from public.group_wird_plans p
    where p.group_id = target_group_id
      and p.effective_date <= server_today
  ) then
    raise exception 'no active wird plan for today';
  end if;

  insert into public.wird_completions (group_id, user_id, wird_date, completed_at)
  values (target_group_id, caller_id, server_today, pg_catalog.now())
  on conflict (group_id, user_id, wird_date) do nothing
  returning * into inserted_row;

  if inserted_row.id is null then
    raise exception 'wird already completed for today';
  end if;

  insert into public.activity_events (user_id, group_id, action, summary, metadata)
  values (
    caller_id,
    target_group_id,
    'wird_completed',
    'Completed today''s wird.',
    pg_catalog.jsonb_build_object(
      'group_name', grp.name,
      'wird_date', pg_catalog.to_char(server_today, 'YYYY-MM-DD')
    )
  );

  -- Compute group streak and emit milestone notifications at 7 / 30 / 100 days.
  select pg_catalog.array_agg(wc.wird_date order by wc.wird_date desc)
  into comp_dates
  from public.wird_completions wc
  where wc.group_id = target_group_id
    and wc.user_id = caller_id;

  select * into st
  from public.compute_streak_stats(comp_dates, server_today);

  if st.current_streak in (7, 30, 100) then
    select coalesce(np.quiet_encouragement, true) into allow_milestone
    from public.notification_preferences np
    where np.user_id = caller_id;

    insert into public.activity_events (user_id, group_id, action, summary, metadata)
    values (
      caller_id,
      target_group_id,
      'streak_milestone',
      pg_catalog.left('Reached a ' || st.current_streak || '-day streak!', 240),
      pg_catalog.jsonb_build_object(
        'days', st.current_streak,
        'group_name', grp.name
      )
    );

    if coalesce(allow_milestone, true) then
      insert into public.notifications (user_id, kind, title, body, group_id, data)
      values (
        caller_id,
        'streak_milestone',
        pg_catalog.left(st.current_streak || '-day streak!', 120),
        pg_catalog.left('You kept your daily wird steady for ' || st.current_streak || ' days in "' || grp.name || '".', 300),
        target_group_id,
        pg_catalog.jsonb_build_object(
          'days', st.current_streak,
          'group_name', grp.name
        )
      );
    end if;
  end if;

  return inserted_row;
end;
$$;

-- ============================================================================
-- 6. Enable Supabase Realtime safely for notifications & activity_events
-- ============================================================================

do $$
begin
  if exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1
      from pg_catalog.pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'notifications'
    ) then
      alter publication supabase_realtime add table public.notifications;
    end if;

    if not exists (
      select 1
      from pg_catalog.pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'activity_events'
    ) then
      alter publication supabase_realtime add table public.activity_events;
    end if;
  end if;
end
$$;

-- ============================================================================
-- 7. Least-privilege RPC execution grants
-- ============================================================================

revoke all on function public.mark_all_notifications_read() from public, anon;
revoke all on function public.list_my_activity_feed(integer) from public, anon;
revoke all on function public.get_my_dashboard() from public, anon;
revoke all on function public.send_friend_request(uuid) from public, anon;
revoke all on function public.respond_to_friend_request(uuid, text) from public, anon;
revoke all on function public.invite_friend_to_group(uuid, uuid) from public, anon;
revoke all on function public.record_wird_completion(uuid) from public, anon;

grant execute on function public.mark_all_notifications_read() to authenticated;
grant execute on function public.list_my_activity_feed(integer) to authenticated;
grant execute on function public.get_my_dashboard() to authenticated;
grant execute on function public.send_friend_request(uuid) to authenticated;
grant execute on function public.respond_to_friend_request(uuid, text) to authenticated;
grant execute on function public.invite_friend_to_group(uuid, uuid) to authenticated;
grant execute on function public.record_wird_completion(uuid) to authenticated;

-- Note on pg_cron scheduling (enable pg_cron + pg_net in Supabase Dashboard first):
-- select cron.schedule(
--   'wird-daily-reminders',
--   '*/15 * * * *',
--   $$
--   select net.http_post(
--     url := current_setting('app.supabase_functions_url') || '/send-wird-reminders',
--     headers := jsonb_build_object(
--       'Content-Type', 'application/json',
--       'Authorization', 'Bearer ' || current_setting('app.cron_secret')
--     ),
--     body := '{}'::jsonb
--   );
--   $$
-- );
