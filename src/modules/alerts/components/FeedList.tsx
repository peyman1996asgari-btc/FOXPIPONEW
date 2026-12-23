import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/shared/format/date';
import { Badge, Button } from '@/shared/ui';
import type { BadgeTone } from '@/shared/ui';
import type { Severity } from '../data/alerts.schemas';
import type { FeedItem } from '../lib/feed';
import { useFeedText } from '../lib/useFeedText';
import styles from './alerts.module.css';

const TONE: Record<Severity, BadgeTone> = { info: 'info', warning: 'warning', critical: 'danger' };

export interface FeedListProps {
  items: FeedItem[];
  onMarkRead?: (item: FeedItem) => void;
  busyKey?: string | null;
}

/** The list of alerts and announcements. Text is always rendered as plain text. */
export function FeedList({ items, onMarkRead, busyKey }: FeedListProps) {
  const { t, i18n } = useTranslation('alerts');
  const text = useFeedText();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  return (
    <ul className={styles.list}>
      {items.map((item) => {
        const w = text(item);
        return (
          <li key={item.key} className={`${styles.item} ${item.read ? '' : styles.unread}`}>
            <div className={styles.head}>
              <Badge tone={TONE[item.severity]}>{t(`severity.${item.severity}`)}</Badge>
              <Badge>{t(`kind.${item.kind}`)}</Badge>
              {item.read ? null : <Badge tone="info">{t('unread')}</Badge>}
            </div>
            <p className={styles.title}>{w.title}</p>
            {w.body ? <p className={styles.body}>{w.body}</p> : null}
            <div className={styles.meta}>
              <span dir="ltr">{formatDateTime(item.createdAt, lang) ?? ''}</span>
              {onMarkRead && !item.read ? (
                <Button
                  variant="ghost"
                  loading={busyKey === item.key}
                  onClick={() => onMarkRead(item)}
                >
                  {t('markRead')}
                </Button>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
