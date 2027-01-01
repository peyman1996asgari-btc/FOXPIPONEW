# Changelog

## 0.18.0.5

- Database: `20261231100000_content__site_media.sql` and `20261231101000_alerts__push.sql` (run by hand, in this order). New Edge Function `push-send` (see `docs/PUSH_SETUP.md`). Details in `docs/RELEASE_0.18.0.5.md`.
  - Home: articles only where chosen; particle background; per-tool videos; new desktop roadmap.
  - New pages open at the top. Icons, tones and social icons can be chosen or uploaded.
  - Forex-only sessions and redesigned market board; paper trades can be edited, with suggestions.
  - Quick access cubes from 0.17; contact page; welcome toast; automatic refresh.
  - Installable app and phone notifications.

## 0.18.0.4

- Database: `20261229100000_content__site_config_social.sql` and `20261229101000_sessions__economic_calendar.sql` (run by hand, in this order; the second uses the `http` and `pg_cron` extensions). New npm dependency: `simple-icons`. Details in `docs/RELEASE_0.18.0.4.md`.
  - Home: new order (banner, introduction, tools, live boards, way of working as a roadmap, articles above the footer); credit in capitals.
  - Articles move continuously and can be swiped; banners swipe on phones.
  - Social links with their own icons, chosen by the Owner. Pipo avatars from the character sheets.
  - Dashboard: open-trades board with quick close and a second confirmation; account card removed; "market now" board.
  - Forex beside crypto, with a market focus choice (default: all).
  - Sessions: five clock and four timeline designs, settings gear, clear "now" line, holiday and weekend notice, economic calendar with alerts, admin page.
  - Alerts: 15 sounds, separate choices for normal and important alerts. Password hints no longer mention a maximum.
  - Modules: `sessions` 0.4.0, `appearance` 0.2.0, `articles` 0.4.0, `account` 0.4.0, `paper-trading` 0.3.0, `calculator` 0.3.0, `prices` 0.3.0, `alerts` 0.2.0, `banners` 0.2.1.

## 0.18.0.3

- No database change and no new dependency. Details in `docs/RELEASE_0.18.0.3.md`.
  - Fix: a device clock that is ahead made the login token look expired; the client refreshed it in a loop, was rate limited and the person was signed out or refused (panel, settings, likes, comments, journal, trades).
  - Times on the site follow the web server's clock (`shared/time/clock.ts`).
  - Account moved into Settings; random fox picker; home link on the sign-in pages.
  - Home articles: newest large, at most ten others in a moving row.
  - Light theme: soft night-coloured glow under the logo. Reveal motion back to its earlier length.
  - Modules: `account` 0.3.0, `articles` 0.3.0, `sessions` 0.3.1.

## 0.18.0.2

- Database: `20261227100000_content__home_social_settings.sql` and `20261227101000_content__six_articles.sql` (run by hand, in this order), then `supabase/scripts/enable_content.sql`. No new dependency. Details in `docs/RELEASE_0.18.0.2.md`.
  - Light theme: a dark shade in the exact shape of the logo sits under it everywhere.
  - Banners and articles on the public home and the dashboard; managed by the Owner and by Admins the Owner allows. New carousel (10 s, swipe or tap, hold to pause, no arrows).
  - Articles: newest one large, the rest by likes; likes, comments, reports, moderation; six new articles.
  - New system modules `settings` and `appearance`; analog clock and time-zone picker back in sessions; fox avatars; developer credit; loading indicator and module prefetch.
  - Modules: `banners` 0.2.0, `articles` 0.2.0, `sessions` 0.3.0, `account` 0.2.0, `admin-team` 0.2.0, `theme` 0.3.0, `locale` 0.2.0, `alerts` 0.1.1, `journal` 0.4.0.

## 0.18.0.1

- Theme release, no database change and no new dependency. Brand Book v3; rules for module authors in `docs/THEME.md`.
  - New palette for dark and light (light is enabled again and is not white), moving backdrop, one border and a soft shadow per card, gradient primary buttons and selected segments, gradient icon tiles.
  - Reveal on scroll; a switch turns decorative motion off (default follows the system "reduce motion" setting). The header logomotion is unchanged.
  - Phones: floating bottom dock, always with "More"; language, theme, motion and sign-out moved from the top bar into that menu.
  - Password eye and other field controls sit beside the field, not on top of it.
  - Core: optional `compact: 'menu'` on a slot entry (backward compatible). New shared: `IconTile`, `motion/reveal.ts`, `styles/theme.css`, `version.ts`.
  - Modules: `theme` 0.2.0, `auth` 0.2.1, `locale` 0.1.1.

