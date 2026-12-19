# گزارش M4 — دیتابیس (Supabase)، RLS و تست‌های pgTAP

تاریخ: ۱۹ دسامبر ۲۰۲۶

## چه ساخته شد
- `supabase/migrations/20261219120000_core__bootstrap.sql`: جدول‌های `profiles`، `user_roles`، `module_state`، `audit_log`، `system_alerts`، همه با RLS و policyهای صریح؛ توابع `has_role` و `module_is_enabled` (بسته = ردیف نبود)؛ تریگر ساخت پروفایل؛ تریگرهای مهر زمانی و ثبت در `audit_log` هنگام تغییر وضعیت ماژول.
- چهار migration ثبت ماژول (`journal`، `sessions`، `calculator`، `paper-trading`) که ردیف را با `disabled` می‌سازند (تصمیم D17).
- ۶ فایل تست pgTAP در `supabase/tests` (۶۶ بررسی) برای همهٔ بندهای بخش ۱۷.۳.
- `scripts/check-manifests.mjs`: حالا بررسی می‌کند هر جدول RLS دارد، timestamp migrationها تکراری نیست و هر ماژول feature ردیف `disabled` ثبت می‌کند.
- `scripts/gen-db-types.mjs` و دستور `npm run types:gen`، `src/core/api/database.types.ts` (نسخهٔ اولیه)، `supabase/config.toml`، `supabase/README.md`، فهرست API به‌روز.
- job جدید `db-tests` در `.github/workflows/ci.yml` (`supabase start` و `supabase test db`).

## سخت‌گیری‌هایی که به متن سند اضافه شد (برای تأیید)
- روی `profiles` فقط `display_name` و `preferences` قابل ویرایش است؛ روی `module_state` ادمین فقط `status`، `message` و `eta` را عوض می‌کند و `module_id` هرگز؛ روی `user_roles` و `audit_log` برای کلاینت نوشتن کلاً بسته است (`revoke`). دلیل: policy به‌تنهایی جلوی تغییر ستون‌هایی مثل `id` را نمی‌گیرد.

## اجراشده
- migrationها روی Postgres 16 تازه اعمال شدند و هر ۶ فایل تست (۶۶ بررسی) سبز شد.
- آزمون منفی: با افزودن عمدی policy نوشتن روی `user_roles`، تست مربوط قرمز شد.
- `npm run check` سبز (۱۳۴ تست).

## اجرا نشده
- تست‌ها روی Supabase واقعی (محلی با Docker یا cloud) اجرا نشدند. اینجا Postgres خام با یک جایگزین ساده برای `auth.users` و `auth.uid()` بود. `config.toml` حداقلی است و job `db-tests` را فقط GitHub واقعاً امتحان می‌کند.
- `database.types.ts` دست‌نویس است و باید با `npm run types:gen` جایگزین شود.
- اعمال migration روی پروژهٔ `dev-foxpipo` (به حساب Supabase شما نیاز دارد).
- e2e و وضعیت CI در GitHub.
