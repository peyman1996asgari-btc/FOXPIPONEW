-- M6: one safe way to write a single key of profiles.preferences (no read-modify-write races between modules).
-- SECURITY INVOKER: the caller's own RLS and column grants still apply, so nobody can touch another profile.

create function public.set_preference(pref_key text, pref_value jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  result jsonb;
begin
  if pref_key not in ('alerts', 'theme', 'locale') then
    raise exception 'unknown preference key' using errcode = '22023';
  end if;
  if pref_value is null or pg_column_size(pref_value) > 1000 then
    raise exception 'invalid preference value' using errcode = '22023';
  end if;
  if pref_key = 'alerts' and not (
    jsonb_typeof(pref_value) = 'object'
    and pref_value ->> 'sound' in ('off', 'critical', 'all')
    and jsonb_typeof(pref_value -> 'badge') = 'boolean'
  ) then
    raise exception 'invalid alerts preference' using errcode = '22023';
  end if;
  update public.profiles
     set preferences = jsonb_set(preferences, array[pref_key], pref_value, true)
   where id = (select auth.uid())
  returning preferences into result;
  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;
  return result;
end $$;

revoke all on function public.set_preference(text, jsonb) from public, anon;
grant execute on function public.set_preference(text, jsonb) to authenticated;
