import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ButtonLink, Loader } from '@/shared/ui';
import { Feed } from './Feed';
import { useArticles } from './useArticles';
import styles from './articles.module.css';

/** The articles on the public home page and on the dashboard. Renders nothing when there is none to show. */
export default function HomeArticles() {
  const { t } = useTranslation('articles');
  const { pathname } = useLocation();
  const inApp = pathname.startsWith('/app');
  // Not repeated under the archive or an article itself.
  const onArticles = /^(\/app)?\/articles(\/|$)/.test(pathname);
  const { phase, articles, stats } = useArticles();
  const base = inApp ? '/app/articles' : '/articles';
  const published = articles.filter((a) => a.published);
  if (onArticles) return null;
  if (phase === 'loading' && !published.length) return <Loader />;
  if (!published.length) return null;
  return (
    <section className={styles.home} aria-labelledby="home-articles">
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