## 0.18.0

- M8: the tools of 0.17.4.3 rebuilt as modules, a new dashboard and public page.
  - New modules: `banners` (hero carousel), `prices` (XAU, BTC, ETH, EUR), `articles` (with admin editor).
  - Built out: `calculator` (trade lab: second entry, ladder, daily cap, live gold), `sessions` (24-hour timeline, New York warning, alerts, personal rule, education), `paper-trading` (several positions, stop and target while open, history).
  - `journal` 0.3.0: trade details, statistics, equity chart, daily loss limit, filters, CSV export, import of the 0.17 journal, records `trade.closed`.
  - Dashboard: section launcher in module colours, module widgets; public page shows the real tools and a market-day picture.
  - Contract: new event `trade.closed`. New dependency: `decimal.js`.
  - Database: `20261224100000` to `20261224104000` (run by hand, see `supabase/README.md`).
  - `docs/MODULE_MAP.md` generated from the manifests and checked in `npm run check`.
- M7: journal module (reference module for new features).
  - `/app/journal` (list), `/app/journal/new`, `/app/journal/:id` (edit, delete with confirm), `journal.latest` widget, events `journal.entry.created` and `alert.requested`.
  - Database: `20261223100000_journal__init.sql` (`journal_entries` with RLS; run by hand) and `supabase/tests/journal.test.sql`.
  - Core fix: a lost connection during a database call is now reported as NETWORK instead of UNKNOWN.
- M6: five new system modules and a real dashboard.
  - `alerts`: bell with unread count, `/app/alerts` (personal alerts + public announcements), `alerts.list` widget, announcement manager at `/admin/alerts`, alert sound (WebAudio, off by default, only after a user gesture, preview, saved in `profiles.preferences`).
  - `admin-modules`: `/admin/admin-modules` (status, bilingual message up to 280 characters, ETA, confirm dialog, audited, never shows "saved" without the server's answer).
  - `admin-team`: Owner-only page to restrict or restore Admins; a restricted Admin loses admin powers on the server (`has_role`) and in the menus.
  - `account`: profile (display name, optional first/last name), avatar (random preset, hand-picked preset, checked and re-encoded upload to a private bucket), email and verification status, password change with the one-time-code flow, dashboard greeting and summary widget.
  - `analytics`: privacy-safe site statistics (no IP, no email) for Admin/Owner, with empty states.
  - Auth: "Continue with Google" (shown only when the project enables it), Cloudflare Turnstile bot check (validated on the server by Supabase; needs owner setup).
  - Core: slots `app.root` and `account.sections`; shared Switch, Select, Badge; the disabled bell and avatar placeholders and the sample admin rows are gone.
  - Database: eight additive migrations (`20261221100000` to `20261221100700`) as SQL files to review and run by hand, plus five new pgTAP files (147 checks in total).
- M6.0: module_state is now read from Supabase (ModuleStateSync: at start, every 60 s while visible, and when the tab is shown again if older than 60 s). Feature modules wait for the first load instead of flashing "disabled"; a failed load keeps the last rows, or the manifest default.
- M5 fix: precise auth error reasons (no silent success), reference ids, console diagnostics, show/hide password, password strength hint, dark theme only (data-themes="dark").
- M5: auth module (login, register, verify-email, forgot/reset password, sign out), real session from Supabase, role guards for /app and /admin, safe `next`, core/api (supabase client, AppError), ModuleActivator, TextField, e2e with a fake Supabase.
- M4: core bootstrap migration (profiles, user_roles, module_state, audit_log, system_alerts) with RLS, closed module registration migrations, six pgTAP test files, db-tests CI job, types:gen script.
- M3: theme and locale system modules, public/boot.js (theme, language and direction before first paint), light theme can be turned off with data-themes="dark" in index.html.
- M2: core. Module registry and manifests (`defineModule`), access resolution, status pages, Event Bus, mock session and guards, three-level ErrorBoundary, routes and menus built from the registry, layer-boundary ESLint rule.
- M1: design tokens (dark and light), shared UI primitives, four shells with mock menus, RTL, `useSizeClass`, logomotion header logo (from 0.17.4.3), public home page.
- M0: project tooling.
