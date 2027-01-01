import { startPwa } from '@/shared/pwa/install';
import { autoRefresh } from '@/shared/time/autoRefresh';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startReveal } from '@/shared/motion/reveal';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';
import '@fontsource/exo-2/700.css';
import '@fontsource/exo-2/800.css';
import '@/shared/styles/tokens.css';
import '@/shared/styles/themes/dark.css';
import '@/shared/styles/themes/light.css';
import '@/shared/styles/typography.css';
import '@/shared/styles/base.css';
import '@/shared/styles/theme.css';
import { startClockSync } from '@/shared/time/clock';
import { createI18n } from '@/core/i18n/init';
import { applySiteSettings, refreshSiteSettings } from '@/core/site/settings';
import { App } from './App';
import { AppProviders } from './providers';
import { bindLocale, readStoredLocale } from '@/modules/locale/locale';
import { initTheme } from '@/modules/theme/theme';
import { appResources } from './resources';

// public/boot.js already set theme, language and direction before the first paint; this makes React agree with it.
initTheme();
const i18n = createI18n(readStoredLocale(), appResources);
bindLocale(i18n);

startReveal();
// All times on the site follow the internet clock, not the device clock.
startClockSync();
// The admins' choice of motion and clock: the last known one at once, then the current one.
applySiteSettings();
void refreshSiteSettings();
startPwa();
autoRefresh(() => void refreshSiteSettings(), 60_000);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders i18n={i18n}>
      <App />
    </AppProviders>
  </StrictMode>,
);
