import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { inFocus, useFocus } from '@/shared/market/focus';
import { FocusChip } from '@/shared/market/FocusChip';
import { SYMBOLS } from '@/shared/market/quotes';
import { WidgetCard } from '@/shared/ui';
import { PriceCard } from '../components/PriceCard';
import styles from '../components/prices.module.css';

export default function PriceStrip() {
  const { t } = useTranslation('prices');
  const focus = useFocus();
  return (
    <WidgetCard title={t('name')} size="lg">
      <FocusChip />
      <div className={styles.board}>
        {SYMBOLS.filter((s) => inFocus(s, focus)).map((s) => (
          <PriceCard key={s} symbol={s} />
        ))}
      </div>
      <Link className={styles.widgetLink} to="/app/prices">
        {t('more')}
      </Link>
    </WidgetCard>
  );
}
