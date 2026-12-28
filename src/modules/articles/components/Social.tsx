import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';
import { useSession } from '@/core/session/store';
import { FoxArt } from '@/shared/brand/FoxAvatar';
import { parseFox } from '@/shared/brand/fox';
import { formatDateTime } from '@/shared/format/date';
import { Button, ButtonLink, Notice, TextArea } from '@/shared/ui';
import {
  addComment,
  deleteComment,
  listComments,
  reportComment,
  toggleLike,
} from '../data/articles.repository';
import type { ArticleStat, Comment } from '../data/articles.repository';
import { forgetArticles } from './useArticles';
import styles from './articles.module.css';

/** Like button and comments of one article. Visitors read; signing in is needed to take part. */
export function Social({ articleId, stat }: { articleId: string; stat: ArticleStat | undefined }) {
  const { t, i18n } = useTranslation('articles');
  const common = useTranslation('common').t;
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const session = useSession();
  const signedIn = session.status === 'authenticated';
  const [like, setLike] = useState<{ liked: boolean; likes: number } | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [message, setMessage] = useState<{ tone: 'success' | 'warning' | 'danger'; text: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  const shown = like ?? { liked: stat?.liked ?? false, likes: stat?.likes ?? 0 };

  useEffect(() => {
    let current = true;
    listComments(articleId)
      .then((list) => current && setComments(list))
      .catch((error) => reportError(error, { moduleId: 'articles', code: 'ARTICLES_COMMENTS_FAILED' }));
    return () => {
      current = false;
    };
  }, [articleId, round, signedIn]);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await work();
      forgetArticles();
    } catch (error) {
      reportError(error, { moduleId: 'articles', code: 'ARTICLES_SOCIAL_FAILED' });
      setMessage({ tone: 'danger', text: common(`errors.${toAppError(error).code}`) });
    }
    setBusy(false);
  };

  const press = () =>
    run(async () => {
      const liked = await toggleLike(articleId);
      setLike({ liked, likes: Math.max(0, shown.likes + (liked ? 1 : 0) - (shown.liked ? 1 : 0)) });
    });

  const send = (event: FormEvent) => {
    event.preventDefault();
    const body = text.trim();
    if (busy) return;
    if (body.length < 2) return setMessage({ tone: 'warning', text: t('comment.length') });
    void run(async () => {
      const result = await addComment(articleId, body);
      if (result === 'ok' || result === 'pending') {
        setText('');
        setRound((n) => n + 1);
        setMessage({ tone: result === 'ok' ? 'success' : 'warning', text: t(`comment.${result}`) });
      } else setMessage({ tone: 'warning', text: t(`comment.${result}`) });
    });
  };

  return (
    <section className={styles.social} aria-labelledby="comments-title">
      <div className={styles.actions}>
        {signedIn ? (
          <Button
            variant={shown.liked ? 'primary' : 'secondary'}
            aria-pressed={shown.liked}
            disabled={busy}
            onClick={press}
          >
            ♥ {t('like')} ({shown.likes})
          </Button>
        ) : (
          <ButtonLink to="/auth/login" variant="secondary">
            ♥ {t('loginToJoin')} ({shown.likes})
          </ButtonLink>
        )}
      </div>
      <h2 id="comments-title">{t('comments')}</h2>
      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
      {signedIn ? (
        <form className={styles.form} onSubmit={send}>
          <TextArea
            label={t('comment.label')}
            rows={3}
            maxLength={500}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className={styles.actions}>
            <Button type="submit" loading={busy}>
              {t('comment.send')}
            </Button>
          </div>
        </form>
      ) : null}
      {comments.length === 0 ? (
        <p className={styles.meta}>{t('comment.none')}</p>
      ) : (
        <ul className={styles.comments}>
          {comments.map((c) => {
            const fox = c.avatar ? parseFox(c.avatar) : null;
            return (
              <li key={c.id}>
                <span className={styles.avatar} aria-hidden="true">
                  {fox ? <FoxArt recipe={fox} /> : (c.author || '?').slice(0, 1)}
                </span>
                <div>
                  <p className={styles.meta}>
                    <strong>{c.author || t('comment.someone')}</strong>
                    <bdi>{formatDateTime(c.created_at, lang) ?? ''}</bdi>
                    {c.status === 'pending' ? <span>({t('comment.waiting')})</span> : null}
                  </p>
                  <p className={styles.body} dir="auto">
                    {c.body}
                  </p>
                  {signedIn ? (
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          await (c.mine ? deleteComment(c.id) : reportComment(c.id));
                          setRound((n) => n + 1);
                          setMessage({
                            tone: 'success',
                            text: t(c.mine ? 'comment.deleted' : 'comment.reported'),
                          });
                        })
                      }
                    >
                      {t(c.mine ? 'delete' : 'comment.report')}
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
