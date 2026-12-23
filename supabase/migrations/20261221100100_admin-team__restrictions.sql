-- M6 admin-team: the Owner can restrict an admin (the admin keeps the account but loses every admin power).
-- A restriction is data in this table; has_role() reads it (next migration). The client can never write it:
-- changes go only through admin_team_set_restricted(), which checks the Owner role on the server.

create table public.admin_team_restrictions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  restricted_by uuid references auth.users(id) on delete set null,
  reason text check (reason is null or char_length(reason) <= 200),
  created_at timestamptz not null default now()
);

alter table public.admin_team_restrictions enable row level security;

-- A person sees only their own row (so the app can hide admin menus); the Owner sees all rows.
create policy admin_team_restrictions_select on public.admin_team_restrictions for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role('owner'));
revoke insert, update, delete on public.admin_team_restrictions from anon, authenticated;

create trigger admin_team_restrictions_audit after insert or update or delete on public.admin_team_restrictions
  for each row execute function public.audit_row('user_id');

-- List of admins for the Owner. The address is masked (first letter and domain only).
create function public.admin_team_list()
returns table (user_id uuid, display_name text, email_hint text, restricted boolean, restricted_at timestamptz, reason text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_role('owner') then
    raise exception 'owner only' using errcode = '42501';
  end if;
  return query
  select r.user_id,
         p.display_name,
         left(u.email, 1) || '***@' || split_part(u.email, '@', 2),
         x.user_id is not null,
         x.created_at,
         x.reason
  from public.user_roles r
  join auth.users u on u.id = r.user_id
  left join public.profiles p on p.id = r.user_id
  left join public.admin_team_restrictions x on x.user_id = r.user_id
  where r.role = 'admin'
    and not exists (select 1 from public.user_roles o where o.user_id = r.user_id and o.role = 'owner')
  order by u.created_at, r.user_id;
end $$;

create function public.admin_team_set_restricted(target uuid, should_restrict boolean, note text default null)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('owner') then
    raise exception 'owner only' using errcode = '42501';
  end if;
  if exists (select 1 from public.user_roles where user_id = target and role = 'owner') then
    raise exception 'an owner cannot be restricted' using errcode = '42501';
  end if;
  if not exists (select 1 from public.user_roles where user_id = target and role = 'admin') then
    raise exception 'target is not an admin' using errcode = 'P0002';
  end if;
  if should_restrict then
    insert into public.admin_team_restrictions (user_id, restricted_by, reason)
    values (target, (select auth.uid()), nullif(btrim(note), ''))
    on conflict (user_id) do update
      set restricted_by = excluded.restricted_by, reason = excluded.reason, created_at = now();
  else
    delete from public.admin_team_restrictions where user_id = target;
  end if;
end $$;

revoke all on function public.admin_team_list() from public, anon;
revoke all on function public.admin_team_set_restricted(uuid, boolean, text) from public, anon;
grant execute on function public.admin_team_list() to authenticated;
grant execute on function public.admin_team_set_restricted(uuid, boolean, text) to authenticated;
