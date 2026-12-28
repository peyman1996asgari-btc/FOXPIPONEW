# articles: database

SQL: `20261224103000_articles__init.sql` (table, first article, module row), `20261227100000_content__home_social_settings.sql`
(permissions, pictures, visitors, likes, comments) and `20261227101000_content__six_articles.sql` (six articles).

## articles

Two languages per article (`title_*`, `summary_*`, `body_*`), a unique `slug`, `published` (off = archived),
`image_path` (uploaded picture in bucket `content`). Visitors and signed-in people read published rows while the module
is open; only `can_manage('articles')` writes. The body is plain text and never rendered as HTML.

## articles_likes, articles_comments, articles_reports

No direct access. Functions: `articles_stats`, `articles_toggle_like`, `articles_comment_list`,
`articles_comment_add` (limits: 20 s apart, 30 a day; links or rude words wait for approval),
`articles_comment_delete`, `articles_comment_report` (two reports hide), `articles_comment_queue`,
`articles_comment_approve`.
