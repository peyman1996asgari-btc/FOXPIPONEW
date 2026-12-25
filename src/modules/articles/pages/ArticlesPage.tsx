import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { hasRole, useSession } from '@/core/session/store';
import { formatDateTime } from '@/shared/format/date';
import { PageLayout } from '@/shared/layout';
import { ButtonLink, EmptyState, ErrorState, Skeleton } from '@/shared/ui';
import { COVERS } from '../components/covers';
import { useArticles, useLocalized } from '../components/useArticles';
import { toBlocks } from '../logic/blocks';
import styles from '../components/articles.module.css';

/** /app/articles (the archive) and /app/articles/:slug (one article). */
export default function ArticlesPage() {
  const { slug } = useParams();
  const { t, i18n } = useTranslation('articles');
  const common = useTranslation('common').t;
  const session = useSession();
  const { phase, articles, reload } = useArticles();
  const localize = useLocalized();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const found = slug ? articles.find((a) => a.slug === slug) : undefined;
  const date = (iso: string) => <bdi>{formatDateTime(iso, lang) ?? ''}</bdi>;

  const actions = slug ? (
    <ButtonLink to="/app/articles" variant="ghost">
      {t('back')}
    </ButtonLink>
  ) : hasRole(session, 'admin') ? (
    <ButtonLink to="/admin/articles" variant="secondary">
      {t('manage')}
    </ButtonLink>
  ) : undefined;

  return (
    <PageLayout title={found ? localize(found).title : t('name')} actions={actions}>
      {phase === 'loading' ? (
        <Skeleton height="200px" />
      ) : phase === 'failed' ? (
        <ErrorState title={t('loadFailed')} retryLabel={common('actions.retry')} onRetry={reload} />
      ) : slug ? (
        found ? (
          <article className={styles.article}>
            <p className={styles.meta}>{date(found.created_at)}</p>
            {COVERS[found.slug] ? <img className={styles.cover} src={COVERS[found.slug]} alt="" /> : null}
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
        ) : (
          <EmptyState title={t('missing')} />
        )
      ) : articles.length === 0 ? (
        <EmptyState title={t('empty')} />
      ) : (
        <ul className={styles.cards}>
          {articles.map((a) => (
            <li key={a.id} className={styles.card}>
              {COVERS[a.slug] ? <img className={styles.cover} src={COVERS[a.slug]} alt="" /> : null}
              <div className={styles.cardBody}>
                <h2>
                  <Link className={styles.link} to={`/app/articles/${a.slug}`}>
                    {localize(a).title}
                  </Link>
                </h2>
                <p>{localize(a).summary}</p>
                <p className={styles.meta}>
                  {date(a.created_at)}
                  {a.published ? '' : ` (${t('draft')})`}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageLayout>
  );
}
