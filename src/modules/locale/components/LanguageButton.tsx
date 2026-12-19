import { useTranslation } from 'react-i18next';
import { isLocale } from '@/core/i18n/init';
import { IconButton } from '@/shared/ui';

/** Top-bar button that switches between Persian and English. locale.ts keeps lang, dir and the saved choice in step. */
export default function LanguageButton() {
  const { t, i18n } = useTranslation('locale');
  const toEnglish = !isLocale(i18n.language) || i18n.language === 'fa';
  return (
    <IconButton
      label={toEnglish ? t('toEn') : t('toFa')}
      text={toEnglish ? t('codeEn') : t('codeFa')}
      lang={toEnglish ? 'en' : 'fa'}
      onClick={() => void i18n.changeLanguage(toEnglish ? 'en' : 'fa')}
    />
  );
}
