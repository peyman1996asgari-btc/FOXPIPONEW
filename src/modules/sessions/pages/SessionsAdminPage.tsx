import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';
import { PageLayout } from '@/shared/layout';
import { nowMs } from '@/shared/time/clock';
import {
  Button,
  Dialog,
  ErrorState,
  Loader,
  Notice,
  Panel,
  Select,
  Switch,
  TextArea,
  TextField,
} from '@/shared/ui';
import {
  addEvent,
  deleteEvent,
  listEvents,
  readConfig,
  refreshNow,
  saveConfig,
  updateEvent,
} from '../data/econ.repository';
import type { EconConfig } from '../data/econ.repository';
import { loadNews } from '../data/news.store';
import { formatValue } from '../logic/news';
import type { EconEvent } from '../logic/news';
import styles from '../components/sessions.module.css';

interface Form {
  enabled: boolean;
  source: EconConfig['source'];
  currencies: string;
  result: string;
  before: string;
}

const DAY = 86_400_000;
const toForm = (c: EconConfig): Form => ({
  enabled: c.enabled,
  source: c.source,
  currencies: c.currencies.join(', '),
  result: String(c.result_minutes),
  before: String(c.before_minutes),
});
const between = (value: string) => Math.min(720, Math.max(5, Math.round(Number(value) || 60)));
export const currencyList = (text: string): string[] =>
  [...new Set(text.toUpperCase().split(/[^A-Z]+/))].filter((c) => c.length === 3).slice(0, 20);

const EMPTY = { name: '', at: '', currency: 'USD', importance: '3', noteFa: '', noteEn: '' };

