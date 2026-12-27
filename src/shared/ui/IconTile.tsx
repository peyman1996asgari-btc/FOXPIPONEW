import { Icon } from '@/shared/icons';
import type { IconName } from '@/shared/icons';
import { cx } from './cx';
import styles from './IconTile.module.css';

/** Each icon keeps one hue everywhere, so a new module gets its colour from the icon it declares. */
const HUES: Partial<Record<IconName, string>> = {
  calculator: 'blue',
  book: 'green',
  coins: 'gold',
  clock: 'coral',
  candles: 'violet',
  news: 'cyan',
  education: 'gold',
  home: 'violet',
  dashboard: 'blue',
  chart: 'cyan',
  users: 'green',
  megaphone: 'coral',
  image: 'violet',
  modules: 'blue',
  user: 'violet',
};

export function IconTile({ name, size = 'md' }: { name: IconName; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={cx(styles.tile, styles[size], styles[HUES[name] ?? 'blue'])} aria-hidden="true">
      <Icon name={name} size={size === 'lg' ? 28 : size === 'md' ? 24 : 18} />
    </span>
  );
}
