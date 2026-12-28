import { useLocation, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { hasRole, useSession } from '@/core/session/store';
import { formatDateTime } from '@/shared/format/date';
import { PageLayout } from '@/shared/layout';
import { ButtonLink, EmptyState, ErrorState, Loader, cx } from '@/shared/ui';
import { coverOf } from '../components/covers';
import { Feed } from '../components/Feed';
import { Social } from '../components/Social';
import { useArticles, useLocalized } from '../components/useArticles';
import { toBlocks } from '../logic/blocks';
import styles from '../components/articles.module.css';

/** The article list and one article, both for visitors (/articles) and inside the app (/app/articles). */
export default function ArticlesPage() {
  const { slug } = useParams();
  const { t, i18n } = useTranslation('articles');
  const common = useTranslation('common').t;
  const session = useSession();
  const inApp = useLocation().pathname.startsWith('/app');
  const base = inApp ? '/app/articles' : '/articles';
  const { phase, articles, stats, reload } = useArticles();
  const localize = useLocalized();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const found = slug ? articles.find((a) => a.slug === slug) : undefined;
  const cover = found ? coverOf(found) : null;

  const actions = slug ? (
    <ButtonLink to={base} variant="ghost">
      {t('back')}
    </ButtonLink>
  ) : hasRole(session, 'admin') ? (
    <ButtonLink to="/admin/articles" variant="secondary">
      {t('manage')}
    </ButtonLink>
  ) : undefined;

  return (
    <div className={cx(!inApp && styles.publicWidth)}>
      <PageLayout title={found ? localize(found).title : t('name')} actions={actions}>
        {phase === 'loading' && !articles.length ? (
          <Loader />
        ) : phase === 'failed' && !articles.length ? (
          <ErrorState title={t('loadFailed')} retryLabel={common('actions.retry')} onRetry={reload} />
        ) : slug ? (
          found ? (
            <div className={styles.reading}>
              <article className={styles.article}>
                <p className={styles.meta}>
                  <bdi>{formatDateTime(found.created_at, lang) ?? ''}</bdi>
                </p>
                {cover ? <img className={styles.cover} src={cover} alt="" /> : null}
                {toBlocks(localize(found).body).map((b, i) =>
                  b.type === 'heading' ? (
                    <h2 key={i}>{b.text}</h2>
                  ) : b.type === 'paragraph' ? (
                    <p key={i}>{b.text}</p>
                  ) : (
                    <ul key={i}>
                      {b.items.map((item, j) => (
                        <li key={j}>{item}</li>
                      ))}
                    </ul>
                  ),
                )}
              </article>
              <Social key={found.id} articleId={found.id} stat={stats.get(found.id)} />
            </div>
          ) : (
            <EmptyState title={t('missing')} />
          )
        ) : articles.length === 0 ? (
          <EmptyState title={t('empty')} />
        ) : (
          <Feed articles={articles} stats={stats} base={base} full />
        )}
      </PageLayout>
    </div>
  );
}
