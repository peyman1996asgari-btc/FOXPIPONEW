import { useId, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { Button, Notice, Panel } from '@/shared/ui';
import { createEntry } from '../data/journal.repository';
import type { Entry } from '../data/journal.schemas';
import { parseLegacy } from '../logic/legacy';
import { toCsv } from '../logic/trade';
import styles from './journal.module.css';

const FILE_MAX = 2_000_000;

/** Export to a spreadsheet file, and import of the 0.17 journal. */
export function Transfer({ entries, onImported }: { entries: Entry[]; onImported: () => void }) {
  const { t } = useTranslation('journal');
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(entries)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'foxpipo-journal.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setMessage(null);
    const items = file.size <= FILE_MAX ? parseLegacy(await file.text()) : null;
    input.value = '';
    if (!items?.length) {
      setMessage({ tone: 'danger', text: t('transfer.invalid') });
      return;
    }
    setBusy(true);
    let done = 0;
    try {
      for (const item of items) {
        await createEntry(item);
        done += 1;
      }
      setMessage({ tone: 'success', text: t('transfer.done', { n: done }) });
    } catch (error) {
      reportError(error, { moduleId: 'journal', code: 'JOURNAL_IMPORT_FAILED' });
      setMessage({ tone: 'danger', text: t('transfer.partial', { n: done, total: items.length }) });
    } finally {
      setBusy(false);
      if (done) onImported();
    }
  };

  return (
    <Panel tone="journal" title={t('transfer.title')}>
      <div className={styles.actions}>
        <Button variant="secondary" disabled={!entries.length} onClick={download}>
          {t('transfer.export')}
        </Button>
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={id}>
          {t('transfer.import')}
        </label>
        <input
          id={id}
          type="file"
          accept=".json,application/json"
          disabled={busy}
          onChange={(e) => void upload(e)}
        />
        <p className={styles.meta}>{t('transfer.hint')}</p>
      </div>
      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
    </Panel>
  );
}
