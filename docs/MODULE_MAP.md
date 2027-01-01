# Module map (generated from the manifests)

Modules never import each other. They meet only through the shell, `core`, `shared` and the events of
`src/contracts/events.ts`.

| Module | Kind | Version | Pages | Widgets | Tables | Sends | Receives |
| --- | --- | --- | --- | --- | --- | --- | --- |
| articles | feature | 0.5.0 | /articles, /articles/:slug, /app/articles, /app/articles/:slug, /admin/articles | - | articles | - | - |
| banners | feature | 0.3.0 | /admin/banners | - | banners | - | - |
| calculator | feature | 0.3.0 | /app/calculator | calculator.quick | - | - | - |
| journal | feature | 0.4.0 | /app/journal, /app/journal/new, /app/journal/:id | journal.latest | journal_entries | journal.entry.created, alert.requested | trade.closed |
| paper-trading | feature | 0.4.0 | /app/paper-trading | - | paper_trades | trade.closed | session.changed |
| prices | feature | 0.3.0 | /app/prices | prices.board | - | - | - |
| sessions | feature | 0.5.0 | /app/sessions, /admin/sessions | sessions.clock | econ_config, econ_events | alert.requested | - |
| account | system | 0.5.0 | /app/account | - | profiles | - | session.changed |
| admin-modules | system | 0.1.0 | /admin/admin-modules | - | module_state | - | - |
| admin-team | system | 0.2.0 | /admin/admin-team | - | admin_team_permissions | - | - |
| alerts | system | 0.3.0 | /app/alerts, /admin/alerts | alerts.list | system_alerts, alerts_announcements, alerts_announcement_reads, profiles, push_settings, push_subscriptions | - | alert.requested, session.changed |
| analytics | system | 0.1.0 | /admin/analytics | - | - | - | - |
| appearance | system | 0.3.0 | /admin/appearance | - | site_settings, site_social | - | - |
| auth | system | 0.2.1 | /auth/login, /auth/register, /auth/verify-email, /auth/forgot-password, /auth/reset-password | - | user_roles, admin_team_restrictions | - | - |
| locale | system | 0.2.0 | - | - | - | - | - |
| settings | system | 0.1.0 | /app/settings | - | - | - | - |
| theme | system | 0.3.0 | - | - | - | - | - |