/** /admin/sessions: the economic calendar — source, windows, corrections and releases added by hand. */
export default function SessionsAdminPage() {
  const { t, i18n } = useTranslation('sessions');
  const common = useTranslation('common').t;
  const [phase, setPhase] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [config, setConfig] = useState<EconConfig | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [events, setEvents] = useState<EconEvent[]>([]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<EconEvent | null>(null);
  const [added, setAdded] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [next, list] = await Promise.all([readConfig(), listEvents(nowMs() - DAY, nowMs() + 8 * DAY)]);
      setConfig(next);
      setForm((old) => old ?? toForm(next));
      setEvents(list);
      setPhase('ready');
    } catch (error) {
      reportError(error, { moduleId: 'sessions', code: 'ECON_ADMIN_LOAD_FAILED' });
      setPhase('failed');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await work();
      setMessage({ tone: 'success', text });
      await load();
      void loadNews(true);
    } catch (error) {
      reportError(error, { moduleId: 'sessions', code: 'ECON_ADMIN_WRITE_FAILED' });
      setMessage({ tone: 'danger', text: common(`errors.${toAppError(error).code}`) });
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;
    void run(async () => {
      await saveConfig({
        enabled: form.enabled,
        source: form.source,
        currencies: currencyList(form.currencies),
        result_minutes: between(form.result),
        before_minutes: between(form.before),
      });
      setForm(null);
      return t('admin.saved');
    });
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    const at = Date.parse(added.at);
    const [currency] = currencyList(added.currency);
    if (!added.name.trim() || !currency || Number.isNaN(at)) {
      setMessage({ tone: 'danger', text: t('admin.invalid') });
      return;
    }
    void run(async () => {
      await addEvent({
        at: new Date(at).toISOString(),
        currency,
        name: added.name.trim(),
        importance: Number(added.importance),
        forecast: null,
        previous: null,
        note_fa: added.noteFa.trim(),
        note_en: added.noteEn.trim(),
      });
      setAdded(EMPTY);
      return t('admin.added');
    });
  };

  const when = new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'fa-IR-u-ca-gregory-nu-latn', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  const levels = [3, 2, 1].map((l) => ({ value: String(l), label: t(`news.level.${l}`) }));
  const needle = search.trim().toLowerCase();
  const shown = events
    .filter((e) => !needle || `${e.currency} ${e.name}`.toLowerCase().includes(needle))
    .slice(0, 80);

  return (
    <PageLayout title={t('admin.title')}>
      <div className={styles.page}>
        <p className={styles.muted}>{t('admin.intro')}</p>
        {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
        {phase === 'loading' ? <Loader /> : null}
        {phase === 'failed' ? (
          <ErrorState
            title={t('admin.notReady')}
            retryLabel={common('actions.retry')}
            onRetry={() => void load()}
          />
        ) : null}
        {phase === 'ready' && config ? (
          <>
            <Panel tone="sessions">
              {form ? (
                <form className={styles.preferences} onSubmit={submit}>
                  <Switch
                    label={t('admin.enabled')}
                    checked={form.enabled}
                    onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                  />
                  <Select
                    label={t('admin.provider')}
                    value={form.source}
                    options={[
                      { value: 'biquote', label: 'biquote' },
                      { value: 'forexfactory', label: 'ForexFactory' },
                    ]}
                    onChange={(e) => setForm({ ...form, source: e.target.value as Form['source'] })}
                  />
                  <TextField
                    label={t('admin.currencies')}
                    dir="ltr"
                    value={form.currencies}
                    onChange={(e) => setForm({ ...form, currencies: e.target.value })}
                  />
                  <div className={styles.settings}>
                    <TextField
                      label={t('admin.beforeMinutes')}
                      inputMode="numeric"
                      value={form.before}
                      onChange={(e) => setForm({ ...form, before: e.target.value })}
                    />
                    <TextField
                      label={t('admin.resultMinutes')}
                      inputMode="numeric"
                      value={form.result}
                      onChange={(e) => setForm({ ...form, result: e.target.value })}
                    />
                  </div>
                  <Button type="submit" disabled={busy || !currencyList(form.currencies).length}>
                    {t('admin.save')}
                  </Button>
                </form>
              ) : (
                <Loader />
              )}
              <p className={styles.muted}>
                {t('admin.lastRun')}:{' '}
                {config.last_run ? when.format(Date.parse(config.last_run)) : t('admin.never')}
              </p>
              {config.last_error ? (
                <Notice tone="warning">
                  {t('admin.lastError')}: <bdi dir="ltr">{config.last_error}</bdi>
                </Notice>
              ) : null}
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    const count = await refreshNow();
                    if (count < 0) throw new Error('feed');
                    return t('admin.refreshed', { count });
                  })
                }
              >
                {t('admin.refresh')}
              </Button>
            </Panel>

            <Panel tone="sessions" title={t('admin.add')}>
              <form className={styles.preferences} onSubmit={add}>
                <TextField
                  label={t('admin.name')}
                  maxLength={200}
                  value={added.name}
                  onChange={(e) => setAdded({ ...added, name: e.target.value })}
                />
                <div className={styles.settings}>
                  <TextField
                    label={t('admin.at')}
                    type="datetime-local"
                    value={added.at}
                    onChange={(e) => setAdded({ ...added, at: e.target.value })}
                  />
                  <TextField
                    label={t('admin.currency')}
                    dir="ltr"
                    maxLength={3}
                    value={added.currency}
                    onChange={(e) => setAdded({ ...added, currency: e.target.value })}
                  />
                  <Select
                    label={t('admin.level')}
                    value={added.importance}
                    options={levels}
                    onChange={(e) => setAdded({ ...added, importance: e.target.value })}
                  />
                </div>
                <TextArea
                  label={t('admin.noteFa')}
                  maxLength={600}
                  value={added.noteFa}
                  onChange={(e) => setAdded({ ...added, noteFa: e.target.value })}
                />
                <Button type="submit" disabled={busy}>
                  {t('admin.add')}
                </Button>
              </form>
            </Panel>

            <Panel tone="sessions" title={t('admin.events')}>
              <TextField
                label={t('admin.search')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <ul className={styles.adminList}>
                {shown.map((e) => (
                  <li key={e.id}>
                    <p>
                      <bdi dir="ltr">
                        {e.currency} · {e.name}
                      </bdi>
                    </p>
                    <p className={styles.muted}>
                      {when.format(e.at)} — {t(`news.level.${e.importance}`)} — {t('admin.actual')}:{' '}
                      <bdi dir="ltr">{formatValue(e, e.actual)}</bdi>
                      {e.hidden ? ` — ${t('admin.hidden')}` : ''}
                    </p>
                    <div className={styles.adminActions}>
                      <Button variant="secondary" onClick={() => setEditing(e)}>
                        {t('admin.edit')}
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() =>
                          void run(async () => {
                            await updateEvent(e.id, { hidden: !e.hidden });
                            return t('admin.saved');
                          })
                        }
                      >
                        {t(e.hidden ? 'admin.show' : 'admin.hide')}
                      </Button>
                      {e.source === 'manual' ? (
                        <Button
                          variant="destructive"
                          disabled={busy}
                          onClick={() =>
                            void run(async () => {
                              await deleteEvent(e.id);
                              return t('admin.saved');
                            })
                          }
                        >
                          {t('admin.remove')}
                        </Button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          </>
        ) : null}
      </div>
      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `${editing.currency} · ${editing.name}` : ''}
        closeLabel={common('actions.close')}
      >
        {editing ? (
          <form
            className={styles.preferences}
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const actual = String(data.get('actual') ?? '').trim();
              void run(async () => {
                await updateEvent(editing.id, {
                  importance_override: Number(data.get('level')),
                  note_fa: String(data.get('noteFa') ?? '').trim(),
                  note_en: String(data.get('noteEn') ?? '').trim(),
                  ...(actual !== '' && Number.isFinite(Number(actual)) ? { actual: Number(actual) } : {}),
                });
                setEditing(null);
                return t('admin.saved');
              });
            }}
          >
            <Select
              name="level"
              label={t('admin.level')}
              defaultValue={String(editing.importance)}
              options={levels}
            />
            <TextField
              name="actual"
              label={t('admin.actual')}
              inputMode="decimal"
              dir="ltr"
              defaultValue={editing.actual ?? ''}
            />
            <TextArea name="noteFa" label={t('admin.noteFa')} maxLength={600} defaultValue={editing.noteFa} />
            <TextArea name="noteEn" label={t('admin.noteEn')} maxLength={600} defaultValue={editing.noteEn} />
            <Button type="submit" disabled={busy}>
              {t('admin.save')}
            </Button>
          </form>
        ) : null}
      </Dialog>
    </PageLayout>
  );
}
