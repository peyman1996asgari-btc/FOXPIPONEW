# جدول‌های ماژول analytics

ماژول هیچ جدولی را مستقیم نمی‌خواند؛ فقط سه RPC (migration `20261221100700_analytics__page_views.sql`).

| جدول                    | ستون‌ها                              | دسترسی                                         |
| ----------------------- | ------------------------------------ | ---------------------------------------------- |
| `analytics_page_views`  | `id, visitor_id uuid, path text, at` | RLS روشن، بدون policy، همهٔ privilegeها برداشته |
| `analytics_sign_ins`    | `user_id, signed_in_at` (کلید یکتا)  | همان                                           |
| `analytics_active_days` | `user_id, day` (کلید یکتا)           | همان                                           |

توابع: `analytics_track_view(p_path, p_visitor)`، `analytics_note_session()`، `analytics_summary(p_range_days, p_bucket)` (فقط `has_role('admin')`).
هیچ IP، ایمیل یا user agent ذخیره نمی‌شود.
