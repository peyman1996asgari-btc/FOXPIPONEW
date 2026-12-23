import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSession } from '@/core/session/store';
import { Icon } from '@/shared/icons';
import iconStyles from '@/shared/ui/IconButton.module.css';
import { useAlertsState } from '../alerts.store';
import { useAlertsPolling } from '../lib/usePolling';
import styles from './alerts.module.css';

/** Top-bar bell with the unread count. Also starts the 60-second refresh of the alerts. */
export default function BellButton() {
  const { t } = useTranslation('alerts');
  const session = useSession();
  const { unread, prefs } = useAlertsState();
  useAlertsPolling();
  if (session.status !== 'authenticated') return null;
  const show = prefs.badge && unread > 0;
  const label = unread > 0 ? t('bell.withCount', { count: unread }) : t('bell.none');
  return (
    <span className={styles.bell}>
      <Link to="/app/alerts" className={iconStyles.iconButton} aria-label={label} title={label}>
        <Icon name="bell" />
      </Link>
      {show ? (
        <span className={styles.count} aria-hidden="true">
          {unread > 99 ? '99+' : unread}
        </span>
      ) : null}
    </span>
  );
}
