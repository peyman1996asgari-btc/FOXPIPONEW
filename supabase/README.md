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

## تنظیمات Supabase برای ورود (M5)
در پروژهٔ `dev-foxpipo` (و بعداً `prod-foxpipo`):
1. **Authentication ← Sign In / Providers ← Email**: گزینهٔ **Confirm email** روشن باشد.
2. **Authentication ← Sign In / Providers**: حداقل طول رمز (**Minimum password length**) را روی **۱۰** بگذارید (برنامه هم همین را چک می‌کند).
3. **Authentication ← URL Configuration**:
   - **Site URL**: آدرس سایت، مثلاً `https://USERNAME.github.io/REPOSITORY/`
   - **Redirect URLs** (دو خط): `http://localhost:5173/**` و `https://USERNAME.github.io/REPOSITORY/**`
4. **Project Settings ← API**: مقدار **Project URL** و کلید **anon public** را کپی کنید.

### گذاشتن آدرس و کلید برای سایت منتشرشده
در GitHub: **Settings ← Secrets and variables ← Actions ← Variables ← New repository variable**، دو متغیر بسازید:
`VITE_SUPABASE_URL` (مقدار Project URL) و `VITE_SUPABASE_ANON_KEY` (مقدار anon public). فایل `.github/workflows/pages.yml` را با نسخهٔ تازه عوض کنید تا هنگام ساخت سایت این دو را بخواند.

### روی کامپیوتر
فایل `.env` (کنار `package.json`، بدون commit) با همین دو خط:
```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```
