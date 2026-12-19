import { useTranslation } from 'react-i18next';
import { IconButton } from '@/shared/ui';
import { allowedThemes, setTheme, useTheme } from '../theme';

/** Top-bar button that switches between dark and light. Hidden when the light theme is turned off. */
export default function ThemeButton() {
  const { t } = useTranslation('theme');
  const theme = useTheme();
  if (allowedThemes().length < 2) return null;
  const toLight = theme === 'dark';
  return (
    <IconButton
      label={toLight ? t('toLight') : t('toDark')}
      icon={toLight ? 'sun' : 'moon'}
      onClick={() => setTheme(toLight ? 'light' : 'dark')}
    />
  );
}
