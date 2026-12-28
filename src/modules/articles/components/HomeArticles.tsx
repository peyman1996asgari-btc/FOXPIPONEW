import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ButtonLink, Loader, cx } from '@/shared/ui';
import { Feed } from './Feed';
import { useArticles } from './useArticles';
import styles from './articles.module.css';

/** The articles on the public home page and on the dashboard. Renders nothing when there is none to show. */
export default function HomeArticles() {
  const { t } = useTranslation('articles');
  const inApp = useLocation().pathname.startsWith('/app');
  const { phase, articles, stats } = useArticles();
  const base = inApp ? '/app/articles' : '/articles';
  const published = articles.filter((a) => a.published);
  if (phase === 'loading' && !published.length) return <Loader />;
  if (!published.length) return null;
  return (
    <section className={cx(styles.home, !inApp && styles.publicWidth)} aria-labelledby="home-articles">
      <div className={styles.homeHead}>
        <h2 id="home-articles">{t('homeTitle')}</h2>
        <ButtonLink to={base} variant="ghost">
          {t('all')}
        </ButtonLink>
      </div>
      <Feed articles={published} stats={stats} base={base} />
    </section>
  );
}
