# جدول ماژول admin-team

ماژول جدولی را مستقیم نمی‌خواند؛ فقط RPC می‌زند.

- `public.admin_team_restrictions` (migration `20261221100100`): `user_id` (pk), `restricted_by`, `reason` (≤200), `created_at`. RLS: select برای خود فرد یا Owner؛ هیچ نوشتنی برای کلاینت.
- `admin_team_list()`: فقط Owner؛ Adminها (نه Ownerها) با ایمیل ماسک‌شده.
- `admin_team_set_restricted(target, should_restrict, note)`: فقط Owner؛ Owner قابل‌محدودسازی نیست (42501)؛ هدف باید Admin باشد (P0002).
- `has_role()` (migration `20261221100200`): Owner همیشه true؛ Admin محدودشده برای 'admin' false.

تست: `supabase/tests/admin_team.test.sql`.

- `public.admin_team_permissions` (migration `20261227100000`): `user_id`, `permission` (`articles` | `banners`). خواندن برای خود فرد یا Owner؛ نوشتن فقط با `admin_team_set_permission(target, area, allowed)` (فقط Owner؛ هدف باید Admin باشد). `can_manage(area)` همین را بررسی می‌کند.
