-- M6: has_role() now honours Owner restrictions. A restricted admin no longer counts as admin;
-- an owner is never restricted. Same signature, same grants (CREATE OR REPLACE keeps them).
-- The bootstrap migration is not edited; this replaces the function body only.

create or replace function public.has_role(required text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = (select auth.uid())
      and (
        r.role = 'owner'
        or (
          r.role = required
          and not (
            r.role = 'admin'
            and exists (select 1 from public.admin_team_restrictions x where x.user_id = r.user_id)
          )
        )
      )
  );
$$;

revoke all on function public.has_role(text) from public, anon;
grant execute on function public.has_role(text) to authenticated;
