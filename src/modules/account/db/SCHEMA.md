# جدول‌های ماژول account

## `public.profiles`

migration پایه + `20261221100500_account__profile_avatar.sql`. ستون‌های قابل‌ویرایش برای خود کاربر: `display_name, preferences, first_name, last_name, avatar_type, avatar_preset, avatar_path` (grant ستونی؛ `id` و `created_at` ثابت‌اند).

- قیدها: طول نام‌ها ≤۶۰ و بدون نویسهٔ کنترلی؛ `profiles_avatar_consistent` (preset ⇒ فقط `avatar_preset`؛ upload ⇒ مسیر باید با `<شناسهٔ خود کاربر>/avatar-` شروع شود).
- RLS: هر کاربر فقط ردیف خودش.

## Storage: سطل `avatars` (خصوصی)

سقف ۲ MB؛ فقط `image/png, image/jpeg, image/webp`. policyها فقط برای `authenticated` و فقط پوشهٔ شناسهٔ خود کاربر: select، insert (نام باید `^<uuid>/avatar-<hex8-32>.(png|jpg|webp)$` باشد) و delete. هیچ policy ای برای update (جایگزینی) و هیچ دسترسی anon نیست.

تست: `supabase/tests/profile_avatar.test.sql`, `user_isolation.test.sql`.
