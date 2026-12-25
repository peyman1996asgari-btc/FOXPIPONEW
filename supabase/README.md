# supabase

دیتابیس FOXPIPO (فقط SQL). هر تغییر ساختار دیتابیس یک فایل تاریخ‌دار در `migrations/` است؛ فایل‌های قدیمی هرگز ویرایش یا حذف نمی‌شوند.

| پوشه / فایل | کار |
| --- | --- |
| `migrations/20261219120000_core__bootstrap.sql` | جدول‌های profiles، user_roles، module_state، audit_log، system_alerts + قواعد RLS + توابع `has_role` و `module_is_enabled` |
| `migrations/*__register.sql` | ثبت هر ماژول feature با وضعیت `disabled` (تصمیم D17) |
| `migrations/20261221*.sql` | هشت migration افزایشیِ M6 (جدول‌های محدودسازی ادمین، اطلاعیه، آمار، آواتار و …). ترتیب و روش اجرا در بخش «اجرای migrationهای M6» پایین |
| `tests/*.test.sql` | تست‌های pgTAP (همهٔ جدول‌ها و قواعد دسترسی) |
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

## اجرای migrationهای M6 (فقط هشت فایل جدید، یک بار، به ترتیب)

**مهم:** پنج migration قدیمی (`20261219*`) قبلاً در `dev-foxpipo` اجرا شده‌اند (از SQL Editor؛ به همین دلیل فهرست migrationهای Supabase خالی است). **آن‌ها را دوباره اجرا نکنید و بازسازی نکنید.** هیچ‌یک از فایل‌های M6 جدول یا تابع قدیمی را حذف نمی‌کند؛ همه فقط اضافه می‌کنند (به‌جز یک `create or replace` روی `has_role`، که همان رفتار قبلی را حفظ می‌کند و فقط «Admin محدودشده» را اضافه می‌کند).

هر فایل را در **SQL Editor** باز کنید، محتوایش را کپی و **Run** کنید. بعد از هر فایل باید پیام `Success` ببینید. ترتیب نام فایل همان ترتیب اجراست:

| # | فایل | چه می‌کند | وابسته به |
| --- | --- | --- | --- |
| 1 | `20261221100000_core__audit_row.sql` | تابع trigger عمومی `audit_row()` برای ثبت تغییرات در `audit_log` | bootstrap |
| 2 | `20261221100100_admin-team__restrictions.sql` | جدول `admin_team_restrictions` و دو RPC فقط‌برای‌Owner | ۱ |
| 3 | `20261221100200_core__has_role_restrictions.sql` | `has_role()` Admin محدودشده را admin نمی‌شمارد؛ Owner همیشه مجاز | ۲ |
| 4 | `20261221100300_admin-modules__message_rules.sql` | قید طول ۲۸۰ نویسه برای پیام دوزبانهٔ `module_state` | bootstrap |
| 5 | `20261221100400_core__set_preference.sql` | RPC `set_preference` (فهرست سفید کلیدها، اعتبارسنجی) | bootstrap |
| 6 | `20261221100500_account__profile_avatar.sql` | ستون‌های نام و آواتار در `profiles` + سطل خصوصی `avatars` + policyهای Storage | bootstrap |
| 7 | `20261221100600_alerts__announcements.sql` | جدول‌های اطلاعیهٔ عمومی و خوانده‌شدن آن‌ها | ۱ |
| 8 | `20261221100700_analytics__page_views.sql` | جدول‌های آمار بدون IP/ایمیل + سه تابع | ۳ |

### بررسی بعد از اجرا
```sql
-- همهٔ جدول‌ها RLS دارند (باید ردیفی برنگردد):
select schemaname, tablename from pg_tables
where schemaname = 'public' and not rowsecurity;
-- جدول‌های تازه:
select tablename from pg_tables where schemaname = 'public'
  and tablename in ('admin_team_restrictions','alerts_announcements','alerts_announcement_reads',
                    'analytics_page_views','analytics_sign_ins','analytics_active_days');   -- ۶ ردیف
-- سطل آواتار خصوصی است:
select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'avatars';
```

### برگرداندن (اگر لازم شد)
فایل‌ها افزایشی‌اند. برای برگرداندن: جدول‌ها و توابع تازه را `drop` کنید و `has_role` را با تعریف همان `bootstrap` دوباره بسازید (`create or replace`). قبل از آن از دادهٔ `audit_log` نسخه بگیرید. این کار به M5 و ورود کاربران آسیب نمی‌زند.

### Owner و Admin
فقط با SQL Editor (راهنمای بالا). Admin جدید:
```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'EMAIL_ADMIN';
```
Owner می‌تواند Admin را از صفحهٔ `/admin/admin-team` محدود کند؛ نیازی به SQL نیست.

