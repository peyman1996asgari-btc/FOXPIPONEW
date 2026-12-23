# جدول‌هایی که ماژول auth استفاده می‌کند

ماژول auth جدول خودش را نمی‌سازد. جدول‌ها در migration پایه (`supabase/migrations/20261219120000_core__bootstrap.sql`) تعریف شده‌اند.

## `public.user_roles` (فقط خواندن)

| ستون      | نوع  | توضیح                                                 |
| --------- | ---- | ----------------------------------------------------- |
| `user_id` | uuid | شناسهٔ کاربر (`auth.users.id`)                         |
| `role`    | text | `admin` یا `owner` (نقش `user` ضمنی است و ردیف ندارد) |

policy:

- `user_roles_select_own`: هر کاربر فقط ردیف‌های خودش را می‌بیند.
- هیچ policy نوشتن نیست و برای کلاینت دسترسی `insert/update/delete` هم برداشته شده است. نقش را فقط SQL Editor یا service role می‌دهد.

استفاده در کد: `data/auth.repository.ts` (`loadRoles`). نقش‌ها فقط برای نمایش درست منو و صفحه‌هاست؛ مرز امنیتی واقعی RLS است.

## `public.admin_team_restrictions` (فقط خواندن، M6)

برای پنهان‌کردن منوی Admin محدودشده. policy: هر کاربر فقط ردیف خودش را می‌بیند (Owner همه را). نوشتن فقط با RPC Owner (ماژول admin-team).
