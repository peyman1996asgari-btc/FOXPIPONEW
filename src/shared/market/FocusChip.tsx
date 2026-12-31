import { useTranslation } from 'react-i18next';
import { FOCUS_OPTIONS, saveFocus, useFocus } from './focus';
import type { MarketFocus } from './focus';
import styles from './FocusChip.module.css';

/** A small control that shows the followed market and changes it in place. */
export function FocusChip() {
  const { t } = useTranslation('common');
  const focus = useFocus();
  return (
    <label className={styles.chip}>
      <span className={styles.label}>{t('market.label')}</span>
      <select
        className={styles.select}
        value={focus}
        onChange={(e) => saveFocus(e.target.value as MarketFocus)}
      >
        {FOCUS_OPTIONS.map((f) => (
          <option key={f} value={f}>
            {t(`market.${f}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
