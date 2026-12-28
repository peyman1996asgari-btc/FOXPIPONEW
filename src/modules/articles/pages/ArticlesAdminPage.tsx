import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { canManage, removeContentImage, uploadContentImage } from '@/core/api/content';
import { toAppError } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';
import { PageLayout } from '@/shared/layout';
import { checkImage } from '@/shared/media/image';
import {
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  Loader,
  Notice,
  Panel,
  Switch,
  TextArea,
  TextField,
} from '@/shared/ui';
import { CommentQueue } from '../components/CommentQueue';
import { coverOf } from '../components/covers';
import { forgetArticles, useArticles, useLocalized } from '../components/useArticles';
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
  image_path: null,
};

/** /admin/articles: write, upload pictures, publish or archive, delete and check held comments. */
export default function ArticlesAdminPage() {
  const { t } = useTranslation('articles');
  const common = useTranslation('common').t;
  const { phase, articles, reload } = useArticles();
  const localize = useLocalized();
  const [editing, setEditing] = useState<{
    id: string | null;
    input: ArticleInput;
    before: string | null;
  } | null>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [removing, setRemoving] = useState<Article | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    canManage('articles')
      .then((ok) => current && setAllowed(ok))
      .catch(() => current && setAllowed(false));
    return () => {
      current = false;
    };
  }, []);

  const start = (article: Article | null) => {
    setErrors({});
    setMessage(null);
    setEditing({
      id: article?.id ?? null,
      input: article ? articleInputSchema.parse(article) : NEW,
      before: article?.image_path ?? null,
    });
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
      forgetArticles();
      reload();
    } catch (error) {
      reportError(error, { moduleId: 'articles', code: 'ARTICLES_WRITE_FAILED' });
      setMessage({ tone: 'danger', text: common(`errors.${toAppError(error).code}`) });
    }
    setRemoving(null);
    setBusy(false);
  };

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const problem = checkImage(file);
    if (problem) return setMessage({ tone: 'danger', text: t(`errors.${problem}`) });
    setBusy(true);
    setMessage(null);
    try {
      change({ image_path: await uploadContentImage('articles', file) });
    } catch (error) {
      reportError(error, { moduleId: 'articles', code: 'ARTICLES_UPLOAD_FAILED' });
      setMessage({ tone: 'danger', text: common(`errors.${toAppError(error).code}`) });
    }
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
    void run(async () => {
      await saveArticle(editing.id, parsed.data);
      if (editing.before !== parsed.data.image_path) await removeContentImage(editing.before);
    }, t('saved'));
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

  if (allowed === null)
    return (
      <PageLayout title={t('manage')}>
        <Loader />
      </PageLayout>
    );
  if (!allowed)
    return (
      <PageLayout title={t('manage')}>
        <Notice tone="warning">{t('noPermission')}</Notice>
      </PageLayout>
    );

  const preview = editing ? coverOf(editing.input) : null;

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
              {preview ? <img className={styles.preview} src={preview} alt={t('preview')} /> : null}
              <TextField
                label={t('fields.image')}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={pick}
              />
              {editing.input.image_path ? (
                <div className={styles.actions}>
                  <Button variant="ghost" onClick={() => change({ image_path: null })}>
                    {t('removeImage')}
                  </Button>
                </div>
              ) : null}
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
          <Loader />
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
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => saveArticle(a.id, { ...articleInputSchema.parse(a), published: !a.published }),
                        t('saved'),
                      )
                    }
                  >
                    {a.published ? t('archive') : t('publish')}
                  </Button>
                  <Button variant="destructive" onClick={() => setRemoving(a)}>
                    {t('delete')}
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <CommentQueue />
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
            onClick={() =>
              removing &&
              void run(async () => {
                await deleteArticle(removing.id);
                await removeContentImage(removing.image_path);
              }, t('deleted'))
            }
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
