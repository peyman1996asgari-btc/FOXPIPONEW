import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { IconButton } from '@/shared/ui';
import { allowedThemes, setTheme, useTheme } from '../theme';

/** Dark or light in the top bar of the public and sign-in pages (inside the app it lives in Settings). */
export default function ThemeButton() {
  const { t } = useTranslation('theme');
  const theme = useTheme();
  const { pathname } = useLocation();
  const toLight = theme === 'dark';
  if (allowedThemes().length < 2 || /^\/(app|admin)(\/|$)/.test(pathname)) return null;
  return (
    <IconButton
      label={toLight ? t('toLight') : t('toDark')}
      icon={toLight ? 'sun' : 'moon'}
      onClick={() => setTheme(toLight ? 'light' : 'dark')}
    />
  );
}
