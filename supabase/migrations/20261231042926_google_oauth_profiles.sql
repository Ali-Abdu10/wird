-- Google OAuth sign-ups carry no username, so handle_new_user() rejected them.
-- Generate a profile for them; email sign-ups keep the existing strict rules.
-- The provider is read from app metadata, which users cannot set themselves.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  requested_username text := pg_catalog.btrim(coalesce(new.raw_user_meta_data ->> 'username', ''));
  requested_display_name text := pg_catalog.btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  requested_timezone text := pg_catalog.btrim(coalesce(nullif(new.raw_user_meta_data ->> 'timezone', ''), 'UTC'));
begin
  if new.raw_app_meta_data ->> 'provider' = 'google' then
    -- Random rather than email-derived: usernames are searchable by other users.
    requested_display_name := pg_catalog.btrim(pg_catalog.left(pg_catalog.btrim(coalesce(
      new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), 80));
    if pg_catalog.char_length(requested_display_name) < 2 then
      requested_display_name := 'WIRD user';
    end if;

    loop
      requested_username := 'user_' || pg_catalog.substr(
        pg_catalog.replace(pg_catalog.gen_random_uuid()::text, '-', ''), 1, 12);
      exit when not exists (
        select 1 from public.profiles p where pg_catalog.lower(p.username) = requested_username
      );
    end loop;
    requested_timezone := 'UTC';
  end if;

  if not public.is_valid_username(requested_username) then
    raise exception 'invalid username';
  end if;

  if pg_catalog.char_length(requested_display_name) < 2
     or pg_catalog.char_length(requested_display_name) > 80 then
    raise exception 'invalid display name';
  end if;

  if not public.is_valid_timezone(requested_timezone) then
    raise exception 'invalid timezone';
  end if;

  insert into public.profiles (id, username, display_name, timezone)
  values (new.id, requested_username, requested_display_name, requested_timezone);

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
