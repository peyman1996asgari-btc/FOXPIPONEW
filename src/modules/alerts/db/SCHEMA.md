# جدول‌های ماژول alerts

- `system_alerts` (migration پایه M4): هشدار شخصی. هر کاربر فقط ردیف خودش را می‌بیند/می‌نویسد؛ فقط `read_at` قابل ویرایش است؛ `unique(user_id, dedupe_key)`.
- `alerts_announcements` (migration `20261221100600`): اطلاعیهٔ عمومی دوزبانه (عنوان ≤120، متن ≤500). کاربر فقط اطلاعیهٔ فعال را می‌بیند؛ admin همه را می‌بیند و ثبت/ویرایش می‌کند؛ حذف وجود ندارد (بایگانی)؛ هر تغییر در `audit_log` ثبت می‌شود.
- `alerts_announcement_reads`: خوانده‌شدن اطلاعیه‌ها؛ فقط ردیف خود کاربر و فقط برای اطلاعیه‌ای که می‌تواند ببیند.
- `profiles.preferences.alerts`: `{sound: off|critical|all, badge: boolean}` از طریق `set_preference`.

تست‌های امنیتی: `supabase/tests/announcements.test.sql`, `roles_and_alerts.test.sql`, `user_isolation.test.sql`.
