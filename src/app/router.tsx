import { Route, Routes } from 'react-router';
import { AdminShell } from '@/shells/admin/AdminShell';
import { AdminComingSoonPage } from '@/shells/admin/pages/AdminComingSoonPage';
import { AdminHomePage } from '@/shells/admin/pages/AdminHomePage';
import { AppShell } from '@/shells/app/AppShell';
import { AppComingSoonPage } from '@/shells/app/pages/AppComingSoonPage';
import { AppHomePage } from '@/shells/app/pages/AppHomePage';
import { AuthShell } from '@/shells/auth/AuthShell';
import { AuthPlaceholderPage } from '@/shells/auth/pages/AuthPlaceholderPage';
import { PublicShell } from '@/shells/public/PublicShell';
import { HomePage } from '@/shells/public/pages/HomePage';
import { NotFoundPage } from '@/shells/public/pages/NotFoundPage';
import { PreferenceControls } from './PreferenceControls';

/** Routes of the four shells. In M2 they are built from the module registry. */
export function AppRoutes() {
  const controls = <PreferenceControls />;
  return (
    <Routes>
      <Route element={<PublicShell controls={controls} />}>
        <Route index element={<HomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="auth" element={<AuthShell controls={controls} />}>
        <Route index element={<AuthPlaceholderPage />} />
        <Route path="*" element={<AuthPlaceholderPage />} />
      </Route>
      <Route path="app" element={<AppShell controls={controls} />}>
        <Route index element={<AppHomePage />} />
        <Route path="*" element={<AppComingSoonPage />} />
      </Route>
      <Route path="admin" element={<AdminShell controls={controls} />}>
        <Route index element={<AdminHomePage />} />
        <Route path="*" element={<AdminComingSoonPage />} />
      </Route>
    </Routes>
  );
}
