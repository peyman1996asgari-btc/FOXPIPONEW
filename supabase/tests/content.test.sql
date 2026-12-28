-- Banners by audience, likes and comments through functions only, content permissions, settings and fox avatars.
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);
create function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return sqlstate; end $$;
create function pg_temp.one(q text) returns text language plpgsql as $$
declare r text; begin execute q into r; return r; exception when others then return sqlstate; end $$;
create temp table res (k text primary key, v text);
grant all on res to public;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'admin@example.test'),
  ('00000000-0000-0000-0000-00000000000d', 'd@example.test');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000c', 'admin');
update public.module_state set status = 'enabled' where module_id in ('articles', 'banners');
delete from public.banners;
insert into public.banners (audience, title_fa, title_en, archived) values
  ('guests', 'g', 'g', false), ('members', 'm', 'm', false), ('all', 'x', 'x', false), ('all', 'old', 'old', true);

set local role anon;
insert into res values
  ('anon_banners', pg_temp.one('select string_agg(title_en, '','' order by title_en) from public.banners')),
  ('anon_like', pg_temp.try('select public.articles_toggle_like((select id from public.articles limit 1))')),
  ('anon_likes_table', pg_temp.try('select * from public.articles_likes')),
  ('anon_settings', pg_temp.one('select clock_style from public.site_settings')),
  ('anon_settings_write', pg_temp.try('update public.site_settings set motion_speed = 2'));

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('member_banners', pg_temp.one('select string_agg(title_en, '','' order by title_en) from public.banners')),
  ('like', pg_temp.one('select public.articles_toggle_like((select id from public.articles where slug = ''bitcoin-drop''))::text')),
  ('liked', pg_temp.one('select likes::text || liked::text from public.articles_stats() where article_id = (select id from public.articles where slug = ''bitcoin-drop'')')),
  ('comment', pg_temp.one('select public.articles_comment_add((select id from public.articles where slug = ''bitcoin-drop''), ''nice read'')')),
  ('fast', pg_temp.try('select public.articles_comment_add((select id from public.articles where slug = ''bitcoin-drop''), ''again'')')),
  ('comments_table', pg_temp.try('select * from public.articles_comments')),
  ('member_settings', pg_temp.one('with u as (update public.site_settings set motion_speed = 2 returning 1) select count(*)::text from u')),
  ('fox', pg_temp.try('update public.profiles set avatar_type = ''preset'', avatar_preset = ''fox-12345'' where id = ''00000000-0000-0000-0000-00000000000a'''));

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b"}';
insert into res values
  ('fox_taken', pg_temp.try('update public.profiles set avatar_type = ''preset'', avatar_preset = ''fox-12345'' where id = ''00000000-0000-0000-0000-00000000000b''')),
  ('taken_list', pg_temp.one('select array_to_string(public.account_taken_foxes(array[''fox-12345'', ''fox-9'']), '','')')),
  ('report1', pg_temp.try('select public.articles_comment_report((select id from public.articles_comment_list((select id from public.articles where slug = ''bitcoin-drop'')) limit 1))')),
  ('delete_other', pg_temp.try('select public.articles_comment_delete((select id from public.articles_comment_list((select id from public.articles where slug = ''bitcoin-drop'')) limit 1))'));
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d"}';
insert into res values
  ('report2', pg_temp.try('select public.articles_comment_report((select id from public.articles_comment_list((select id from public.articles where slug = ''bitcoin-drop'')) limit 1))')),
  ('hidden', pg_temp.one('select count(*)::text from public.articles_comment_list((select id from public.articles where slug = ''bitcoin-drop''))'));
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('admin_queue', pg_temp.try('select * from public.articles_comment_queue()')),
  ('admin_grant_self', pg_temp.try('select public.admin_team_set_permission(''00000000-0000-0000-0000-00000000000c'', ''banners'', true)')),
  ('admin_banner', pg_temp.try('insert into public.banners (title_fa, title_en) values (''n'', ''n'')')),
  ('bad_link', pg_temp.try('update public.site_settings set clock_style = ''other'''));
reset role;
insert into res values
  ('external_link', pg_temp.try('insert into public.banners (title_fa, title_en, link) values (''n'', ''n'', ''//evil.example'')'));

select is((select v from res where k = 'anon_banners'), 'g,x', 'visitors see guest banners, never archived ones');
select is((select v from res where k = 'member_banners'), 'm,x', 'people see member banners');
select is((select v from res where k = 'anon_like'), '42501', 'visitors cannot like');
select is((select v from res where k = 'anon_likes_table'), '42501', 'likes table is closed');
select is((select v from res where k = 'anon_settings'), 'classic', 'visitors read the appearance settings');
select is((select v from res where k = 'anon_settings_write'), '42501', 'visitors cannot change them');
select is((select v from res where k = 'like'), 'true', 'a person likes an article');
select is((select v from res where k = 'liked'), '1true', 'the count and own like come back');
select is((select v from res where k = 'comment'), 'ok', 'a normal comment is published');
select is((select v from res where k = 'fast'), '53400', 'comments are rate limited');
select is((select v from res where k = 'comments_table'), '42501', 'comments table is closed');
select is((select v from res where k = 'member_settings'), '0', 'a person cannot change site settings');
select is((select v from res where k = 'fox_taken'), '23505', 'a fox belongs to one person');
select is((select v from res where k = 'taken_list'), 'fox-12345', 'taken foxes are reported');
select is((select v from res where k = 'delete_other'), '42501', 'a person cannot delete another comment');
select is((select v from res where k = 'hidden'), '0', 'two reports hide a comment');
select is((select v from res where k = 'admin_queue'), '42501', 'an admin without permission cannot moderate');
select is((select v from res where k = 'admin_grant_self'), '42501', 'only the owner grants permissions');
select is((select v from res where k = 'admin_banner'), '42501', 'an admin without permission cannot add banners');
select is((select v from res where k = 'bad_link'), '23514', 'unknown clock style is refused');
select is((select v from res where k = 'external_link'), '23514', 'a banner cannot link outside the site');
select is((select v from res where k = 'fox'), 'ok', 'a person can take a free fox');
select * from finish();
rollback;
