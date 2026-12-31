# articles 0.2.0

Articles in Persian and English, readable by visitors (`/articles`, `/articles/:slug`) and inside the app
(`/app/articles`), shown on both home pages (slots `public.bottom`, `app.bottom`): the newest large, then small cards
(six newest, six most liked). Signed-in people like and comment. Editor and held comments: `/admin/articles`.

Managing needs the Owner, or an admin the Owner allowed (team page). Tables and functions: see `db/SCHEMA.md`.

## History

- 0.2.0 (release 0.18.0.2): public pages, home feed, likes, comments, moderation, uploaded pictures. The widget
  `articles.latest` was replaced by the home feed.
- 0.1.0: archive, one article and editor.
