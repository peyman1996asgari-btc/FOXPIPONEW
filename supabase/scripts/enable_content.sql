-- 0.18.0.2: run by the owner in the SQL Editor after the two 20261227 migrations and after the new app is deployed.
-- Banners and articles appear on the home page only while their modules are open (decision D17: not a migration).
-- The same switches are on /admin/admin-modules.
update public.module_state set status = 'enabled' where module_id in ('articles', 'banners');

select module_id, status from public.module_state where module_id in ('articles', 'banners') order by module_id;
