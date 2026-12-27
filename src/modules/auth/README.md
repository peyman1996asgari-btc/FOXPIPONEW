# auth 0.1.0

## این ماژول چه می‌کند

ماژول سیستمی ورود و ثبت‌نام با ایمیل و رمز عبور (Supabase Auth). صفحه‌های `/auth/login`، `register`، `verify-email`، `forgot-password` و `reset-password` را می‌سازد، تنها شنوندهٔ `onAuthStateChange` برنامه را ثبت می‌کند و session واقعی (کاربر + نقش‌ها) را در هسته می‌نویسد. دکمهٔ خروج را در جایگاه `topbar.end` می‌گذارد.

## صفحه‌ها و ویجت‌ها

- `login`: ایمیل و رمز. موفق: رفتن به `next` یا `/app`. هر پاسخ نادرست همان پیام «ایمیل یا رمز درست نیست».
- `register`: ایمیل، رمز (۱۰ تا ۷۲ نویسه) و تکرار رمز. بعد از ارسال همیشه به `verify-email` می‌رود، حتی اگر ایمیل قبلاً ثبت شده باشد.
- `verify-email`: پیام «ایمیل را بررسی کنید» و دکمهٔ ارسال دوباره با شمارش معکوس ۶۰ ثانیه.
- `forgot-password`: همیشه یک پیام یکسان.
- `reset-password`: فقط بعد از لینک بازیابی معتبر؛ وگرنه به فراموشی رمز می‌رود.
- `components/SignOutButton`: فقط وقتی کاربر وارد شده دیده می‌شود.

## جدول‌ها و رویدادها

جدول `user_roles` (فقط خواندن نقش خود کاربر، برای نمایش درست منو). رویداد `session.changed` را هسته هنگام هر تغییر واقعی session می‌فرستد.

## وابستگی‌ها و تنظیمات

- `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY` (کلید anon عمومی است؛ امنیت با RLS است). بدون آن‌ها برنامه بدون ورود اجرا می‌شود و فرم‌ها پیام «مشکلی پیش آمد» می‌دهند.
- در Supabase: «Confirm email» روشن، حداقل طول رمز ۱۰، و آدرس‌های Redirect URL شامل `http://localhost:5173/**` و آدرس واقعی سایت (راهنما: `supabase/README.md`).
- پکیج‌ها: `@supabase/supabase-js` و `zod`.

## نحوهٔ تست

`npm run check` (تست‌های واحد) و `npm run test:e2e` (فایل `e2e/auth.spec.ts` با Supabase جعلی داخل تست).

## محدودیت‌ها و کارهای باقیمانده

- ذخیرهٔ تم و زبان در `profiles.preferences` و «مقدار سرور برنده است» هنوز نیست.
- MFA برای Owner/Admin خارج از نسخهٔ ۱ است.
- بعد از تغییر رمز، کاربر با همان session وارد می‌ماند و به `/app` می‌رود.

## M6: Google، CAPTCHA و Admin محدودشده

- «ادامه با گوگل» (`components/GoogleButton`): فقط وقتی `GET /auth/v1/settings` بگوید Google روشن است دیده می‌شود. جریان implicit همان M5 است (PKCE عوض نشده تا لینک‌های بازیابی خراب نشوند). برگشت ناموفق از Google پیام روشن می‌دهد.
- CAPTCHA (`lib/captcha.ts`, `components/CaptchaField`, `useCaptcha`): Cloudflare Turnstile با `VITE_TURNSTILE_SITE_KEY`. بدون کلید، بررسی خاموش است. با کلید، توکن به `signIn`، `signUp`، `resend` و `resetPasswordForEmail` می‌رود و اعتبارسنجی با Secret سمت سرور Supabase است. توکن یک‌بارمصرف است و بعد از هر ارسال تازه می‌شود. نبود توکن یا رد شدن سرور همان پیام `CAPTCHA_FAILED` را می‌دهد.
- `loadRoles`: اگر Admin در `admin_team_restrictions` باشد نقش admin را از session حذف می‌کند (خواندن جدا؛ خطا = نقش‌ها می‌مانند، چون سرور خودش رد می‌کند).
- جدول‌های مورد استفاده: `user_roles` و `admin_team_restrictions` (فقط خواندن ردیف خود فرد).

## تاریخچه

- 0.1.0: نسخهٔ اول (M5).
- 0.2.0: Google، CAPTCHA، Admin محدودشده (M6).
- 0.2.1: دکمهٔ خروج در گوشی داخل منوی «بیشتر» است (تم 0.18.0.1).
