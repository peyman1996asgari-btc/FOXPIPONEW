import { useTranslation } from 'react-i18next';
import { PageLayout } from '@/shared/layout';
import { inFocus, useFocus } from '@/shared/market/focus';
import { FocusChip } from '@/shared/market/FocusChip';
import { SYMBOLS, refreshQuote } from '@/shared/market/quotes';
import { Button } from '@/shared/ui';
import { PriceCard } from '../components/PriceCard';
import styles from '../components/prices.module.css';

export default function PricesPage() {
  const { t } = useTranslation('prices');
  const focus = useFocus();
  const symbols = SYMBOLS.filter((s) => inFocus(s, focus));
  return (
    <PageLayout title={t('name')} width="full">
      <p>
        <FocusChip />
      </p>
      <div className={styles.board}>
        {symbols.map((s) => (
          <PriceCard key={s} symbol={s} detailed />
        ))}
      </div>
      <p>
        <Button variant="secondary" onClick={() => symbols.forEach((s) => void refreshQuote(s))}>
          {t('refresh')}
        </Button>
      </p>
      <p className={styles.note}>{t('note')}</p>
    </PageLayout>
  );
}
