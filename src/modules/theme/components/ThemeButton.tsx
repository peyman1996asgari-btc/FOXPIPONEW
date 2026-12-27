import { useTranslation } from 'react-i18next';
import { IconButton } from '@/shared/ui';
import { setMotion, useMotion } from '../motion';
import { allowedThemes, setTheme, useTheme } from '../theme';

/** Top-bar controls of the theme: decorative motion on or off, and dark or light (hidden when light is turned off). */
export default function ThemeButton() {
  const { t } = useTranslation('theme');
  const theme = useTheme();
  const motion = useMotion();
  const toLight = theme === 'dark';
  return (
    <>
      <IconButton
        label={motion === 'on' ? t('motionOff') : t('motionOn')}
        icon={motion === 'on' ? 'pause' : 'play'}
        onClick={() => setMotion(motion === 'on' ? 'off' : 'on')}
      />
      {allowedThemes().length < 2 ? null : (
        <IconButton
          label={toLight ? t('toLight') : t('toDark')}
          icon={toLight ? 'sun' : 'moon'}
          onClick={() => setTheme(toLight ? 'light' : 'dark')}
        />
      )}
    </>
  );
}
