import { useTranslation } from 'react-i18next';
import { BrandMark } from './BrandMark';
import styles from './Loader.module.css';

/** The brand's waiting sign: the fox inside a turning ring. Use it while a page or a request is loading. */
export function Loader({ label, inline = false }: { label?: string; inline?: boolean }) {
  const { t } = useTranslation('common');
  const text = label ?? t('states.loading');
  return (
    <div className={inline ? styles.inline : styles.loader} role="status">
      <span className={styles.stage} aria-hidden="true">
        <span className={styles.ring} />
        <span className={styles.fox}>
          <BrandMark />
        </span>
      </span>
      <span className={styles.text}>{text}</span>
    </div>
  );
}
