import { useTranslation } from 'react-i18next';
import { Segmented, WidgetCard } from '@/shared/ui';

/** The language, in Settings. */
export default function LanguageSettings() {
  const { t, i18n } = useTranslation('locale');
  return (
    <WidgetCard title={t('name')} size="md">
      <Segmented
        label={t('choose')}
        value={i18n.language === 'en' ? 'en' : 'fa'}
        options={[
          { value: 'fa', label: 'فارسی' },
          { value: 'en', label: 'English' },
        ]}
        onChange={(value) => void i18n.changeLanguage(value)}
      />
    </WidgetCard>
  );
}
