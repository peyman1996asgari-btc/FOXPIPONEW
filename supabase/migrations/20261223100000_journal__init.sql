-- M7 journal (architecture 14.3). The closed module_state row already exists (20261219120200_journal__register.sql).
-- Run this file once, after every earlier migration.

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  body text not null default '' check (char_length(body) <= 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index journal_entries_user_idx on public.journal_entries (user_id, created_at desc);

alter table public.journal_entries enable row level security;

create policy journal_entries_select_own on public.journal_entries for select to authenticated
  using (user_id = (select auth.uid()));
create policy journal_entries_insert_own on public.journal_entries for insert to authenticated
  with check (user_id = (select auth.uid()) and public.module_is_enabled('journal'));
create policy journal_entries_update_own on public.journal_entries for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.module_is_enabled('journal'));
create policy journal_entries_delete_own on public.journal_entries for delete to authenticated
  using (user_id = (select auth.uid()) and public.module_is_enabled('journal'));

-- A person writes only the title and the text; ids, owner and times belong to the database.
revoke all on public.journal_entries from anon;
revoke insert, update on public.journal_entries from authenticated;
grant insert (title, body) on public.journal_entries to authenticated;
grant update (title, body) on public.journal_entries to authenticated;

create function public.journal_entries_stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.journal_entries_stamp() from public, anon, authenticated;

create trigger journal_entries_stamp before update on public.journal_entries
  for each row execute function public.journal_entries_stamp();
