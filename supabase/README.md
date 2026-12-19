# supabase

دیتابیس FOXPIPO (فقط SQL). هر تغییر ساختار دیتابیس یک فایل تاریخ‌دار در `migrations/` است؛ فایل‌های قدیمی هرگز ویرایش یا حذف نمی‌شوند.

| پوشه / فایل | کار |
| --- | --- |
| `migrations/20261219120000_core__bootstrap.sql` | جدول‌های profiles، user_roles، module_state، audit_log، system_alerts + قواعد RLS + توابع `has_role` و `module_is_enabled` |
| `migrations/*__register.sql` | ثبت هر ماژول feature با وضعیت `disabled` (تصمیم D17) |
| `tests/*.test.sql` | تست‌های pgTAP (۶ فایل، ۶۶ بررسی) |
| `config.toml` | تنظیم Supabase محلی برای CI |

## اجرا روی پروژهٔ dev-foxpipo (یک بار، بدون نصب برنامه)
1. در Supabase پروژهٔ `dev-foxpipo` را باز کنید ← **SQL Editor** ← **New query**.
2. محتوای فایل‌های `migrations/` را **به ترتیب نام فایل** (اول `bootstrap`، بعد چهار `register`) کپی و **Run** کنید. هر فایل یک بار.
3. در **Table Editor** باید پنج جدول ببینید و در `module_state` چهار ردیف `disabled`.

## اولین Owner (بعد از ثبت‌نام خودتان، M5)
```sql
insert into public.user_roles (user_id, role)
select id, 'owner' from auth.users where email = 'EMAIL_SHOMA';
```
برای ساخت Owner هیچ مسیری در برنامه وجود ندارد و نباید وجود داشته باشد.

## تست‌ها
در GitHub همراه هر push با job به نام `db-tests` اجرا می‌شوند (`supabase start` و `supabase test db`). روی کامپیوتر (به Docker نیاز دارد): `npx supabase start` و بعد `npx supabase test db`.

## تولید type
`npx supabase login` (یک بار)، سپس `npm run types:gen -- <شناسهٔ پروژه dev>`. فایل `src/core/api/database.types.ts` را می‌سازد.
