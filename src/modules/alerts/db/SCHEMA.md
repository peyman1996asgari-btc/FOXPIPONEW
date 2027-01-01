# جدول‌های ماژول alerts

- `system_alerts` (migration پایه M4): هشدار شخصی. هر کاربر فقط ردیف خودش را می‌بیند/می‌نویسد؛ فقط `read_at` قابل ویرایش است؛ `unique(user_id, dedupe_key)`.
- `alerts_announcements` (migration `20261221100600`): اطلاعیهٔ عمومی دوزبانه (عنوان ≤120، متن ≤500). کاربر فقط اطلاعیهٔ فعال را می‌بیند؛ admin همه را می‌بیند و ثبت/ویرایش می‌کند؛ حذف وجود ندارد (بایگانی)؛ هر تغییر در `audit_log` ثبت می‌شود.
- `alerts_announcement_reads`: خوانده‌شدن اطلاعیه‌ها؛ فقط ردیف خود کاربر و فقط برای اطلاعیه‌ای که می‌تواند ببیند.
- `profiles.preferences.alerts`: `{sound: off|critical|all, badge: boolean}` از طریق `set_preference`.

تست‌های امنیتی: `supabase/tests/announcements.test.sql`, `roles_and_alerts.test.sql`, `user_isolation.test.sql`.

## اعلان گوشی (0.18.0.5 — migration `20261231101000_alerts__push.sql`)

- `push_settings` (یک ردیف): روشن/خاموش بودن اعلان‌ها و نوع‌ها، زمان اعلان خبر، کلید عمومی. همهٔ کاربران واردشده می‌خوانند؛ فقط admin ویرایش می‌کند.
- `push_subscriptions`: یک ردیف برای هر دستگاه؛ هر کاربر فقط ردیف‌های خودش را می‌بیند/تغییر می‌دهد/حذف می‌کند؛ ثبت فقط با `push_subscribe`؛ آدرس فقط سرویس‌های رسمی push.
- `push_secrets`، `push_sent`: بدون هیچ دسترسی برای کاربر؛ فقط Edge Function (service role) و کار زمان‌بندی‌شده.
- Edge Function `push-send`: `supabase/functions/push-send/index.ts`.
