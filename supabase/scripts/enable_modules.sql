-- OPTIONAL, run by the owner in the SQL Editor after all migrations AND after the new app is deployed.
-- Not a migration: modules stay closed until the owner decides (decision D17).
-- The same can be done one by one on /admin/admin-modules.
update public.module_state
set status = 'enabled'
where module_id in ('banners', 'calculator', 'journal', 'paper-trading', 'sessions', 'prices', 'articles');

select module_id, status from public.module_state order by module_id;
