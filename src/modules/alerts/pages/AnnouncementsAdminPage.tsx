import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { formatDateTime } from '@/shared/format/date';
import { PageLayout } from '@/shared/layout';
import { Badge, Button, Dialog, EmptyState, ErrorState, Select, Skeleton, TextField } from '@/shared/ui';
import type { BadgeTone } from '@/shared/ui';
import {
  createAnnouncement,
  listAnnouncements,
  setAnnouncementArchived,
  updateAnnouncement,
} from '../data/alerts.repository';
import { SEVERITIES, announcementInputSchema } from '../data/alerts.schemas';
import type { AnnouncementRow, Severity } from '../data/alerts.schemas';
import { refreshAlerts } from '../alerts.store';
import { PushAdminPanel } from '../components/PushAdminPanel';
import styles from '../components/alerts.module.css';

const TONE: Record<Severity, BadgeTone> = { info: 'info', warning: 'warning', critical: 'danger' };

interface FormState {
  id: string | null;
  severity: Severity;
  titleFa: string;
  titleEn: string;
  bodyFa: string;
  bodyEn: string;
  startsAt: string;
  expiresAt: string;
}

const EMPTY: FormState = {
  id: null,
  severity: 'info',
  titleFa: '',
  titleEn: '',
  bodyFa: '',
  bodyEn: '',
  startsAt: '',
  expiresAt: '',
};

