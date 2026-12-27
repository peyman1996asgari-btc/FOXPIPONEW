# FOXPIPO 0.18

انتشار فعلی: **0.18.0.1** (تم جدید). قواعد ظاهر برای ماژول‌ها: `docs/THEME.md`.

همراه معامله‌گر: ماشین‌حساب ریسک، ژورنال، معاملهٔ آزمایشی، ساعت سشن‌ها، قیمت‌ها و مقاله‌ها؛ فارسی (راست‌چین) و انگلیسی.
ابزار آموزشی است؛ توصیهٔ مالی یا سیگنال نیست.

## اجرا

پیش‌نیاز: Node LTS و Git.

```
npm run setup          # نصب وابستگی‌ها
npm run dev            # اجرای محلی
npm run check          # نوع‌ها، lint، ترجمه، manifestها، تست واحد و ساخت
npx playwright install chromium
npm run test:e2e       # تست مرورگر
```

تنظیم Supabase، متغیرهای سایت و اجرای SQL: `supabase/README.md`.

## ساختار

| پوشه | محتوا |
| --- | --- |
| `src/core` | registry ماژول‌ها، Event Bus، session، خطا، اتصال Supabase |
| `src/shared` | tokenها، اجزای UI، چیدمان، آیکن، قیمت بازار، قالب عدد و تاریخ |
| `src/shells` | چهار پوسته: public، auth، app، admin |
| `src/modules` | هر قابلیت یک پوشه با manifest، ترجمه، تست و README خودش |
| `src/contracts` | رویدادهای مشترک بین ماژول‌ها |
| `supabase` | migrationها، تست‌های pgTAP و اسکریپت‌های مالک |

فهرست ماژول‌ها: [`docs/MODULE_MAP.md`](docs/MODULE_MAP.md). رویدادها و جدول‌ها: [`docs/API_CATALOG.md`](docs/API_CATALOG.md).

## قواعد

- ماژول‌ها یکدیگر را import نمی‌کنند؛ فقط از `core`، `shared` و `contracts`.
- ماژول feature تازه بسته ثبت می‌شود و مالک آن را روشن می‌کند.
- هر تغییر دیتابیس فایل تازه در `supabase/migrations` است؛ فایل قدیمی ویرایش نمی‌شود.
- امنیت داده با RLS در دیتابیس است، نه در مرورگر.

## ماژول تازه

یک پوشه در `src/modules/<id>` با `manifest.ts`، `locales/{fa,en}.json`، `tests` و `README.md`؛ اگر جدول دارد
`db/SCHEMA.md` و migration. بعد `npm run gen:api-catalog`، `npm run gen:module-map` و `npm run check`.

## گزارش مرحله‌ها

`docs/M1_REPORT.md` تا `docs/M8_REPORT.md` (هر کدام که وجود دارد) و `CHANGELOG.md`.
