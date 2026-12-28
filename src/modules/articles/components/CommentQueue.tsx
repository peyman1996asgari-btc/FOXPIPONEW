import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';
import { Button, Notice, Panel } from '@/shared/ui';
import { approveComment, commentQueue, deleteComment } from '../data/articles.repository';
import type { QueuedComment } from '../data/articles.repository';
import styles from './articles.module.css';

/** Comments held back (links, rude words or reports) until a manager shows or removes them. */
export function CommentQueue() {
  const { t } = useTranslation('articles');
  const common = useTranslation('common').t;
  const [list, setList] = useState<QueuedComment[]>([]);
  const [failed, setFailed] = useState<string | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let current = true;
    commentQueue()
      .then((rows) => current && setList(rows))
      .catch((error) => reportError(error, { moduleId: 'articles', code: 'ARTICLES_QUEUE_FAILED' }));
    return () => {
      current = false;
    };
  }, [round]);

  const act = async (work: () => Promise<void>) => {
    setFailed(null);
    try {
      await work();
      setRound((n) => n + 1);
    } catch (error) {
      reportError(error, { moduleId: 'articles', code: 'ARTICLES_MODERATE_FAILED' });
      setFailed(common(`errors.${toAppError(error).code}`));
    }
  };

  return (
    <Panel tone="articles" title={t('queue.title')}>
      {failed ? <Notice tone="danger">{failed}</Notice> : null}
      {list.length === 0 ? (
        <p className={styles.meta}>{t('queue.empty')}</p>
      ) : (
        <ul className={styles.rows}>
          {list.map((c) => (
            <li key={c.id} className={styles.row}>
              <span>
                <strong>{c.author || t('comment.someone')}</strong> — {c.article_title}
                <br />
                <bdi>{c.body}</bdi>
              </span>
              <span className={styles.actions}>
                <Button variant="secondary" onClick={() => void act(() => approveComment(c.id))}>
                  {t('queue.approve')}
                </Button>
                <Button variant="destructive" onClick={() => void act(() => deleteComment(c.id))}>
                  {t('delete')}
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
