import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { isLocale } from '@/core/i18n/init';
import { IconButton } from '@/shared/ui';

/** Top-bar button of the public and sign-in pages that switches between Persian and English (in the app: Settings). locale.ts keeps lang, dir and the saved choice in step. */
export default function LanguageButton() {
  const { t, i18n } = useTranslation('locale');
  const { pathname } = useLocation();
  const toEnglish = !isLocale(i18n.language) || i18n.language === 'fa';
  if (/^\/(app|admin)(\/|$)/.test(pathname)) return null;
  return (
    <IconButton
      label={toEnglish ? t('toEn') : t('toFa')}
      text={toEnglish ? t('codeEn') : t('codeFa')}
      lang={toEnglish ? 'en' : 'fa'}
      onClick={() => void i18n.changeLanguage(toEnglish ? 'en' : 'fa')}
    />
  );
}
