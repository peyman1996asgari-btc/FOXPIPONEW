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

export type IconTone = 'blue' | 'green' | 'gold' | 'coral' | 'violet' | 'cyan';
export type IconLook = 'gradient' | 'gloss' | 'glass' | 'flat';

export const toneOf = (name: IconName): IconTone => (HUES[name] ?? 'blue') as IconTone;

/** `image` is a picture the admins uploaded; it then replaces the drawn tile entirely. */
export function IconTile({
  name,
  size = 'md',
  image,
  tone,
  look = 'gradient',
}: {
  name: IconName;
  size?: 'sm' | 'md' | 'lg';
  image?: string;
  tone?: IconTone;
  look?: IconLook;
}) {
  if (image)
    return (
      <span className={cx(styles.tile, styles[size], styles.picture)} aria-hidden="true">
        <img src={image} alt="" />
      </span>
    );
  return (
    <span
      className={cx(
        styles.tile,
        styles[size],
        styles[tone ?? toneOf(name)],
        look !== 'gradient' && styles[look],
      )}
      aria-hidden="true"
    >
      <Icon name={name} size={size === 'lg' ? 28 : size === 'md' ? 24 : 18} />
    </span>
  );
}
