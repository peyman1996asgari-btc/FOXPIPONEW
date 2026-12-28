# journal 0.3.0

## کار ماژول

ثبت نوشته‌های شخصی معامله‌گر (عنوان و متن). هر کاربر فقط نوشته‌های خودش را می‌بیند.

## صفحه‌ها و ویجت‌ها

- `/app/journal` فهرست (جدول؛ در موبایل کارت)، ۵۰تا ۵۰تا
- `/app/journal/new` و `/app/journal/:id` فرم، با تأیید پیش از حذف
- ویجت `journal.latest`: سه نوشتهٔ آخر

## جدول‌ها و رویدادها

- `journal_entries` (`db/SCHEMA.md`)
- می‌فرستد: `journal.entry.created` و `alert.requested` (فقط هنگام ساخت نوشتهٔ تازه). عنوان و متن در رویداد یا هشدار نمی‌رود.

## وابستگی‌ها و تنظیمات

فقط `core`، `contracts` و `shared`. ماژول تا روشن‌شدن در `/admin/admin-modules` بسته است.

## تست

`npm run check`، `supabase test db` (`journal.test.sql`) و `e2e/journal.spec.ts`.

## محدودیت‌ها

جست‌وجو، فیلتر، پیوست، فیلدهای معامله و هشدار «تغییرات ذخیره‌نشده» ندارد.

## تاریخچه

- 0.4.0 (انتشار 0.18.0.2): سقف ضرر روزانه در صفحهٔ تنظیمات.
- 0.3.0: M7، ماژول کامل.
- 0.1.0: اسکلت.

## 0.3.0

Trade details (all optional), statistics, equity chart, daily loss limit (kept in the browser), filters, CSV export
and import of the 0.17 journal. Listens to `trade.closed`. Needs `20261224100000_journal__trades.sql`.
