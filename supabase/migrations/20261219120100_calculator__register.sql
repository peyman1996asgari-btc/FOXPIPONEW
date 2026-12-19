-- Registers the "calculator" module as closed (decision D17). Without this row the admin panel cannot turn it on.
insert into public.module_state (module_id, status) values ('calculator', 'disabled') on conflict do nothing;
