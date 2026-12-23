# جدول ماژول admin-modules

`public.module_state` (migration پایه M4). ستون‌ها: `module_id`, `status`, `message` (`{fa,en}` هر کدام ≤۲۸۰ نویسه، قید `module_state_message_shape`), `eta`, `updated_by`, `updated_at`.

- خواندن: همه (anon و authenticated) تا برنامه وضعیت را نشان دهد.
- نوشتن: فقط `update` برای `has_role('admin')` و فقط ستون‌های `status, message, eta`. هیچ policy برای insert/delete نیست؛ ردیف‌ها را migration هر ماژول می‌سازد.
- `has_role('admin')` برای Admin محدودشده (admin-team) نادرست است؛ Owner همیشه مجاز است.
- trigger ها: `module_state_stamp` (updated_at/by) و `module_state_audit` (ردیف `audit_log`).

تست‌ها: `supabase/tests/module_state.test.sql`, `module_message.test.sql`, `admin_team.test.sql`.
