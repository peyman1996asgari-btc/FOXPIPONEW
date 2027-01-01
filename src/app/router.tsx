import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { ErrorBoundary } from '@/core/errors/ErrorBoundary';
import { RequireRole } from '@/core/session/guards';
import { ModuleRouteElement, flattenRoutes, useRegistry } from '@/core/modules';
import type { FlatRoute, ShellId } from '@/core/modules';
import { ErrorState } from '@/shared/ui';
import { useTranslation } from 'react-i18next';
import { AdminShell } from '@/shells/admin/AdminShell';
import { AdminComingSoonPage } from '@/shells/admin/pages/AdminComingSoonPage';
import { AdminHomePage } from '@/shells/admin/pages/AdminHomePage';
import { AppShell } from '@/shells/app/AppShell';
import { AppComingSoonPage } from '@/shells/app/pages/AppComingSoonPage';
import { AppHomePage } from '@/shells/app/pages/AppHomePage';
import { ContactPage } from '@/shells/app/pages/ContactPage';
import { AuthShell } from '@/shells/auth/AuthShell';
import { PublicShell } from '@/shells/public/PublicShell';
import { HomePage } from '@/shells/public/pages/HomePage';
import { NotFoundPage } from '@/shells/public/pages/NotFoundPage';

/** Shell-level error isolation: a crash inside a shell page never removes the frame (architecture 16). */
function ShellBoundary({ children }: { children: ReactNode }) {
  const { t } = useTranslation('common');
  return (
    <ErrorBoundary
      scope="shell"
      fallback={(reset) => (
        <ErrorState title={t('states.errorTitle')} retryLabel={t('actions.retry')} onRetry={reset} />
      )}
    >
      {children}
    </ErrorBoundary>
  );
}

const routesOf = (all: FlatRoute[], shell: ShellId) => all.filter((r) => r.route.shell === shell);

function moduleRoutes(all: FlatRoute[], shell: ShellId) {
  return routesOf(all, shell).map(({ module, route, url, relativePath }) => (
    <Route
      key={url}
      path={relativePath || undefined}
      index={relativePath === ''}
      element={<ModuleRouteElement module={module} route={route} />}
    />
  ));
}

/** Routes of the four shells. Module pages come from the module registry (architecture 8.2); the shell pages stay with the shells. */
export function AppRoutes() {
  const registry = useRegistry();
  const all = flattenRoutes(registry);
  return (
    <Routes>
      <Route element={<PublicShell />}>
        <Route index element={<HomePage />} />
        {moduleRoutes(all, 'public')}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="auth" element={<AuthShell />}>
        {moduleRoutes(all, 'auth')}
        <Route index element={<Navigate to="login" replace />} />
        <Route path="*" element={<Navigate to="/auth/login" replace />} />
      </Route>
      <Route
        path="app"
        element={
          <RequireRole role="user">
            <AppShell />
          </RequireRole>
        }
      >
        <Route
          index
          element={
            <ShellBoundary>
              <AppHomePage />
            </ShellBoundary>
          }
        />
        <Route
          path="contact"
          element={
            <ShellBoundary>
              <ContactPage />
            </ShellBoundary>
          }
        />
        {moduleRoutes(all, 'app')}
        <Route path="*" element={<AppComingSoonPage />} />
      </Route>
      <Route
        path="admin"
        element={
          <RequireRole role="admin">
            <AdminShell />
          </RequireRole>
        }
      >
        <Route
          index
          element={
            <ShellBoundary>
              <AdminHomePage />
            </ShellBoundary>
          }
        />
        {moduleRoutes(all, 'admin')}
        <Route path="*" element={<AdminComingSoonPage />} />
      </Route>
    </Routes>
  );
}
