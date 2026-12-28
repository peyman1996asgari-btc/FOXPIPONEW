import { useTranslation } from 'react-i18next';
import { Segmented, WidgetCard } from '@/shared/ui';
import { allowedThemes, setTheme, useTheme } from '../theme';

/** Dark or light, in Settings. */
export default function ThemeSettings() {
  const { t } = useTranslation('theme');
  const theme = useTheme();
  if (allowedThemes().length < 2) return null;
  return (
    <WidgetCard title={t('name')} size="md">
      <Segmented
        label={t('choose')}
        value={theme}
        options={[
          { value: 'dark', label: t('dark') },
          { value: 'light', label: t('light') },
        ]}
        onChange={setTheme}
      />
    </WidgetCard>
  );
}
