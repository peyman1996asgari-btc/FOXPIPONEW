# FOXPIPO 0.18 (milestone M5)

## اجرا روی ویندوز
پیش‌نیاز: Node LTS و Git.

```
npm run setup
npm run check
npx playwright install chromium
npm run test:e2e
npm run dev
```

`npm run setup` پکیج‌های M1 را هم نصب می‌کند (react-router، i18next، react-i18next، lucide-react و دو فونت). بعد از آن `package-lock.json` را دوباره commit کنید.

## M1 چه چیزی دارد
- tokenها: `src/shared/styles` (tokens، تم تیره و روشن، تایپوگرافی، base)
- اجزای مشترک: `src/shared/ui` و `src/shared/layout` (Button، Dialog/Sheet، DataView، PageLayout، ResponsiveGrid، WidgetCard، Skeleton، EmptyState، ErrorState، AppFrame، `useSizeClass`)
- لوگومیشن هدر (از 0.17.4.3): `BrandLogo`، فایل `src/shared/ui/BrandLogo.module.css`
- چهار پوسته: `src/shells/{public,auth,app,admin}` با منوی ساختگی (`src/shells/mockMenu.ts`)
- صفحه اصلی عمومی: `src/shells/public/pages/HomePage.tsx`
- نقطهٔ اتصال اینترو: `src/shells/public/IntroSlot.tsx` (فعلاً چیزی نمایش نمی‌دهد)

## M5 چه چیزی دارد
- ماژول `auth`: ورود، ثبت‌نام، تأیید ایمیل، فراموشی و بازیابی رمز، خروج
- session واقعی و نگهبان‌های `/app` و `/admin`
- تنظیم Supabase و متغیرهای سایت: `supabase/README.md`
- گزارش: `docs/M5_REPORT.md`

## M4 چه چیزی دارد
- دیتابیس: `supabase/migrations` (جدول‌ها و RLS) و `supabase/tests` (pgTAP)
- راهنمای اجرا روی Supabase: `supabase/README.md`
- گزارش: `docs/M4_REPORT.md`

## M3 چه چیزی دارد
- ماژول‌های سیستمی `theme` و `locale`؛ دکمه‌هایشان در جایگاه `topbar.end`
- `public/boot.js`: تم، زبان و جهت قبل از اولین رندر
- خاموش‌کردن تم روشن: در `index.html` بنویسید `data-themes="dark"`
- گزارش: `docs/M3_REPORT.md`

## M2 چه چیزی دارد
- هسته: `src/core/modules` (registry، دسترسی، وضعیت، ModuleGate و صفحهٔ وضعیت)، `src/core/events` (Event Bus)، `src/core/session` (ساختگی تا M5)، `src/core/errors`
- مسیرها و منوها از manifestها ساخته می‌شوند؛ ماژول جدید = یک پوشه در `src/modules`
- قانون مرز ماژول‌ها: `eslint-rules/layer-boundaries.js`
- گزارش: `docs/M2_REPORT.md`

## معیار پذیرش M1
`npm run check` سبز، ماتریس بخش ۸.۷ بدون اسکرول افقی، و تأیید مالک روی screenshotهای ۵ اندازه
(بعد از `npm run test:e2e` در پوشهٔ `test-results` ساخته می‌شوند).
