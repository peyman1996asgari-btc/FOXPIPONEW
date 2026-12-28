# banners: database

SQL: `supabase/migrations/20261227100000_content__home_social_settings.sql` (the module row comes from
`20261224104000_banners__register.sql`).

## banners

`audience` (`guests` | `members` | `all`), `position`, texts in both languages, `link` (a path inside the site only),
`art` (built-in picture), `image_path` (uploaded picture), `archived`.

Visitors read unarchived `guests`/`all` rows and signed-in people unarchived `members`/`all` rows while the module is
open. Only `can_manage('banners')` reads everything and writes.

## Pictures

Public storage bucket `content`, path `banners/<32 hex>.(png|jpg|webp)`, at most 2 MB. Writing needs the same
permission.
