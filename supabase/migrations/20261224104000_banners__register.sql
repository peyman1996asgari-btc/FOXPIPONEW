-- Registers the "banners" module as closed (decision D17). The owner opens it from the admin panel.
insert into public.module_state (module_id, status) values ('banners', 'disabled') on conflict do nothing;
