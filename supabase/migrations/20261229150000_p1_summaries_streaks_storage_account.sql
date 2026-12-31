-- WIRD Phase P1: Server-authoritative summaries, streak engine RPCs,
-- avatar upload support, and account deletion readiness.
-- Additive migration: does NOT modify prior migrations.

-- ============================================================================
-- 1. Pure server-side streak calculator (mirrors features/streaks/engine.ts)
-- ============================================================================

create or replace function public.compute_streak_stats(
  completed_dates date[],
  ref_today date
)
returns table (
  current_streak integer,
  longest_streak integer,
  last_completed_date date
)
language plpgsql
immutable
set search_path = pg_catalog, public
as $$
declare
  uniq_dates date[];
  n integer;
  i integer;
  longest_run integer := 0;
  current_run integer := 0;
  run integer := 1;
  last_date date;
  gap_from_today integer;
begin
  select pg_catalog.array_agg(distinct d order by d desc)
  into uniq_dates
  from pg_catalog.unnest(coalesce(completed_dates, array[]::date[])) as d
  where d is not null;

  n := coalesce(pg_catalog.array_length(uniq_dates, 1), 0);
  if n = 0 then
    return query select 0, 0, null::date;
    return;
  end if;

  last_date := uniq_dates[1];
  longest_run := 1;
  run := 1;

  for i in 2..n loop
    if (uniq_dates[i - 1] - uniq_dates[i]) = 1 then
      run := run + 1;
      if run > longest_run then
        longest_run := run;
      end if;
    else
      run := 1;
    end if;
  end loop;

  gap_from_today := ref_today - last_date;
  if gap_from_today > 1 then
    return query select 0, longest_run, last_date;
    return;
  end if;

  current_run := 1;
  for i in 2..n loop
    if (uniq_dates[i - 1] - uniq_dates[i]) = 1 then
      current_run := current_run + 1;
    else
      exit;
    end if;
  end loop;

  return query select current_run, longest_run, last_date;
end;
$$;

revoke all on function public.compute_streak_stats(date[], date) from public, anon, authenticated;

-- ============================================================================
-- 2. Group-timezone active wird plan lookup (never leaks future plans)
-- ============================================================================

create or replace function public.get_active_wird_plan(target_group_id uuid)
returns setof public.group_wird_plans
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  grp_tz text;
  group_today date;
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

  if grp_tz is null then
    raise exception 'group not found';
  end if;

  group_today := (pg_catalog.now() at time zone grp_tz)::date;

  return query
    select p.*
    from public.group_wird_plans p
    where p.group_id = target_group_id
      and p.effective_date <= group_today
    order by p.effective_date desc, p.created_at desc
    limit 1;
end;
$$;

-- ============================================================================
-- 3. Group summary RPC (members + streaks + plans + recent completions)
--    Avoids opening public.profiles globally and avoids client .limit(100).
-- ============================================================================

create or replace function public.get_group_summary(target_group_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  grp public.groups;
  group_today date;
  active_plan_json jsonb;
  upcoming_plan_json jsonb;
  members_json jsonb;
  recent_json jsonb;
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

  group_today := (pg_catalog.now() at time zone grp.timezone)::date;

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
  into active_plan_json
  from public.group_wird_plans p
  where p.group_id = target_group_id
    and p.effective_date <= group_today
  order by p.effective_date desc, p.created_at desc
  limit 1;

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
  into upcoming_plan_json
  from public.group_wird_plans p
  where p.group_id = target_group_id
    and p.effective_date > group_today
  order by p.effective_date asc, p.created_at desc
  limit 1;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'group_id', m.group_id,
        'user_id', m.user_id,
        'role', m.role,
        'joined_at', m.joined_at,
        'username', m.username,
        'display_name', m.display_name,
        'avatar_url', m.avatar_url,
        'completed_today', m.completed_today,
        'current_streak', m.current_streak,
        'longest_streak', m.longest_streak,
        'last_completed_date',
          case
            when m.last_completed_date is null then null
            else pg_catalog.to_char(m.last_completed_date, 'YYYY-MM-DD')
          end
      )
      order by
        case when m.role = 'owner' then 0 else 1 end,
        m.joined_at asc
    ),
    '[]'::jsonb
  )
  into members_json
  from (
    select
      gm.group_id,
      gm.user_id,
      gm.role,
      gm.joined_at,
      pr.username,
      pr.display_name,
      pr.avatar_url,
      exists (
        select 1
        from public.wird_completions wc_today
        where wc_today.group_id = gm.group_id
          and wc_today.user_id = gm.user_id
          and wc_today.wird_date = group_today
      ) as completed_today,
      st.current_streak,
      st.longest_streak,
      st.last_completed_date
    from public.group_members gm
    join public.profiles pr on pr.id = gm.user_id
    left join lateral (
      select pg_catalog.array_agg(wc.wird_date order by wc.wird_date desc) as dates
      from public.wird_completions wc
      where wc.group_id = gm.group_id
        and wc.user_id = gm.user_id
    ) comp on true
    cross join lateral public.compute_streak_stats(comp.dates, group_today) as st
    where gm.group_id = target_group_id
  ) as m;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', r.id,
        'group_id', r.group_id,
        'user_id', r.user_id,
        'username', r.username,
        'display_name', r.display_name,
        'avatar_url', r.avatar_url,
        'wird_date', pg_catalog.to_char(r.wird_date, 'YYYY-MM-DD'),
        'completed_at', r.completed_at
      )
      order by r.completed_at desc
    ),
    '[]'::jsonb
  )
  into recent_json
  from (
    select
      wc.id,
      wc.group_id,
      wc.user_id,
      pr.username,
      pr.display_name,
      pr.avatar_url,
      wc.wird_date,
      wc.completed_at
    from public.wird_completions wc
    join public.profiles pr on pr.id = wc.user_id
    where wc.group_id = target_group_id
    order by wc.completed_at desc
    limit 20
  ) as r;

  return pg_catalog.jsonb_build_object(
    'server_today', pg_catalog.to_char(group_today, 'YYYY-MM-DD'),
    'group', pg_catalog.jsonb_build_object(
      'id', grp.id,
      'name', grp.name,
      'description', grp.description,
      'creator_id', grp.creator_id,
      'timezone', grp.timezone,
      'is_private', grp.is_private,
      'created_at', grp.created_at,
      'updated_at', grp.updated_at
    ),
    'active_plan', active_plan_json,
    'upcoming_plan', upcoming_plan_json,
    'members', members_json,
    'recent_completions', recent_json
  );
