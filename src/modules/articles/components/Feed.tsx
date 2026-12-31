import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/shared/format/date';
import { Icon } from '@/shared/icons';
import type { Article, ArticleStat } from '../data/articles.repository';
import { buildFeed, buildHomeFeed } from '../logic/feed';
import { ArticleRail } from './ArticleRail';
import { coverOf } from './covers';
import { useLocalized } from './useArticles';
import styles from './articles.module.css';

/** The newest article large and the others small beneath it, with no empty cells at any width. */
export function Feed({
  articles,
  stats,
  base,
  full = false,
}: {
  articles: Article[];
  stats: Map<string, ArticleStat>;
  /** Where one article opens: '/articles' or '/app/articles'. */
  base: string;
  /** The archive page shows everything in a grid; the home pages show a moving row of at most ten. */
  full?: boolean;
}) {
  const { t, i18n } = useTranslation('articles');
  const localize = useLocalized();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const likes = new Map([...stats].map(([id, s]) => [id, s.likes]));
  const all = buildFeed(articles, likes);
  const home = buildHomeFeed(articles, likes);
  const featured = full ? all.featured : home.featured;
  if (!featured) return null;

  const meta = (a: Article) => (
    <p className={styles.meta}>
      <bdi>{formatDateTime(a.created_at, lang) ?? ''}</bdi>
      <span className={styles.count} aria-label={t('likes', { count: stats.get(a.id)?.likes ?? 0 })}>
        <span aria-hidden="true">♥ {stats.get(a.id)?.likes ?? 0}</span>
      </span>
      <span
        className={styles.count}
        aria-label={t('commentCount', { count: stats.get(a.id)?.comments ?? 0 })}
      >
        <Icon name="megaphone" />
        <span aria-hidden="true">{stats.get(a.id)?.comments ?? 0}</span>
      </span>
      {a.published ? null : <span>({t('draft')})</span>}
    </p>
  );

  const card = (a: Article, big: boolean, copy = 0, repeat = false) => {
    const cover = coverOf(a);
    const text = localize(a);
    return (
      <li
        key={`${copy}:${a.id}`}
        className={big ? styles.featured : styles.card}
        aria-hidden={repeat || undefined}
        data-repeat={repeat || undefined}
      >
        {cover ? <img className={styles.cover} src={cover} alt="" loading={big ? 'eager' : 'lazy'} /> : null}
        <div className={styles.cardBody}>
          <h3>
            <Link className={styles.link} to={`${base}/${a.slug}`} tabIndex={repeat ? -1 : undefined}>
              {text.title}
            </Link>
          </h3>
          <p className={styles.summary}>{text.summary}</p>
          {meta(a)}
        </div>
      </li>
    );
  };

  if (full)
    return (
      <ul className={styles.feed}>
        {card(featured, true)}
        {[...all.small, ...all.older].map((a) => card(a, false))}
      </ul>
    );
  return (
    <div className={styles.homeFeed}>
      <ul className={styles.feed}>{card(featured, true)}</ul>
      {home.rail.length ? (
        <ArticleRail
          label={t('more')}
          count={home.rail.length}
          renderSet={(copy, repeat) => home.rail.map((a) => card(a, false, copy, repeat))}
        />
      ) : null}
    </div>
  );
}
