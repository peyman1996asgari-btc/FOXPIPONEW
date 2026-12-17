# FOXPIPO 0.18 (milestone M1)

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

## معیار پذیرش M1
`npm run check` سبز، ماتریس بخش ۸.۷ بدون اسکرول افقی، و تأیید مالک روی screenshotهای ۵ اندازه
(بعد از `npm run test:e2e` در پوشهٔ `test-results` ساخته می‌شوند).
