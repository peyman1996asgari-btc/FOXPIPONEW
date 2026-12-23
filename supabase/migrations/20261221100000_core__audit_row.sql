-- M6: one generic audit trigger for the new tables (admin team, announcements).
-- Writes who/what/old/new into audit_log. The trigger function is not callable by clients.
-- Usage: create trigger ... after insert or update or delete on <table> for each row execute function public.audit_row('<id column>');

create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_log (actor, action, entity, entity_id, old_row, new_row)
  values (
    (select auth.uid()),
    tg_table_name || '.' || lower(tg_op),
    tg_table_name,
    case when tg_op = 'DELETE' then to_jsonb(old) ->> tg_argv[0] else to_jsonb(new) ->> tg_argv[0] end,
    case when tg_op = 'INSERT' then null else to_jsonb(old) end,
    case when tg_op = 'DELETE' then null else to_jsonb(new) end
  );
  return coalesce(new, old);
end $$;

revoke all on function public.audit_row() from public, anon, authenticated;
