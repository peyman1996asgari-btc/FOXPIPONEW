import { useEffect, useId, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@/core/api/errors';
import type { ErrorCode } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';
import { PageLayout } from '@/shared/layout';
import { Button, ButtonLink, Dialog, EmptyState, ErrorState, Skeleton, TextField } from '@/shared/ui';
import styles from '../components/journal.module.css';
import { announceCreated } from '../data/announce';
import { createEntry, deleteEntry, getEntry, updateEntry } from '../data/journal.repository';
import { BODY_MAX, TITLE_MAX, entryInputSchema } from '../data/journal.schemas';
import type { Entry } from '../data/journal.schemas';

type Load =
  { phase: 'loading' } | { phase: 'failed' } | { phase: 'missing' } | { phase: 'ready'; entry: Entry | null };

/** /app/journal/new and /app/journal/:id. */
export default function JournalEditPage() {
  const { id } = useParams();
  // A new key per address, so one entry's text can never appear under another.
  return <EntryLoader key={id ?? 'new'} id={id} />;
}

function EntryLoader({ id }: { id: string | undefined }) {
  const { t } = useTranslation('journal');
  const common = useTranslation('common').t;
  const [load, setLoad] = useState<Load>(id ? { phase: 'loading' } : { phase: 'ready', entry: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id) return;
    let current = true;
    setLoad({ phase: 'loading' });
    getEntry(id)
      .then((entry) => current && setLoad({ phase: 'ready', entry }))
      .catch((error) => {
        const code = toAppError(error).code;
        if (code !== 'NOT_FOUND') reportError(error, { moduleId: 'journal', code: 'JOURNAL_READ_FAILED' });
        if (current) setLoad({ phase: code === 'NOT_FOUND' ? 'missing' : 'failed' });
      });
    return () => {
      current = false;
    };
  }, [id, attempt]);

  const back = (
    <ButtonLink to="/app/journal" variant="ghost">
      {t('back')}
    </ButtonLink>
  );
  return (
    <PageLayout title={id ? t('edit') : t('new')} actions={back}>
      {load.phase === 'loading' ? (
        <div aria-busy="true" className={styles.form}>
          <Skeleton height="44px" />
          <Skeleton height="240px" />
        </div>
      ) : load.phase === 'failed' ? (
        <ErrorState
          title={t('form.loadFailed')}
          retryLabel={common('actions.retry')}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : load.phase === 'missing' ? (
        <EmptyState title={t('form.missingTitle')} description={t('form.missingText')} />
      ) : (
        <EntryForm entry={load.entry} />
      )}
    </PageLayout>
  );
}

function EntryForm({ entry }: { entry: Entry | null }) {
  const { t } = useTranslation('journal');
  const common = useTranslation('common').t;
  const navigate = useNavigate();
  const bodyId = useId();
  const [title, setTitle] = useState(entry?.title ?? '');
  const [body, setBody] = useState(entry?.body ?? '');
  const [errors, setErrors] = useState<{ title?: string; body?: string }>({});
  const [failure, setFailure] = useState<ErrorCode | null>(null);
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null);
  const [confirming, setConfirming] = useState(false);

  const fail = (error: unknown, code: string) => {
    reportError(error, { moduleId: 'journal', code });
    setFailure(toAppError(error).code);
    setBusy(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setFailure(null);
    const parsed = entryInputSchema.safeParse({ title, body });
    if (!parsed.success) {
      const next: { title?: string; body?: string } = {};
      for (const issue of parsed.error.issues)
        next[issue.path[0] as 'title' | 'body'] ??= t(`validation.${issue.message}`);
      setErrors(next);
      return;
    }
    setErrors({});
    setBusy('save');
    try {
      if (entry) await updateEntry(entry.id, parsed.data);
      else announceCreated((await createEntry(parsed.data)).id);
      // Only after the server confirmed. The text stays in the form on any failure.
      navigate('/app/journal', { state: { notice: 'saved' } });
    } catch (error) {
      fail(error, 'JOURNAL_SAVE_FAILED');
    }
  };

  const remove = async () => {
    if (!entry || busy) return;
    setFailure(null);
    setBusy('delete');
    try {
      await deleteEntry(entry.id);
      navigate('/app/journal', { state: { notice: 'deleted' } });
    } catch (error) {
      setConfirming(false);
      fail(error, 'JOURNAL_DELETE_FAILED');
    }
  };

  return (
    <form className={styles.form} onSubmit={(e) => void submit(e)} noValidate>
      <TextField
        label={t('fields.title')}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        error={errors.title}
        maxLength={TITLE_MAX}
        dir="auto"
        required
      />
      <div className={styles.field}>
        <label className={styles.label} htmlFor={bodyId}>
          {t('fields.body')}
        </label>
        <textarea
          id={bodyId}
          className={styles.textarea}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={BODY_MAX}
          dir="auto"
          aria-invalid={errors.body ? true : undefined}
        />
        {errors.body ? (
          <p role="alert" className={styles.error}>
            {errors.body}
          </p>
        ) : null}
      </div>
      {failure ? (
        <p role="alert" className={styles.error}>
          {common(`errors.${failure}`)}
        </p>
      ) : null}
      <div className={styles.actions}>
        <Button type="submit" loading={busy === 'save'} disabled={busy !== null}>
          {t('form.save')}
        </Button>
        {entry ? (
          <Button variant="destructive" disabled={busy !== null} onClick={() => setConfirming(true)}>
            {t('form.delete')}
          </Button>
        ) : null}
      </div>
      {entry ? (
        <Dialog
          open={confirming}
          onClose={() => setConfirming(false)}
          title={t('confirm.title')}
          closeLabel={t('confirm.cancel')}
        >
          <p className={styles.confirmText}>{t('confirm.text')}</p>
          <div className={styles.actions}>
            <Button variant="destructive" loading={busy === 'delete'} onClick={() => void remove()}>
              {t('confirm.yes')}
            </Button>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              {t('confirm.cancel')}
            </Button>
          </div>
        </Dialog>
      ) : null}
    </form>
  );
}
