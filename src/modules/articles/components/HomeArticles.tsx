import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSiteSettings } from '@/core/site/settings';
import type { ArticlePlace } from '@/core/site/config';
import { ButtonLink, Loader } from '@/shared/ui';
import { Feed } from './Feed';
import { useArticles } from './useArticles';
import styles from './articles.module.css';

/** Which place this address is. Null inside the articles section itself: the list is not repeated there. */
export function placeOf(pathname: string): ArticlePlace | null {
  if (/^(\/app)?\/articles(\/|$)/.test(pathname)) return null;
  if (pathname === '/') return 'home';
  if (/^\/app\/?$/.test(pathname)) return 'dashboard';
  return /^\/app\//.test(pathname) ? 'app' : 'public';
}

/** The row of articles, on the pages the admins chose (by default the two home pages). */
export default function HomeArticles() {
  const { pathname } = useLocation();
  const { config } = useSiteSettings();
  const place = placeOf(pathname);
  if (!place || !config.articlesOn.includes(place)) return null;
  return <Row inApp={pathname.startsWith('/app')} />;
}

function Row({ inApp }: { inApp: boolean }) {
  const { t } = useTranslation('articles');
  const { phase, articles, stats } = useArticles();
  const base = inApp ? '/app/articles' : '/articles';
  const published = articles.filter((a) => a.published);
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
