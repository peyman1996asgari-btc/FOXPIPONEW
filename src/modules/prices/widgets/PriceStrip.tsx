import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { SYMBOLS } from '@/shared/market/quotes';
import { WidgetCard } from '@/shared/ui';
import { PriceCard } from '../components/PriceCard';
import styles from '../components/prices.module.css';

export default function PriceStrip() {
  const { t } = useTranslation('prices');
  return (
    <WidgetCard title={t('name')} size="lg">
      <div className={styles.board}>
        {SYMBOLS.map((s) => (
          <PriceCard key={s} symbol={s} />
        ))}
      </div>
      <Link className={styles.widgetLink} to="/app/prices">
        {t('more')}
      </Link>
    </WidgetCard>
  );
}
