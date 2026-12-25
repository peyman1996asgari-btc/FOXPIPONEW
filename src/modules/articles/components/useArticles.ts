import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { useSession } from '@/core/session/store';
import { listArticles } from '../data/articles.repository';
import type { Article } from '../data/articles.repository';

export function useArticles() {
  const session = useSession();
  const userId = session.status === 'authenticated' ? session.user.id : null;
  const [state, setState] = useState<{ phase: 'loading' | 'failed' | 'ready'; articles: Article[] }>({
    phase: 'loading',
    articles: [],
  });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setState({ phase: 'loading', articles: [] });
    listArticles()
      .then((articles) => current && setState({ phase: 'ready', articles }))
      .catch((error) => {
        reportError(error, { moduleId: 'articles', code: 'ARTICLES_LIST_FAILED' });
        if (current) setState({ phase: 'failed', articles: [] });
      });
    return () => {
      current = false;
    };
  }, [userId, attempt]);
  return { ...state, reload: () => setAttempt((n) => n + 1) };
}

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
