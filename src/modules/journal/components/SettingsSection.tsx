import { useTranslation } from 'react-i18next';
import { TextField, WidgetCard } from '@/shared/ui';
import { useDailyLimit } from '../logic/limit';

/** The daily loss limit, in Settings (the journal warns when today's result reaches it). */
export default function SettingsSection() {
  const { t } = useTranslation('journal');
  const [limit, save] = useDailyLimit();
  return (
    <WidgetCard title={t('name')} size="md">
      <TextField
        label={t('stats.dailyLimit')}
        inputMode="decimal"
        dir="ltr"
        value={limit}
        onChange={(e) => save(e.target.value)}
      />
    </WidgetCard>
  );
}
