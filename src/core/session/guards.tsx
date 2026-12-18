import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { Role } from '@/contracts/roles';
import { ButtonLink, EmptyState, Skeleton } from '@/shared/ui';
import { hasRole, useSession } from './store';

/** Shown while the session is still loading. */
export function Splash() {
  const { t } = useTranslation('common');
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={t('states.loading')}
      style={{ padding: 'var(--space-6)' }}
    >
      <Skeleton width="40%" height="1.5em" />
    </div>
  );
}

/** The "no access" page for a signed-in person without the needed role. */
export function ForbiddenPage() {
  const { t } = useTranslation('common');
  return (
    <EmptyState
      title={t('forbidden.title')}
      description={t('forbidden.text')}
      action={
        <ButtonLink to="/" variant="secondary">
          {t('actions.backHome')}
        </ButtonLink>
      }
    />
  );
}

/** Guard order step 2 and 3: wait for the session, then check the role. */
export function RequireRole({ role, children }: { role: Role | null; children: ReactNode }) {
  const session = useSession();
  const location = useLocation();
  if (role === null) return <>{children}</>;
  if (session.status === 'loading') return <Splash />;
  if (session.status === 'anonymous') {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/auth/login?next=${next}`} replace />;
  }
  return hasRole(session, role) ? <>{children}</> : <ForbiddenPage />;
}
