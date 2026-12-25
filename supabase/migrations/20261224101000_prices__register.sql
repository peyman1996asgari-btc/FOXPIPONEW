-- Registers the "prices" module as closed (decision D17). The owner opens it from the admin panel.
insert into public.module_state (module_id, status) values ('prices', 'disabled') on conflict do nothing;
