import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { WidgetCard } from '@/shared/ui';
import { Clock } from '../components/Clock';
import { Timeline } from '../components/Timeline';
import { useSnapshot } from '../logic/useSnapshot';
import styles from '../components/sessions.module.css';

export default function SessionClock() {
  const { t } = useTranslation('sessions');
  const { snapshot, settings } = useSnapshot();
  return (
    <WidgetCard title={t('name')} size="lg">
      <Clock snapshot={snapshot} tz={settings.tz} />
      <Timeline snapshot={snapshot} />
      <Link className={styles.widgetLink} to="/app/sessions">
        {t('more')}
      </Link>
    </WidgetCard>
  );
}
