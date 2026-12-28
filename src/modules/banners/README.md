# banners 0.2.0

The banners of the public home page (slot `public.top`) and of the dashboard (slot `home.top`), and their editor at
`/admin/banners`. Each banner says who sees it: visitors, signed-in people or both. It turns every 10 seconds; a tap,
click, swipe or drag moves it and pressing holds it. There are deliberately no arrows or dots.

Managing needs the Owner, or an admin the Owner allowed (team page). Archived banners are invisible to everyone else.
Table `banners` and uploaded pictures: see `db/SCHEMA.md`.

## History

- 0.2.0 (release 0.18.0.2): stored in the database, public home, admin editor, new carousel.
- 0.1.0: three fixed banners on the dashboard.