/** datetime-local value (local time) to ISO, or null when empty. */
const toIso = (v: string): string | null => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};
const fromIso = (iso: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

type Status = 'live' | 'scheduled' | 'expired' | 'archived';
const statusOf = (a: AnnouncementRow, now = Date.now()): Status =>
  a.archived_at
    ? 'archived'
    : new Date(a.starts_at).getTime() > now
      ? 'scheduled'
      : a.expires_at && new Date(a.expires_at).getTime() <= now
        ? 'expired'
        : 'live';

/** /admin/alerts: create, edit and archive public announcements. Nothing is deleted; every change is audited by the database. */
export default function AnnouncementsAdminPage() {
  const { t, i18n } = useTranslation('alerts');
  const common = useTranslation('common').t;
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const [rows, setRows] = useState<AnnouncementRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [form, setForm] = useState<FormState | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<'saved' | 'failed' | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setRows(await listAnnouncements(200));
    } catch (error) {
      reportError(error, { moduleId: 'alerts', code: 'ANNOUNCEMENTS_LOAD_FAILED' });
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const submit = async () => {
    if (!form) return;
    const parsed = announcementInputSchema.safeParse({
      severity: form.severity,
      titleFa: form.titleFa,
      titleEn: form.titleEn,
      bodyFa: form.bodyFa,
      bodyEn: form.bodyEn,
      startsAt: toIso(form.startsAt),
      expiresAt: toIso(form.expiresAt),
    });
    if (!parsed.success) {
      setErrors([...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? 'form')))]);
      return;
    }
    setErrors([]);
    setBusy(true);
    setResult(null);
    try {
      if (form.id) await updateAnnouncement(form.id, parsed.data);
      else await createAnnouncement(parsed.data);
      setForm(null);
      setResult('saved');
      await load();
      void refreshAlerts();
    } catch (error) {
      reportError(error, { moduleId: 'alerts', code: 'ANNOUNCEMENT_SAVE_FAILED' });
      setResult('failed');
    } finally {
      setBusy(false);
    }
  };

  const toggleArchive = async (a: AnnouncementRow) => {
    setResult(null);
    try {
      await setAnnouncementArchived(a.id, a.archived_at === null);
      setResult('saved');
      await load();
      void refreshAlerts();
    } catch (error) {
      reportError(error, { moduleId: 'alerts', code: 'ANNOUNCEMENT_ARCHIVE_FAILED' });
      setResult('failed');
    }
  };

  const set = (patch: Partial<FormState>) => setForm((f) => (f ? { ...f, ...patch } : f));
  const err = (k: string) => (errors.includes(k) ? t('admin.invalid') : undefined);

  return (
    <PageLayout
      title={t('admin.title')}
      actions={
        <Button
          onClick={() => {
            setErrors([]);
            setForm({ ...EMPTY });
          }}
        >
          {t('admin.new')}
        </Button>
      }
    >
      <p role="status" className={result === 'failed' ? styles.error : styles.success}>
        {result ? t(`admin.${result}`) : ''}
      </p>
      {failed ? (
        <ErrorState
          title={common('states.errorTitle')}
          message={t('loadFailed')}
          retryLabel={common('actions.retry')}
          onRetry={() => void load()}
        />
      ) : rows === null ? (
        <Skeleton height="72px" />
      ) : rows.length === 0 ? (
        <EmptyState title={t('admin.emptyTitle')} description={t('admin.emptyText')} />
      ) : (
        <ul className={styles.list}>
          {rows.map((a) => {
            const status = statusOf(a);
            return (
              <li key={a.id} className={styles.item}>
                <div className={styles.head}>
                  <Badge tone={TONE[a.severity]}>{t(`severity.${a.severity}`)}</Badge>
                  <Badge tone={status === 'live' ? 'success' : 'neutral'}>
                    {t(`admin.status.${status}`)}
                  </Badge>
                </div>
                <p className={styles.title}>{a.title[lang]}</p>
                <p className={styles.body}>{a.body[lang]}</p>
                <div className={styles.meta}>
                  <span dir="ltr">
                    {formatDateTime(a.starts_at, lang)}
                    {a.expires_at ? ` → ${formatDateTime(a.expires_at, lang)}` : ''}
                  </span>
                  <span className={styles.actions}>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setErrors([]);
                        setForm({
                          id: a.id,
                          severity: a.severity,
                          titleFa: a.title.fa,
                          titleEn: a.title.en,
                          bodyFa: a.body.fa,
                          bodyEn: a.body.en,
                          startsAt: fromIso(a.starts_at),
                          expiresAt: fromIso(a.expires_at),
                        });
                      }}
                    >
                      {t('admin.edit')}
                    </Button>
                    <Button variant="ghost" onClick={() => void toggleArchive(a)}>
                      {a.archived_at ? t('admin.unarchive') : t('admin.archive')}
                    </Button>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <PushAdminPanel />
      <Dialog
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.id ? t('admin.editTitle') : t('admin.newTitle')}
        closeLabel={common('actions.close')}
      >
        {form ? (
          <form
            className={styles.form}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <Select
              label={t('admin.severity')}
              value={form.severity}
              options={SEVERITIES.map((s) => ({ value: s, label: t(`severity.${s}`) }))}
              onChange={(e) => set({ severity: e.target.value as Severity })}
            />
            <TextField
              label={t('admin.titleFa')}
              value={form.titleFa}
              maxLength={120}
              dir="rtl"
              error={err('titleFa')}
              onChange={(e) => set({ titleFa: e.target.value })}
            />
            <TextField
              label={t('admin.titleEn')}
              value={form.titleEn}
              maxLength={120}
              dir="ltr"
              error={err('titleEn')}
              onChange={(e) => set({ titleEn: e.target.value })}
            />
            <label className={styles.label}>
              {t('admin.bodyFa')}
              <textarea
                className={styles.textarea}
                dir="rtl"
                maxLength={500}
                value={form.bodyFa}
                aria-invalid={errors.includes('bodyFa') || undefined}
                onChange={(e) => set({ bodyFa: e.target.value })}
              />
            </label>
            <label className={styles.label}>
              {t('admin.bodyEn')}
              <textarea
                className={styles.textarea}
                dir="ltr"
                maxLength={500}
                value={form.bodyEn}
                aria-invalid={errors.includes('bodyEn') || undefined}
                onChange={(e) => set({ bodyEn: e.target.value })}
              />
            </label>
            <div className={styles.twoCols}>
              <TextField
                label={t('admin.startsAt')}
                type="datetime-local"
                dir="ltr"
                value={form.startsAt}
                hint={t('admin.startsHint')}
                onChange={(e) => set({ startsAt: e.target.value })}
              />
              <TextField
                label={t('admin.expiresAt')}
                type="datetime-local"
                dir="ltr"
                value={form.expiresAt}
                error={err('expiresAt')}
                hint={t('admin.expiresHint')}
                onChange={(e) => set({ expiresAt: e.target.value })}
              />
            </div>
            <p className={styles.body}>{t('admin.plainText')}</p>
            <div className={styles.actions}>
              <Button type="submit" loading={busy}>
                {t('admin.save')}
              </Button>
              <Button variant="ghost" onClick={() => setForm(null)}>
                {common('actions.close')}
              </Button>
            </div>
          </form>
        ) : null}
      </Dialog>
    </PageLayout>
  );
}
