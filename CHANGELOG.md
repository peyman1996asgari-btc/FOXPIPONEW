# Changelog

## 0.18.0
- M5 fix: precise auth error reasons (no silent success), reference ids, console diagnostics, show/hide password, password strength hint, dark theme only (data-themes="dark").
- M5: auth module (login, register, verify-email, forgot/reset password, sign out), real session from Supabase, role guards for /app and /admin, safe `next`, core/api (supabase client, AppError), ModuleActivator, TextField, e2e with a fake Supabase.
- M4: core bootstrap migration (profiles, user_roles, module_state, audit_log, system_alerts) with RLS, closed module registration migrations, six pgTAP test files, db-tests CI job, types:gen script.
- M3: theme and locale system modules, public/boot.js (theme, language and direction before first paint), light theme can be turned off with data-themes="dark" in index.html.
- M2: core. Module registry and manifests (`defineModule`), access resolution, status pages, Event Bus, mock session and guards, three-level ErrorBoundary, routes and menus built from the registry, layer-boundary ESLint rule.
- M1: design tokens (dark and light), shared UI primitives, four shells with mock menus, RTL, `useSizeClass`, logomotion header logo (from 0.17.4.3), public home page.
- M0: project tooling.
