import { useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';
import { PageLayout } from '@/shared/layout';
import {
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  Notice,
  Panel,
  Skeleton,
  Switch,
  TextArea,
  TextField,
} from '@/shared/ui';
import { useArticles, useLocalized } from '../components/useArticles';
import { articleInputSchema, deleteArticle, saveArticle } from '../data/articles.repository';
import type { Article, ArticleInput } from '../data/articles.repository';
import styles from '../components/articles.module.css';

const NEW: ArticleInput = {
  slug: '',
  title_fa: '',
  summary_fa: '',
  body_fa: '',
  title_en: '',
  summary_en: '',
  body_en: '',
  published: false,
};

/** /admin/articles: write, publish and delete. */
export default function ArticlesAdminPage() {
  const { t } = useTranslation('articles');
  const common = useTranslation('common').t;
  const { phase, articles, reload } = useArticles();
  const localize = useLocalized();
  const [editing, setEditing] = useState<{ id: string | null; input: ArticleInput } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [removing, setRemoving] = useState<Article | null>(null);
  const [busy, setBusy] = useState(false);

  const start = (article: Article | null) => {
    setErrors({});
    setMessage(null);
    setEditing({ id: article?.id ?? null, input: article ? articleInputSchema.parse(article) : NEW });
  };
  const change = (patch: Partial<ArticleInput>) =>
    setEditing((e) => e && { ...e, input: { ...e.input, ...patch } });

  const run = async (work: () => Promise<void>, done: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await work();
      setEditing(null);
      setMessage({ tone: 'success', text: done });
      reload();
    } catch (error) {
      reportError(error, { moduleId: 'articles', code: 'ARTICLES_WRITE_FAILED' });
      setMessage({ tone: 'danger', text: common(`errors.${toAppError(error).code}`) });
    }
    setRemoving(null);
    setBusy(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!editing || busy) return;
    const parsed = articleInputSchema.safeParse(editing.input);
    if (!parsed.success) {
      setErrors(
        Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), t(`errors.${i.message}`)])),
      );
      return;
    }
    setErrors({});
    void run(() => saveArticle(editing.id, parsed.data), t('saved'));
  };

  const input = (key: 'slug' | 'title_fa' | 'summary_fa' | 'title_en' | 'summary_en', dir: 'rtl' | 'ltr') => (
    <TextField
      label={t(`fields.${key}`)}
      dir={dir}
      value={editing!.input[key]}
      error={errors[key]}
      onChange={(e) => change({ [key]: e.target.value })}
    />
  );
  const area = (key: 'body_fa' | 'body_en', dir: 'rtl' | 'ltr') => (
    <TextArea
      label={t(`fields.${key}`)}
      dir={dir}
      rows={10}
      value={editing!.input[key]}
      error={errors[key]}
      onChange={(e) => change({ [key]: e.target.value })}
    />
  );

  return (
    <PageLayout title={t('manage')} actions={<Button onClick={() => start(null)}>{t('new')}</Button>}>
      <div className={styles.form}>
        {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
        {editing ? (
          <Panel tone="articles" title={editing.id ? t('edit') : t('new')}>
            <form className={styles.form} onSubmit={submit} noValidate>
              {input('slug', 'ltr')}
              {input('title_fa', 'rtl')}
              {input('summary_fa', 'rtl')}
              {area('body_fa', 'rtl')}
              {input('title_en', 'ltr')}
              {input('summary_en', 'ltr')}
              {area('body_en', 'ltr')}
              <p className={styles.meta}>{t('format')}</p>
              <Switch
                label={t('fields.published')}
                checked={editing.input.published}
                onChange={(e) => change({ published: e.target.checked })}
              />
              <div className={styles.actions}>
                <Button type="submit" loading={busy}>
                  {t('save')}
                </Button>
                <Button variant="ghost" onClick={() => setEditing(null)}>
                  {t('cancel')}
                </Button>
              </div>
            </form>
          </Panel>
        ) : null}
        {phase === 'loading' ? (
          <Skeleton height="120px" />
        ) : phase === 'failed' ? (
          <ErrorState title={t('loadFailed')} retryLabel={common('actions.retry')} onRetry={reload} />
        ) : articles.length === 0 ? (
          <EmptyState title={t('empty')} />
        ) : (
          <ul className={styles.rows}>
            {articles.map((a) => (
              <li key={a.id} className={styles.row}>
                <span>
                  {localize(a).title}
                  {a.published ? '' : ` (${t('draft')})`}
                </span>
                <span className={styles.actions}>
                  <Button variant="secondary" onClick={() => start(a)}>
                    {t('edit')}
                  </Button>
                  <Button variant="destructive" onClick={() => setRemoving(a)}>
                    {t('delete')}
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Dialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={t('delete')}
        closeLabel={t('cancel')}
      >
        <p>{removing ? t('confirm', { title: localize(removing).title }) : ''}</p>
        <div className={styles.actions}>
          <Button
            variant="destructive"
            loading={busy}
            onClick={() => removing && void run(() => deleteArticle(removing.id), t('deleted'))}
          >
            {t('delete')}
          </Button>
          <Button variant="secondary" onClick={() => setRemoving(null)}>
            {t('cancel')}
          </Button>
        </div>
      </Dialog>
    </PageLayout>
  );
}
