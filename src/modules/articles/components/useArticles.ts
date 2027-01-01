import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { useSession } from '@/core/session/store';
import { autoRefresh } from '@/shared/time/autoRefresh';
import { listArticles, listStats } from '../data/articles.repository';
import type { Article, ArticleStat } from '../data/articles.repository';

interface Data {
  articles: Article[];
  stats: Map<string, ArticleStat>;
}
const EMPTY: Data = { articles: [], stats: new Map() };
// The last answer per person, so returning to a page shows the list at once while it is read again.
const cache = new Map<string, Data>();

export function useArticles() {
  const session = useSession();
  const key = session.status === 'authenticated' ? session.user.id : 'guest';
  const [state, setState] = useState<{ key: string; phase: 'loading' | 'failed' | 'ready' } & Data>(() => ({
    key,
    phase: cache.has(key) ? 'ready' : 'loading',
    ...(cache.get(key) ?? EMPTY),
  }));
  const [attempt, setAttempt] = useState(0);
  useEffect(() => autoRefresh(() => setAttempt((n) => n + 1), 60_000), []);
  useEffect(() => {
    if (session.status === 'loading') return;
    let current = true;
    Promise.all([
      listArticles(),
      // Without the counts the articles are still readable.
      listStats().catch((error) => {
        reportError(error, { moduleId: 'articles', code: 'ARTICLES_STATS_FAILED' });
        return [] as ArticleStat[];
      }),
    ])
      .then(([articles, stats]) => {
        const data = { articles, stats: new Map(stats.map((s) => [s.article_id, s])) };
        cache.set(key, data);
        if (current) setState({ key, phase: 'ready', ...data });
      })
      .catch((error) => {
        reportError(error, { moduleId: 'articles', code: 'ARTICLES_LIST_FAILED' });
        if (current) setState({ key, phase: 'failed', ...(cache.get(key) ?? EMPTY) });
      });
    return () => {
      current = false;
    };
  }, [key, session.status, attempt]);
  const fresh = state.key === key ? state : { key, phase: 'loading' as const, ...(cache.get(key) ?? EMPTY) };
  return { ...fresh, reload: () => setAttempt((n) => n + 1) };
}

export const forgetArticles = (): void => cache.clear();

/** The article's texts in the current language. */
export function useLocalized() {
  const lang = useTranslation().i18n.language === 'en' ? 'en' : 'fa';
  return (a: Article) => ({
    lang: lang as 'fa' | 'en',
    title: a[`title_${lang}`],
    summary: a[`summary_${lang}`],
    body: a[`body_${lang}`],
  });
}
