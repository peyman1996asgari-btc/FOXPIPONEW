# admin-team 0.1.0

## این ماژول چه می‌کند

ماژول سیستمی فقط‌برای‌Owner در `/admin/admin-team`: فهرست Adminها (ایمیل ماسک‌شده) و محدود/آزاد کردن هر Admin. Admin محدودشده حساب را نگه می‌دارد ولی در سرور (`has_role`) و در منوها دیگر Admin نیست. Owner را نمی‌توان محدود کرد.

## امنیت

- نوشتن فقط با RPC `admin_team_set_restricted` که نقش Owner را در سرور بررسی می‌کند؛ جدول `admin_team_restrictions` برای کلاینت فقط‌خواندنی است (ردیف خود فرد یا Owner).
- هر تغییر با trigger در `audit_log` ثبت می‌شود.
- ساختن Owner/Admin فقط در SQL Editor است؛ این ماژول نقش نمی‌دهد.
- ماژول auth در `loadRoles` همین جدول را می‌خواند تا منوی Admin محدودشده پنهان شود.

## تست

`src/modules/admin-team/tests` و `supabase/tests/admin_team.test.sql` (۱۸ بررسی).

## تاریخچه

- 0.1.0: نسخهٔ اول (M6).
- 0.2.0 (انتشار 0.18.0.2): کلیدهای اجازهٔ مدیریت بنر و مقاله برای هر ادمین.