end;
$$;

-- ============================================================================
-- 4. Home dashboard & personal stats RPC (single round-trip, zero mock data)
-- ============================================================================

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
-- 5. Safe avatar URL update RPC & Supabase Storage bucket policies
-- ============================================================================

create or replace function public.set_my_avatar_url(p_avatar_url text)
returns public.profiles
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  clean_url text := nullif(pg_catalog.btrim(coalesce(p_avatar_url, '')), '');
  updated_profile public.profiles;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  if not public.is_valid_avatar_url(clean_url) then
    raise exception 'invalid avatar url';
  end if;

  update public.profiles
  set avatar_url = clean_url
  where id = caller_id
  returning * into updated_profile;

  if not found then
    raise exception 'profile not found';
  end if;

  return updated_profile;
end;
$$;

-- Provision private-write / public-read avatars bucket on Supabase Storage when available.
do $$
begin
  if pg_catalog.to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'avatars',
      'avatars',
      true,
      2097152,
      array['image/jpeg', 'image/png', 'image/webp']
    )
    on conflict (id) do update
      set public = excluded.public,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;

    if pg_catalog.to_regclass('storage.objects') is not null then
      drop policy if exists "Avatars are publicly readable" on storage.objects;
      create policy "Avatars are publicly readable"
        on storage.objects for select
        to public
        using (bucket_id = 'avatars');

      drop policy if exists "Users can upload own avatar" on storage.objects;
      create policy "Users can upload own avatar"
        on storage.objects for insert
        to authenticated
        with check (
          bucket_id = 'avatars'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        );

      drop policy if exists "Users can update own avatar" on storage.objects;
      create policy "Users can update own avatar"
        on storage.objects for update
        to authenticated
        using (
          bucket_id = 'avatars'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
        with check (
          bucket_id = 'avatars'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        );

      drop policy if exists "Users can delete own avatar" on storage.objects;
      create policy "Users can delete own avatar"
        on storage.objects for delete
        to authenticated
        using (
          bucket_id = 'avatars'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        );
    end if;
  end if;
end
$$;

-- ============================================================================
-- 6. Account deletion support (non-blocking FK + ownership transfer RPC)
-- ============================================================================

do $$
declare
  fk_name text;
begin
  for fk_name in
    select c.conname
    from pg_catalog.pg_constraint c
    where c.conrelid = 'public.group_wird_plans'::regclass
      and c.contype = 'f'
      and pg_catalog.pg_get_constraintdef(c.oid) ilike '%(created_by)%'
  loop
    execute pg_catalog.format(
      'alter table public.group_wird_plans drop constraint %I',
      fk_name
    );
  end loop;

  alter table public.group_wird_plans
    alter column created_by drop not null;

  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'group_wird_plans_created_by_fkey'
      and conrelid = 'public.group_wird_plans'::regclass
  ) then
    alter table public.group_wird_plans
      add constraint group_wird_plans_created_by_fkey
      foreign key (created_by) references auth.users(id) on delete set null;
  end if;
end
$$;

-- Allows an authenticated user to permanently delete their own account and data
-- (App Store / Google Play requirement). Transfers owned groups to the earliest
-- remaining member, or deletes solo groups cleanly.
create or replace function public.delete_my_account()
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  caller_id uuid := auth.uid();
  owned_group record;
  next_owner_id uuid;
begin
  if caller_id is null then
    raise exception 'authentication required';
  end if;

  for owned_group in
    select g.id
    from public.groups g
    where g.creator_id = caller_id
    for update
  loop
    select gm.user_id into next_owner_id
    from public.group_members gm
    where gm.group_id = owned_group.id
      and gm.user_id <> caller_id
    order by gm.joined_at asc, gm.user_id asc
    limit 1;

    if next_owner_id is not null then
      update public.groups
      set creator_id = next_owner_id,
          updated_at = pg_catalog.now()
      where id = owned_group.id;

      update public.group_members
      set role = 'owner'
      where group_id = owned_group.id
        and user_id = next_owner_id;
    else
      delete from public.groups where id = owned_group.id;
    end if;
  end loop;

  delete from auth.users where id = caller_id;
  return true;
end;
$$;

-- ============================================================================
-- 7. Least-privilege RPC execution grants
-- ============================================================================

revoke all on function public.get_active_wird_plan(uuid) from public, anon;
revoke all on function public.get_group_summary(uuid) from public, anon;
revoke all on function public.get_my_dashboard() from public, anon;
revoke all on function public.set_my_avatar_url(text) from public, anon;
revoke all on function public.delete_my_account() from public, anon;

grant execute on function public.get_active_wird_plan(uuid) to authenticated;
grant execute on function public.get_group_summary(uuid) to authenticated;
grant execute on function public.get_my_dashboard() to authenticated;
grant execute on function public.set_my_avatar_url(text) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
