import { useTranslation } from 'react-i18next';
import { IconButton } from '@/shared/ui';
import { usePreferences } from './providers';

/** Language and theme buttons. Shells receive them as a slot (the "topbar.end" slot of M2/M3). */
export function PreferenceControls() {
  const { t } = useTranslation('common');
  const { theme, locale, setTheme, setLocale } = usePreferences();
  const toEnglish = locale === 'fa';
  return (
    <>
      <IconButton
        label={toEnglish ? t('language.toEn') : t('language.toFa')}
        text={toEnglish ? t('language.codeEn') : t('language.codeFa')}
        lang={toEnglish ? 'en' : 'fa'}
        onClick={() => setLocale(toEnglish ? 'en' : 'fa')}
      />
      <IconButton
        label={theme === 'dark' ? t('theme.toLight') : t('theme.toDark')}
        icon={theme === 'dark' ? 'sun' : 'moon'}
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      />
    </>
  );
}
