# appearance: database

SQL: `supabase/migrations/20261227100000_content__home_social_settings.sql`.

## site_settings

One row: `motion_enabled`, `motion_speed` (0.25 to 3), `clock_style` (`classic` | `modern`). Everyone reads it;
only admins change it.

## 0.18.0.4

SQL: `supabase/migrations/20261229100000_content__site_config_social.sql`.

- `site_settings.config` (jsonb): tool titles, public boards, offered and default clock/timeline designs. Admins.
- `site_social` (platform, url, visible): visitors read visible rows; only the Owner changes them (audited).

## 0.18.0.5 — `20261231100000_content__site_media.sql`

- باکت عمومی `site` (حداکثر ۴ مگابایت؛ PNG، WebP، MP4، WebM) برای آیکون‌ها و ویدیوها. خواندن از آدرس عمومی؛ نوشتن و حذف فقط admin/owner.
- انتخاب‌ها در `site_settings.config`: `articlesOn`, `hero`, `toolVideos`, `icons`, `tones`, `socialIcons`, `menuLook`, `quick`.
