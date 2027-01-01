import { useTranslation } from 'react-i18next';
import { Slot, WidgetEntry, useHomeWidgets, useMenu } from '@/core/modules';
import { iconChoice } from '@/core/site/media';
import { useSiteSettings } from '@/core/site/settings';
import type { IconName } from '@/shared/icons';
import { PageLayout, ResponsiveGrid } from '@/shared/layout';
import { CubeMenu } from '../CubeMenu';
import type { CubeItem } from '../CubeMenu';
import styles from './AppHomePage.module.css';

/** Places that are not modules of their own but belong in the quick access. */
const EXTRAS: ReadonlyArray<{ id: string; to: string; icon: IconName }> = [
  { id: 'calendar', to: '/app/sessions#calendar', icon: 'calendar' },
  { id: 'contact', to: '/app/contact', icon: 'support' },
];

/** Dashboard: the module banner slot, the spinning quick access and the modules' own widgets. Nothing is invented. */
export function AppHomePage() {
  const { t } = useTranslation('shell');
  const common = useTranslation('common').t;
  const widgets = useHomeWidgets();
  const menu = useMenu('app');
  const { config } = useSiteSettings();
  const item = (id: string, to: string, label: string, icon: IconName, note?: string): CubeItem => {
    const chosen = iconChoice(config, id);
    return { id, to, label, icon: chosen.name ?? icon, image: chosen.image, tone: config.tones[id], note };
  };
  const cubes = [
    ...menu.map((e) =>
      item(e.id, e.to, t(e.labelKey), e.icon, e.badge ? common(`status.${e.badge}`) : undefined),
    ),
    ...EXTRAS.map((e) => item(e.id, e.to, t(`app.home.extra.${e.id}`), e.icon)),
  ];
  return (
    <PageLayout title={t('app.home.title')} width="full">
      <div className={styles.stack}>
        <Slot id="home.top" />
        <Slot id="home.priority" />
        <Slot id="home.board" />
        <section className={styles.launcher} aria-labelledby="home-sections">
          <h2 id="home-sections" className={styles.heading}>
            {t('app.home.quickTitle')}
          </h2>
          <CubeMenu items={cubes} options={config.quick} />
        </section>
        <ResponsiveGrid>
          {widgets.map((entry) => (
            <WidgetEntry key={entry.key} entry={entry} />
          ))}
        </ResponsiveGrid>
      </div>
    </PageLayout>
  );
}
