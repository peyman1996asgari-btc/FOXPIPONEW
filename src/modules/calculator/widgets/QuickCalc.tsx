import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { WidgetCard } from '@/shared/ui';
import styles from '../components/calculator.module.css';

export default function QuickCalc() {
  const { t } = useTranslation('calculator');
  return (
    <WidgetCard title={t('name')} size="sm">
      <p>{t('widget.text')}</p>
      <Link className={styles.widgetLink} to="/app/calculator">
        {t('widget.open')}
      </Link>
    </WidgetCard>
  );
}
