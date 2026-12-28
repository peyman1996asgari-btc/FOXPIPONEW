-- 0.18.0.2: banners and articles on the public home, likes and comments, content permissions given by the Owner,
-- uploaded pictures, site-wide appearance settings and one-person-only fox avatars.
-- Run once, after every earlier migration.

-- ---------------------------------------------------------------------------
-- Who may manage content: the Owner always, an admin only when the Owner says so.
-- ---------------------------------------------------------------------------
create table public.admin_team_permissions (
  user_id uuid not null references auth.users(id) on delete cascade,
  permission text not null check (permission in ('articles', 'banners')),
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, permission)
);
alter table public.admin_team_permissions enable row level security;
create policy admin_team_permissions_select on public.admin_team_permissions for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role('owner'));
revoke all on public.admin_team_permissions from anon;
revoke insert, update, delete on public.admin_team_permissions from authenticated;

create trigger admin_team_permissions_audit after insert or update or delete on public.admin_team_permissions
  for each row execute function public.audit_row('user_id');

create function public.can_manage(area text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_role('owner') or (
    public.has_role('admin') and exists (
      select 1 from public.admin_team_permissions p
      where p.user_id = (select auth.uid()) and p.permission = area
    )
  );
$$;
revoke all on function public.can_manage(text) from public, anon;
grant execute on function public.can_manage(text) to authenticated;

create function public.admin_team_set_permission(target uuid, area text, allowed boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('owner') then
    raise exception 'owner only' using errcode = '42501';
  end if;
  if not exists (select 1 from public.user_roles where user_id = target and role = 'admin') then
    raise exception 'target is not an admin' using errcode = 'P0002';
  end if;
  if allowed then
    insert into public.admin_team_permissions (user_id, permission, granted_by)
    values (target, area, (select auth.uid()))
    on conflict do nothing;
  else
    delete from public.admin_team_permissions where user_id = target and permission = area;
  end if;
end $$;
revoke all on function public.admin_team_set_permission(uuid, text, boolean) from public, anon;
grant execute on function public.admin_team_set_permission(uuid, text, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Uploaded pictures of articles and banners. Public to read (they are shown to visitors); writing needs the permission.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('content', 'content', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy content_select_manager on storage.objects for select to authenticated
  using (bucket_id = 'content' and public.can_manage(split_part(name, '/', 1)));
create policy content_insert_manager on storage.objects for insert to authenticated
  with check (
    bucket_id = 'content'
    and name ~ '^(articles|banners)/[0-9a-f]{32}\.(png|jpg|webp)$'
    and public.can_manage(split_part(name, '/', 1))
  );
create policy content_delete_manager on storage.objects for delete to authenticated
  using (bucket_id = 'content' and public.can_manage(split_part(name, '/', 1)));

-- ---------------------------------------------------------------------------
-- Articles: visitors read published ones too; only content managers write.
-- ---------------------------------------------------------------------------
alter table public.articles
  add column image_path text check (image_path ~ '^articles/[0-9a-f]{32}\.(png|jpg|webp)$');

drop policy articles_select on public.articles;
drop policy articles_insert_admin on public.articles;
drop policy articles_update_admin on public.articles;
drop policy articles_delete_admin on public.articles;

create policy articles_select on public.articles for select to authenticated
  using ((published and public.module_is_enabled('articles')) or public.can_manage('articles'));
create policy articles_select_visitor on public.articles for select to anon
  using (published and exists (
    select 1 from public.module_state m where m.module_id = 'articles' and m.status = 'enabled'));
create policy articles_insert_manager on public.articles for insert to authenticated
  with check (public.can_manage('articles'));
create policy articles_update_manager on public.articles for update to authenticated
  using (public.can_manage('articles')) with check (public.can_manage('articles'));
create policy articles_delete_manager on public.articles for delete to authenticated
  using (public.can_manage('articles'));
grant select on public.articles to anon;
revoke insert, update, delete on public.articles from anon;

-- Whether the article may be seen by the caller (used by the like and comment functions).
create function public.articles_is_visible(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.articles a
    where a.id = target and a.published
      and exists (select 1 from public.module_state m where m.module_id = 'articles' and m.status = 'enabled')
  ) or ((select auth.uid()) is not null and public.can_manage('articles'));
$$;
revoke all on function public.articles_is_visible(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Likes and comments. No direct table access: everything goes through the functions below,
-- so nobody can read who liked what or whose account wrote a comment.
-- ---------------------------------------------------------------------------
create table public.articles_likes (
  article_id uuid not null references public.articles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (article_id, user_id)
);
alter table public.articles_likes enable row level security;
revoke all on public.articles_likes from anon, authenticated;

create table public.articles_comments (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 2 and 500),
  status text not null default 'ok' check (status in ('ok', 'pending')),
  created_at timestamptz not null default now()
);
create index articles_comments_article_idx on public.articles_comments (article_id, created_at desc);
alter table public.articles_comments enable row level security;
revoke all on public.articles_comments from anon, authenticated;

create table public.articles_reports (
  comment_id uuid not null references public.articles_comments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (comment_id, user_id)
);
alter table public.articles_reports enable row level security;
revoke all on public.articles_reports from anon, authenticated;

create function public.articles_stats()
returns table (article_id uuid, likes bigint, comments bigint, liked boolean)
language sql stable security definer set search_path = '' as $$
  select a.id,
         (select count(*) from public.articles_likes l where l.article_id = a.id),
         (select count(*) from public.articles_comments c where c.article_id = a.id and c.status = 'ok'),
         exists (select 1 from public.articles_likes l
                 where l.article_id = a.id and l.user_id = (select auth.uid()))
  from public.articles a
  where a.published
    and exists (select 1 from public.module_state m where m.module_id = 'articles' and m.status = 'enabled');
$$;

create function public.articles_toggle_like(target uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or not public.articles_is_visible(target) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from public.articles_likes where article_id = target and user_id = (select auth.uid());
  if found then return false; end if;
  insert into public.articles_likes (article_id, user_id) values (target, (select auth.uid()))
  on conflict do nothing;
  return true;
end $$;

create function public.articles_comment_list(target uuid)
returns table (id uuid, author text, avatar text, body text, status text, mine boolean, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id,
         coalesce(p.display_name, ''),
         case when p.avatar_type = 'preset' then p.avatar_preset end,
         c.body, c.status,
         coalesce(c.user_id = (select auth.uid()), false),
         c.created_at
  from public.articles_comments c
  left join public.profiles p on p.id = c.user_id
  where c.article_id = target
    and public.articles_is_visible(target)
    and (c.status = 'ok' or c.user_id = (select auth.uid()))
  order by c.created_at desc
  limit 200;
$$;

-- A comment with several links or a blocked word waits for a content manager.
create function public.articles_comment_add(target uuid, message text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  clean text := btrim(regexp_replace(coalesce(message, ''), '[\u200b-\u200f\u202a-\u202e\u2066-\u2069]', '', 'g'));
  verdict text := 'ok';
begin
  if me is null or not public.articles_is_visible(target) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if char_length(clean) < 2 or char_length(clean) > 500 then
    raise exception 'comment length' using errcode = '22023';
  end if;
  -- One comment every 20 seconds, at most 30 a day, and never the same text twice.
  perform pg_advisory_xact_lock(hashtext(me::text));
  if exists (select 1 from public.articles_comments c
             where c.user_id = me and c.created_at > now() - interval '20 seconds')
     or (select count(*) from public.articles_comments c
         where c.user_id = me and c.created_at > now() - interval '1 day') >= 30 then
    raise exception 'too many comments' using errcode = '53400';
  end if;
  if exists (select 1 from public.articles_comments c
             where c.user_id = me and c.article_id = target and c.body = clean) then
    raise exception 'duplicate comment' using errcode = '23505';
  end if;
  if (select count(*) from regexp_matches(clean, '(https?://|www\.)', 'gi')) > 1
     or lower(clean) ~ '(^|[^[:alpha:]])(fuck|shit|bitch|asshole|کیر|کص|جنده|کونی|مادرجنده|حرومزاده|لاشی|کسکش)($|[^[:alpha:]])'
  then
    verdict := 'pending';
  end if;
  insert into public.articles_comments (article_id, user_id, body, status) values (target, me, clean, verdict);
  return verdict;
end $$;

create function public.articles_comment_delete(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from public.articles_comments
  where id = target and (user_id = (select auth.uid()) or public.can_manage('articles'));
  if not found then raise exception 'not allowed' using errcode = '42501'; end if;
end $$;

-- Two different people reporting a comment hide it until a manager looks.
create function public.articles_comment_report(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.articles_reports (comment_id, user_id)
  select c.id, (select auth.uid()) from public.articles_comments c
  where c.id = target and c.user_id <> (select auth.uid()) and public.articles_is_visible(c.article_id)
  on conflict do nothing;
  update public.articles_comments set status = 'pending'
  where id = target and (select count(*) from public.articles_reports r where r.comment_id = target) >= 2;
end $$;

create function public.articles_comment_queue()
returns table (id uuid, article_title text, author text, body text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.can_manage('articles') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
  select c.id, a.title_fa, coalesce(p.display_name, ''), c.body, c.created_at
  from public.articles_comments c
  join public.articles a on a.id = c.article_id
  left join public.profiles p on p.id = c.user_id
  where c.status = 'pending'
  order by c.created_at desc
  limit 100;
end $$;

create function public.articles_comment_approve(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_manage('articles') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from public.articles_reports where comment_id = target;
  update public.articles_comments set status = 'ok' where id = target;
end $$;

revoke all on function public.articles_stats() from public;
revoke all on function public.articles_comment_list(uuid) from public;
grant execute on function public.articles_stats() to anon, authenticated;
grant execute on function public.articles_comment_list(uuid) to anon, authenticated;
revoke all on function public.articles_toggle_like(uuid) from public, anon;
revoke all on function public.articles_comment_add(uuid, text) from public, anon;
revoke all on function public.articles_comment_delete(uuid) from public, anon;
revoke all on function public.articles_comment_report(uuid) from public, anon;
revoke all on function public.articles_comment_queue() from public, anon;
revoke all on function public.articles_comment_approve(uuid) from public, anon;
grant execute on function public.articles_toggle_like(uuid) to authenticated;
grant execute on function public.articles_comment_add(uuid, text) to authenticated;
grant execute on function public.articles_comment_delete(uuid) to authenticated;
grant execute on function public.articles_comment_report(uuid) to authenticated;
grant execute on function public.articles_comment_queue() to authenticated;
grant execute on function public.articles_comment_approve(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Banners. "guests" see them before signing in, "members" after, "all" both. Archived ones are invisible to everyone
-- except content managers.
-- ---------------------------------------------------------------------------
create table public.banners (
  id uuid primary key default gen_random_uuid(),
  audience text not null default 'all' check (audience in ('guests', 'members', 'all')),
  position integer not null default 0 check (position between 0 and 999),
  title_fa text not null check (char_length(title_fa) between 1 and 120),
  title_en text not null check (char_length(title_en) between 1 and 120),
  text_fa text not null default '' check (char_length(text_fa) <= 240),
  text_en text not null default '' check (char_length(text_en) <= 240),
  button_fa text not null default '' check (char_length(button_fa) <= 40),
  button_en text not null default '' check (char_length(button_en) <= 40),
  -- A path inside this site only, so a banner can never send people to another address.
  link text not null default '' check (link = '' or link ~ '^/[a-z0-9/_-]{0,120}$' and link !~ '^//'),
  art text not null default 'plan' check (art in ('plan', 'protect', 'review', 'markets')),
  image_path text check (image_path ~ '^banners/[0-9a-f]{32}\.(png|jpg|webp)$'),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.banners enable row level security;

create policy banners_select on public.banners for select to authenticated
  using ((not archived and audience in ('members', 'all') and public.module_is_enabled('banners'))
         or public.can_manage('banners'));
create policy banners_select_visitor on public.banners for select to anon
  using (not archived and audience in ('guests', 'all') and exists (
    select 1 from public.module_state m where m.module_id = 'banners' and m.status = 'enabled'));
create policy banners_insert_manager on public.banners for insert to authenticated
  with check (public.can_manage('banners'));
create policy banners_update_manager on public.banners for update to authenticated
  using (public.can_manage('banners')) with check (public.can_manage('banners'));
create policy banners_delete_manager on public.banners for delete to authenticated
  using (public.can_manage('banners'));
grant select on public.banners to anon;
revoke insert, update, delete on public.banners from anon;

create trigger banners_stamp before update on public.banners
  for each row execute function public.articles_stamp();

insert into public.banners (audience, position, art, link, title_fa, title_en, text_fa, text_en, button_fa, button_en) values
('guests', 1, 'markets', '/auth/register',
 $t$دستیار معاملاتی تو برای فارکس و کریپتو$t$, 'Your trading companion for forex and crypto',
 $t$ماشین‌حساب ریسک، ژورنال و ساعت سشن‌ها در یک‌جا. رایگان ثبت‌نام کن.$t$, 'Risk calculator, journal and session clock in one place. Sign up free.',
 $t$ساخت حساب$t$, 'Create account'),
('guests', 2, 'protect', '/articles',
 $t$پیش از معامله، بازار را بشناس$t$, 'Know the market before you trade',
 $t$مقاله‌های آموزشی هوش مصنوعی، کریپتو و فارکس برای همه باز است.$t$, 'Articles on AI, crypto and forex are open to everyone.',
 $t$خواندن مقاله‌ها$t$, 'Read articles'),
('members', 1, 'protect', '/app/calculator',
 $t$اول سرمایه‌ات را حفظ کن$t$, 'Protect your capital first',
 $t$پیش از ورود، حجم، حد ضرر و درصد ریسک را دقیق حساب کن.$t$, 'Before entering, work out size, stop loss and percentage risk.',
 $t$محاسبهٔ ریسک$t$, 'Calculate risk'),
('members', 2, 'review', '/app/journal',
 $t$هر معامله یک درس است$t$, 'Every trade is a lesson',
 $t$معامله‌ها را ثبت کن و اشتباه‌های تکراری را پیدا کن.$t$, 'Record your trades and find the mistakes you repeat.',
 $t$بازکردن ژورنال$t$, 'Open journal'),
('members', 3, 'plan', '/app/sessions',
 $t$زمان درست هم بخشی از برنامه است$t$, 'Timing is part of the plan',
 $t$ببین کدام بازار الان باز است و همپوشانی بعدی کی می‌رسد.$t$, 'See which market is open and when the next overlap comes.',
 $t$ساعت سشن‌ها$t$, 'Session clock');

-- ---------------------------------------------------------------------------
-- Site-wide appearance, chosen in the admin panel.
-- ---------------------------------------------------------------------------
create table public.site_settings (
  id boolean primary key default true check (id),
  motion_enabled boolean not null default true,
  motion_speed numeric(3, 2) not null default 1 check (motion_speed between 0.25 and 3),
  clock_style text not null default 'classic' check (clock_style in ('classic', 'modern')),
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
create policy site_settings_read on public.site_settings for select to anon, authenticated using (true);
create policy site_settings_update on public.site_settings for update to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
grant select on public.site_settings to anon;
revoke insert, update, delete on public.site_settings from anon, authenticated;
grant update (motion_enabled, motion_speed, clock_style, updated_at) on public.site_settings to authenticated;
insert into public.site_settings (id) values (true);

-- ---------------------------------------------------------------------------
-- A fox avatar belongs to one person only.
-- ---------------------------------------------------------------------------
create unique index profiles_fox_unique on public.profiles (avatar_preset) where avatar_preset like 'fox-%';

create function public.account_taken_foxes(candidates text[]) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(avatar_preset), '{}')
  from public.profiles
  where avatar_preset = any (candidates[1:40]) and avatar_preset like 'fox-%' and id <> (select auth.uid());
$$;
revoke all on function public.account_taken_foxes(text[]) from public, anon;
grant execute on function public.account_taken_foxes(text[]) to authenticated;
