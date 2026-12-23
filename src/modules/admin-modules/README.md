# admin-modules 0.1.0

## این ماژول چه می‌کند

ماژول سیستمی مدیریت ماژول‌ها در `/admin/admin-modules` (فقط admin/owner). فهرست ماژول‌های قابلیتی را از registry و `module_state` می‌خواند و وضعیت `enabled | disabled | updating`، پیام دوزبانهٔ حداکثر ۲۸۰ نویسه و ETA را تغییر می‌دهد.

## رفتار

- تغییر به `disabled` یا `updating` یک مرحلهٔ تأیید جدا دارد که نام ماژول و اثرش را می‌گوید.
- نوشتن مستقیم روی `module_state` با RLS است. به‌روزرسانی‌ای که صفر ردیف را تغییر دهد (RLS) خطای `FORBIDDEN` است و هرگز «ذخیره شد» نشان داده نمی‌شود.
- حسابرسی: trigger دیتابیس (`module_state_audit`) هر تغییر را در `audit_log` می‌نویسد.
- بازتاب برای کاربران عادی: `ModuleStateSync` هستهٔ برنامه هر ۶۰ ثانیه و هنگام برگشت به تب state را تازه می‌کند. بعد از ذخیره، state همین مرورگر بلافاصله تازه می‌شود.
- ماژول‌های سیستمی همیشه روشن‌اند و فقط نام‌شان فهرست می‌شود. ماژول قابلیتی بدون ردیف، «ثبت‌نشده» نشان داده می‌شود (migration ثبت آن اجرا نشده).

## جدول‌ها

`module_state` (migration پایه + قید `module_state_message_shape`). `db/SCHEMA.md`.

## تست

`src/modules/admin-modules/tests`, `supabase/tests/module_state.test.sql`, `module_message.test.sql`.

## تاریخچه

- 0.1.0: نسخهٔ اول (M6).
