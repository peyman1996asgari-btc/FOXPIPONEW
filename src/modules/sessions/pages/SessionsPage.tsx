import { useTranslation } from 'react-i18next';
import { useFocus } from '@/shared/market/focus';
import { Panel } from '@/shared/ui';
import { PageLayout } from '@/shared/layout';
import { ClassicCards } from '../components/ClassicCards';
import { EconomicCalendar } from '../components/EconomicCalendar';
import { SessionView } from '../components/SessionView';
import { EDUCATION } from '../logic/education';
import { useSnapshot } from '../logic/useSnapshot';
import styles from '../components/sessions.module.css';

export default function SessionsPage() {
  const { t } = useTranslation('sessions');
  const { snapshot, settings } = useSnapshot();
  const { tz } = settings;
  const focus = useFocus();
  const groups = [...new Set(EDUCATION.map((e) => e.group))];

  return (
    <PageLayout title={t('title')}>
      <div className={styles.page}>
        <p className={styles.muted}>{t('subtitle')}</p>
        <Panel tone="sessions">
          <SessionView snapshot={snapshot} tz={tz} />
        </Panel>

        {snapshot.overlap ? (
          <p>{t(`overlapText.${snapshot.overlap.londonNewYork ? 'ldnny' : 'other'}.${focus}`)}</p>
        ) : null}
        <ClassicCards snapshot={snapshot} tz={tz} focus={focus} />

        <Panel tone="education" title={t('learn')}>
          {groups.map((group) => (
            <details key={group}>
              <summary>{t(`edu.groups.${group}`)}</summary>
              <ul>
                {EDUCATION.filter((e) => e.group === group).map((e) => (
                  <li key={e.id}>
                    {t(`edu.items.${e.id}`)}
                    {e.estimate ? ` (${t('estimate')})` : ''}
                  </li>
                ))}
              </ul>
            </details>
          ))}
          <p className={styles.muted}>{t('edu.disclaimer')}</p>
        </Panel>

        <EconomicCalendar now={snapshot.now} tz={tz} />
      </div>
    </PageLayout>
  );
}
