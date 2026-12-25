import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Skeleton, WidgetCard } from '@/shared/ui';
import { COVERS } from '../components/covers';
import { useArticles, useLocalized } from '../components/useArticles';
import styles from '../components/articles.module.css';

export default function LatestArticle() {
  const { t } = useTranslation('articles');
  const { phase, articles } = useArticles();
  const localize = useLocalized();
  const article = articles.find((a) => a.published);
  return (
    <WidgetCard title={t('latest')} size="md">
      {phase === 'loading' ? (
        <Skeleton width="80%" />
      ) : article ? (
        <>
          {COVERS[article.slug] ? <img className={styles.cover} src={COVERS[article.slug]} alt="" /> : null}
          <Link className={styles.link} to={`/app/articles/${article.slug}`}>
            {localize(article).title}
          </Link>
          <p className={styles.meta}>{localize(article).summary}</p>
        </>
      ) : (
        <p className={styles.meta}>{t(phase === 'failed' ? 'loadFailed' : 'empty')}</p>
      )}
      <Link className={styles.link} to="/app/articles">
        {t('all')}
      </Link>
    </WidgetCard>
  );
}
