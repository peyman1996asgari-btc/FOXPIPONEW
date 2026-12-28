# alerts 0.1.0

## این ماژول چه می‌کند

ماژول سیستمی هشدارها: زنگ با تعداد نخوانده در `topbar.end`، صفحهٔ `/app/alerts` (هشدارهای شخصی + اطلاعیه‌های عمومی)، ویجت `alerts.list` در داشبورد، کارت «هشدارها و صدا» در صفحهٔ حساب (اسلات `settings.sections`) و صفحهٔ مدیریت اطلاعیه‌ها در `/admin/alerts` (فقط admin/owner).

## قراردادها

- گوش می‌دهد به `alert.requested` و در `system_alerts` می‌نویسد (با `dedupeKey` فقط یک‌بار برای هر کاربر). ورودی با Zod بررسی می‌شود؛ متن هشدار همیشه کلید i18n + پارامتر است، نه HTML.
- هشدارها فقط وقتی برنامه باز است تولید و تازه می‌شوند (هر ۶۰ ثانیه و هنگام برگشت به تب).
- صدا: WebAudio بدون فایل. پیش‌فرض `off`؛ فقط بعد از اولین تعامل کاربر؛ حالت‌های `off | critical | all`؛ دکمهٔ پیش‌نمایش. تنظیمات در `profiles.preferences.alerts` با RPC `set_preference` ذخیره می‌شود.
- «علامت خوانده» فقط بعد از تأیید سرور در صفحه اعمال می‌شود.

## جدول‌ها

`system_alerts`, `alerts_announcements`, `alerts_announcement_reads`, `profiles` (فقط preferences). جزئیات: `db/SCHEMA.md`.

## نحوهٔ تست

`npm run check` (واحد) و `supabase/tests/announcements.test.sql`, `roles_and_alerts.test.sql` (pgTAP).

## محدودیت‌ها

هشدار وقتی برنامه بسته است تولید نمی‌شود (Push در نسخهٔ ۱ نیست). اطلاعیه فقط متن ساده است.

## تاریخچه

- 0.1.0: نسخهٔ اول (M6).
- 0.1.1 (انتشار 0.18.0.2): صدای هشدار در صفحهٔ تنظیمات.
