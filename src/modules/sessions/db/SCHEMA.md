# sessions — database

Migration: `supabase/migrations/20261229101000_sessions__economic_calendar.sql`.

| Table | Read | Write |
|-------|------|-------|
| `econ_events` | visitors and members, while the module is enabled (hidden rows: admins only) | admins: add/delete manual rows, hide, importance, notes, figures |
| `econ_config` | everyone | admins: enabled, source, currencies, result/before minutes |

| Function | Who | What |
|----------|-----|------|
| `econ_refresh_now()` | admins (at most once a minute) | downloads the calendar now |
| `econ_refresh()` | schedule only (`pg_cron`, every 5 minutes) | downloads and stores |
| `econ_ingest(payload, feed)` | internal | stores one downloaded calendar; admin columns are never overwritten |

Needs the Supabase extensions `http` and `pg_cron`.
