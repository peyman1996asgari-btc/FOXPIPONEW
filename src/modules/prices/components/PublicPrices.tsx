import { useTranslation } from 'react-i18next';
import { useSiteSettings } from '@/core/site/settings';
import { inFocus, useFocus } from '@/shared/market/focus';
import { FocusChip } from '@/shared/market/FocusChip';
import { SYMBOLS } from '@/shared/market/quotes';
import { PriceCard } from './PriceCard';
import styles from './prices.module.css';

function Board() {
  const { t } = useTranslation('prices');
  const focus = useFocus();
  return (
    <section aria-label={t('name')} className={styles.publicBoard}>
      <div className={styles.publicHead}>
        <h2>{t('name')}</h2>
        <FocusChip />
      </div>
      <div className={styles.board}>
        {SYMBOLS.filter((s) => inFocus(s, focus)).map((s) => (
          <PriceCard key={s} symbol={s} />
        ))}
      </div>
    </section>
  );
}

/** Prices on the public home page, only while the admins switch this board on (quotes are not polled otherwise). */
export default function PublicPrices() {
  const { config } = useSiteSettings();
  return config.boards.prices ? <Board /> : null;
}
