-- M6 alerts: public announcements written by admins and read by every signed-in person.
-- Text is plain, in both languages, with length limits. Admins never delete: they archive, and every change is audited.

create table public.alerts_announcements (
  id uuid primary key default gen_random_uuid(),
  severity text not null check (severity in ('info', 'warning', 'critical')),
  title jsonb not null,
  body jsonb not null,
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  archived_at timestamptz,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint alerts_announcements_title_shape check (
    jsonb_typeof(title) = 'object'
    and char_length(btrim(coalesce(title ->> 'fa', ''))) between 1 and 120
    and char_length(btrim(coalesce(title ->> 'en', ''))) between 1 and 120
  ),
  constraint alerts_announcements_body_shape check (
    jsonb_typeof(body) = 'object'
    and char_length(btrim(coalesce(body ->> 'fa', ''))) between 1 and 500
    and char_length(btrim(coalesce(body ->> 'en', ''))) between 1 and 500
  ),
  constraint alerts_announcements_period check (expires_at is null or expires_at > starts_at)
);

create index alerts_announcements_starts_idx on public.alerts_announcements (starts_at desc);
create index alerts_announcements_created_by_idx on public.alerts_announcements (created_by);

alter table public.alerts_announcements enable row level security;

-- People see only announcements that are live now; admins see all (including archived and scheduled).
create policy alerts_announcements_select on public.alerts_announcements for select to authenticated
  using (
    public.has_role('admin')
    or (archived_at is null and starts_at <= now() and (expires_at is null or expires_at > now()))
  );
create policy alerts_announcements_insert_admin on public.alerts_announcements for insert to authenticated
  with check (public.has_role('admin'));
create policy alerts_announcements_update_admin on public.alerts_announcements for update to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
-- No delete policy on purpose.

revoke insert, update, delete on public.alerts_announcements from anon, authenticated;
grant insert (severity, title, body, starts_at, expires_at) on public.alerts_announcements to authenticated;
grant update (severity, title, body, starts_at, expires_at, archived_at) on public.alerts_announcements to authenticated;

create trigger alerts_announcements_audit after insert or update on public.alerts_announcements
  for each row execute function public.audit_row('id');

-- Which announcements a person has read.
create table public.alerts_announcement_reads (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  announcement_id uuid not null references public.alerts_announcements(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, announcement_id)
);

create index alerts_announcement_reads_announcement_idx on public.alerts_announcement_reads (announcement_id);

alter table public.alerts_announcement_reads enable row level security;

create policy alerts_announcement_reads_select_own on public.alerts_announcement_reads for select to authenticated
  using (user_id = (select auth.uid()));
-- The sub-select runs with the caller's own visibility: a person can mark only an announcement they can see.
create policy alerts_announcement_reads_insert_own on public.alerts_announcement_reads for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.alerts_announcements a where a.id = announcement_id)
  );

revoke insert, update, delete on public.alerts_announcement_reads from anon, authenticated;
grant insert (announcement_id) on public.alerts_announcement_reads to authenticated;
