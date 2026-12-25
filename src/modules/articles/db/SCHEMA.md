# articles: database

SQL: `supabase/migrations/20261224103000_articles__init.sql` (table, policies, first article, module row disabled).

## articles

Two languages per article (`title_*`, `summary_*`, `body_*`), a unique `slug`, `published`. Admins (`has_role('admin')`)
write; signed-in people read published rows while the module is open. Anonymous visitors have no access.
The body is plain text; the app renders headings and bullets itself and never as HTML.
