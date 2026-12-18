# گزارش M2 — هسته (Core)

تاریخ: ۱۸ دسامبر ۲۰۲۶

## چه ساخته شد
- `src/contracts`: `events.ts` (فهرست تنها رویدادهای مجاز، با فهرست زمان اجرا که کامپایلر هم‌ترازی‌اش را تضمین می‌کند) و `roles.ts`.
- `src/core/modules`: `types.ts` (شناسنامه و `defineModule`)، `registry.ts` (خواندن ماژول‌ها با `import.meta.glob`، اعتبارسنجی، آدرس نهایی، آدرس تکراری)، `access.ts` (`resolveAccess`)، `state.ts` (وضعیت ماژول‌ها در حافظه + polling ۶۰ ثانیه)، `selectors.ts` (منو، ویجت، slot طبق جدول ۹.۱)، `ModuleGate`، `ModuleStatusPage`، `ModuleRoute` (ترتیب نگهبان‌ها)، `Slot`، `WidgetEntry`، `StartupError`.
- `src/core/events/bus.ts`: Event Bus تایپ‌شده؛ خطای یک handler گزارش می‌شود و بقیه اجرا می‌شوند.
- `src/core/session`: `store.ts` (session ساختگی: کاربر عادی واردشده) و `guards.tsx` (`Splash`، `RequireRole`، صفحهٔ «دسترسی ندارید»).
- `src/core/errors`: `ErrorBoundary` سه‌سطحی (root، shell، module) و `reportError`.
- `src/app/router.tsx`: مسیرهای ماژول‌ها از registry ساخته می‌شوند (`/app/{id}/{path}`، `/admin/{id}/{path}`، `/auth/{path}`، `/{id}/{path}`).
- منوی پوسته‌های app و admin از manifestها می‌آید؛ `mockMenu.ts` حذف شد. ویجت‌های خانه و slotهای `topbar.end` و `home.top` هم از manifestها.
- `eslint-rules/layer-boundaries.js`: قانون مرز لایه‌ها و ماژول‌ها (معادل `import/no-restricted-paths`، بدون پکیج جدید).
- `scripts/check-manifests.mjs`: حالا emits/listens/api اعلام‌شده را با استفادهٔ واقعی در کد مقایسه می‌کند.
- `src/shared/format/date.ts`: تاریخ با ارقام لاتین و تقویم میلادی (برای زمان تقریبی اتمام).
- متن‌های جدید fa/en در `common`: `states.loading`، `states.moduleError`، `forbidden`، `moduleStatus`، `startup`.

## معیار پذیرش M2 (جدول بخش ۲۲)
| معیار | نتیجه |
| --- | --- |
| تست واحد ماتریس `resolveAccess` | `access.test.ts`: ۶ تست (سه نقش × سه وضعیت، پیام و ETA، بدون ردیف، ماژول system) |
| رفتار منو، ویجت و مسیر مطابق جدول ۹.۱ با تغییر وضعیت در حافظه | `selectors.test.ts` و `src/app/modules-ui.test.tsx`: همین مسیر با وضعیت‌های enabled/disabled/updating و نقش‌های کاربر/ادمین رندر و بررسی می‌شود |
| import عمدی بین `demo-a` و `demo-b` باید lint را بشکند | اجرا شد: `Module "demo-a" must not import module "demo-b"... (rule R3)`، خروج ۱. این رفتار به‌صورت دائمی هم در `src/app/boundaries.test.ts` (۷ تست) تست می‌شود |
| ماژول‌های demo حذف می‌شوند | حذف شدند؛ `npm run check` با demo و بدون demo هر دو سبز بود |

## اجراشده
- `npm run check` (typecheck، lint، check:manifests، check:i18n، check:api-catalog، test، build): سبز. ۱۰۸ تست واحد.
- همان مجموعه با دو ماژول demo در پوشهٔ `src/modules`: سبز (۱۱۰ تست).

## اجرا نشده
- `npm run test:e2e` (Playwright): نصب Chromium در محیط ساخت ممکن نبود. تست‌های e2e M1 تغییری نکرده‌اند و باید روی کامپیوتر شما یا در CI اجرا شوند.
- بررسی بصری در مرورگر واقعی و تأیید screenshotها توسط مالک.
- وضعیت CI در GitHub را ندیده‌ام.

## تصمیم‌ها و فاصله با سند (برای تأیید مالک)
1. **بدون Zustand/TanStack Query/Zod فعلاً.** سند آن‌ها را در پشته آورده، ولی `package.json` فعلی ندارد و ZIP Import نمی‌تواند پکیج اضافه کند. session و وضعیت ماژول‌ها با `useSyncExternalStore` (داخل React) ساخته شد و رابطشان (`useSession`، `moduleStateStore`) طوری است که در M4/M5 بدون تغییر بقیهٔ کد عوض شود. اگر موافقید، پکیج‌ها را در M4 دستی نصب کنید.
2. **session ساختگی = کاربر عادی واردشده** (نه ناشناس)، تا مسیرهای `/app` مثل M1 باز بمانند. نگهبان نقش فقط روی مسیرهای ماژول‌ها اعمال می‌شود؛ خود پوسته‌های app و admin تا M5 نگهبان ندارند.
3. **منو بعد از حذف demo خلوت است**: فقط «خانه» (app) و «نمای کلی» (admin). ماژول‌های اسکلتی (journal، sessions، calculator، paper-trading) هنوز route و menu ندارند. منوهای ساختگی «آموزش، ابزارها، تنظیمات، کاربران، گزارش تغییرات» حذف شدند چون طبق سند از M2 منو فقط از manifest می‌آید.
4. **ویجت برای ادمین در حالت بسته**: جدول ۹.۱ فقط ستون «کاربر» را گفته؛ ادمین کارت واقعی را به‌عنوان پیش‌نمایش می‌بیند.
5. **بارگذاری فایل‌های ترجمهٔ ماژول‌ها** (برای برچسب منو و عنوان صفحهٔ وضعیت) از `app/resources.ts` انجام می‌شود؛ در M3 ماژول locale این کار را می‌گیرد.
6. **قانون مرز** با یک قانون ESLint محلی ساخته شد، نه `eslint-plugin-import` (ناسازگار یا نصب‌نشده). بند «شرط پذیرش: تست مرز» سند همین‌طور برآورده می‌شود.
7. بررسی آدرس تکراری و رویداد ناشناخته هنگام راه‌اندازی در registry انجام می‌شود و با `registry.test.ts` در `npm run check` گرفته می‌شود (نه در اسکریپت `check:manifests`).
8. پارامتر `next` در redirect به صفحهٔ ورود ساخته می‌شود؛ اعتبارسنجی آن با ماژول auth در M5 است.

## موضوعات باز
- فایل Pipo، تأیید screenshotها، تأیید رنگ‌ها در «دور طراحی» بعد از M7 (بدون تغییر نسبت به M1).
