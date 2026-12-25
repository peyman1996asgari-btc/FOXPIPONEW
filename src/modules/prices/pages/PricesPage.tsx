import { useTranslation } from 'react-i18next';
import { PageLayout } from '@/shared/layout';
import { SYMBOLS, refreshQuote } from '@/shared/market/quotes';
import { Button } from '@/shared/ui';
import { PriceCard } from '../components/PriceCard';
import styles from '../components/prices.module.css';

export default function PricesPage() {
  const { t } = useTranslation('prices');
  return (
    <PageLayout title={t('name')} width="full">
      <div className={styles.board}>
        {SYMBOLS.map((s) => (
          <PriceCard key={s} symbol={s} detailed />
        ))}
      </div>
      <p>
        <Button variant="secondary" onClick={() => SYMBOLS.forEach((s) => void refreshQuote(s))}>
          {t('refresh')}
        </Button>
      </p>
      <p className={styles.note}>{t('note')}</p>
    </PageLayout>
  );
}