## اجرای migration ماژول journal (M7، یک بار)
بعد از فایل‌های M6، محتوای `migrations/20261223100000_journal__init.sql` را در **SQL Editor** اجرا کنید. فقط جدول `journal_entries` و قواعد دسترسی آن را اضافه می‌کند. بررسی:
```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename = 'journal_entries';  -- true
```
فایل‌های قدیمی را دوباره اجرا نکنید.

## تنظیمات Supabase برای M6 (نیازمند تنظیم مالک)

این‌ها را فقط شما می‌توانید در داشبورد انجام دهید. تا انجام نشوند، قابلیت مربوط «تکمیل‌شده» حساب نمی‌شود:

1. **ورود با Google**
   1. Google Cloud Console ← APIs & Services ← Credentials ← **Create OAuth client ID** (نوع Web application).
   2. **Authorized redirect URI**: مقداری که در Supabase ← Authentication ← Sign In / Providers ← **Google** نشان داده می‌شود (به شکل `https://<project>.supabase.co/auth/v1/callback`).
   3. **Client ID** و **Client Secret** را در همان صفحهٔ Supabase وارد و Google را **Enable** کنید.
   4. در Authentication ← URL Configuration، آدرس‌های Redirect (همان بخش M5) باید شامل `/auth/login` سایت شما باشند.
   دکمهٔ «ادامه با گوگل» به‌طور خودکار فقط وقتی ظاهر می‌شود که Supabase اعلام کند Google روشن است.
2. **CAPTCHA (Cloudflare Turnstile)**
   1. در Cloudflare ← Turnstile یک سایت بسازید و **Site key** و **Secret key** را بگیرید.
   2. Supabase ← Authentication ← **Attack Protection** ← Enable CAPTCHA ← Turnstile ← **Secret key** را وارد کنید. اعتبارسنجی توکن سمت سرور Supabase انجام می‌شود؛ Secret هرگز وارد برنامه یا GitHub نمی‌شود.
   3. در GitHub ← Settings ← Secrets and variables ← Actions ← Variables متغیر `VITE_TURNSTILE_SITE_KEY` را (فقط Site key) بسازید و سایت را دوباره منتشر کنید. روی کامپیوتر همان را در `.env` بگذارید.
   **مهم:** CAPTCHA را در Supabase و Site key را در سایت **با هم** روشن کنید. اگر فقط Supabase روشن باشد و کلید در سایت نباشد، ورود و ثبت‌نام با «تأیید ربات نیستم انجام نشد» رد می‌شوند.
   اگر CSP ای روی سایت می‌گذارید، `https://challenges.cloudflare.com` باید برای script و frame مجاز باشد.
3. **Secure password change**: Authentication ← Sign In / Providers ← Email ← **Secure password change** روشن باشد تا تغییر رمز «ورود اخیر» یا کد ایمیلی بخواهد (صفحهٔ حساب هر دو حالت را پشتیبانی می‌کند).
4. **Leaked password protection** (مورد اخطار Security Advisor): Authentication ← Sign In / Providers ← Email ← **Prevent use of leaked passwords**. این گزینه به پلن Pro نیاز دارد؛ اگر پلن شما ندارد، آن اخطار باقی می‌ماند.
5. **Rate limits**: Authentication ← Rate Limits را بازبینی کنید (ارسال ایمیل و تلاش ورود).
6. **Storage**: بعد از migration شمارهٔ ۶ در Storage ← Buckets سطل `avatars` باید **Private** باشد.

## M8: فایل‌های تازه (فقط همین‌ها، هر کدام یک بار، به همین ترتیب)

**پیش از بارگذاری ZIP نسخهٔ M8 اجرا کنید.** ژورنال روشن است و نسخهٔ تازه ستون‌های جدید را می‌خواند؛ بدون فایل ۱ صفحهٔ ژورنال خطا می‌دهد. همهٔ فایل‌ها فقط اضافه می‌کنند و نسخهٔ فعلی سایت با آن‌ها هم کار می‌کند.

| # | فایل در `migrations/` | چه می‌کند |
| --- | --- | --- |
| 1 | `20261224100000_journal__trades.sql` | ستون‌های معامله در `journal_entries` (داده‌های قبلی دست نمی‌خورد) |
| 2 | `20261224101000_prices__register.sql` | ثبت ماژول قیمت‌ها (بسته) |
| 3 | `20261224102000_paper-trading__init.sql` | جدول `paper_trades` با RLS |
| 4 | `20261224103000_articles__init.sql` | جدول `articles` با RLS، مقالهٔ اول و ثبت ماژول (بسته) |
| 5 | `20261224104000_banners__register.sql` | ثبت ماژول بنرها (بسته) |

بعد از انتشار، ماژول‌ها را در `/admin/admin-modules` روشن کنید، یا `scripts/enable_modules.sql` را اجرا کنید.
`supabase db push` نزنید.

بررسی:
```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public'
  and tablename in ('journal_entries', 'paper_trades', 'articles');  -- سه ردیف، همه true
```
