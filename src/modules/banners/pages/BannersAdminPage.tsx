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
  Select,
  Switch,
  TextArea,
  TextField,
} from '@/shared/ui';
import { bannerImage } from '../components/art';
import { forgetBanners, useBanners } from '../components/useBanners';
import { ARTS, AUDIENCES, bannerInputSchema, deleteBanner, saveBanner } from '../data/banners.repository';
import type { Banner, BannerInput } from '../data/banners.repository';
import styles from '../components/banners.module.css';

const NEW: BannerInput = {
  audience: 'all',
  position: 10,
  title_fa: '',
  title_en: '',
  text_fa: '',
  text_en: '',
  button_fa: '',
  button_en: '',
  link: '',
  art: 'plan',
  image_path: null,
  archived: false,
};

/** /admin/banners: add, edit, archive and delete the banners, with their own pictures. */
export default function BannersAdminPage() {
  const { t, i18n } = useTranslation('banners');
  const common = useTranslation('common').t;
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const { phase, banners, reload } = useBanners();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [editing, setEditing] = useState<{
    id: string | null;
    input: BannerInput;
    before: string | null;
  } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [removing, setRemoving] = useState<Banner | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    canManage('banners')
      .then((ok) => current && setAllowed(ok))
      .catch(() => current && setAllowed(false));
    return () => {
      current = false;
    };
  }, []);

  const start = (b: Banner | null) => {
    setErrors({});
    setMessage(null);
    if (!b) return setEditing({ id: null, input: NEW, before: null });
    const { id, ...input } = b;
    setEditing({ id, input, before: b.image_path });
  };
  const change = (patch: Partial<BannerInput>) =>
    setEditing((e) => e && { ...e, input: { ...e.input, ...patch } });

  const fail = (error: unknown) => {
    reportError(error, { moduleId: 'banners', code: 'BANNERS_WRITE_FAILED' });
    setMessage({ tone: 'danger', text: common(`errors.${toAppError(error).code}`) });
  };
  const run = async (work: () => Promise<void>, done: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await work();
      setEditing(null);
      setMessage({ tone: 'success', text: done });
      forgetBanners();
      reload();
    } catch (error) {
      fail(error);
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
      change({ image_path: await uploadContentImage('banners', file) });
    } catch (error) {
      fail(error);
    }
    setBusy(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!editing || busy) return;
    const parsed = bannerInputSchema.safeParse(editing.input);
    if (!parsed.success) {
      setErrors(
        Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), t(`errors.${i.message}`)])),
      );
      return;
    }
    setErrors({});
    void run(async () => {
      await saveBanner(editing.id, parsed.data);
      if (editing.before !== parsed.data.image_path) await removeContentImage(editing.before);
    }, t('saved'));
  };

  const field = (key: 'title_fa' | 'title_en' | 'button_fa' | 'button_en' | 'link') => (
    <TextField
      label={t(`fields.${key}`)}
      hint={key === 'link' ? t('linkHint') : undefined}
      dir={key.endsWith('_fa') ? 'rtl' : 'ltr'}
      value={editing!.input[key]}
      error={errors[key]}
      onChange={(e) => change({ [key]: e.target.value })}
    />
  );
  const area = (key: 'text_fa' | 'text_en') => (
    <TextArea
      label={t(`fields.${key}`)}
      dir={key.endsWith('_fa') ? 'rtl' : 'ltr'}
      rows={3}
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

  return (
    <PageLayout title={t('manage')} actions={<Button onClick={() => start(null)}>{t('new')}</Button>}>
      <div className={styles.form}>
        {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
        {editing ? (
          <Panel title={editing.id ? t('edit') : t('new')}>
            <form className={styles.form} onSubmit={submit} noValidate>
              <Select
                label={t('fields.audience')}
                value={editing.input.audience}
                options={AUDIENCES.map((a) => ({ value: a, label: t(`audience.${a}`) }))}
                onChange={(e) => change({ audience: e.target.value as BannerInput['audience'] })}
              />
              <TextField
                label={t('fields.position')}
                type="number"
                min={0}
                max={999}
                value={editing.input.position}
                error={errors.position}
                onChange={(e) => change({ position: Number(e.target.value) })}
              />
              {field('title_fa')}
              {area('text_fa')}
              {field('button_fa')}
              {field('title_en')}
              {area('text_en')}
              {field('button_en')}
              {field('link')}
              <img className={styles.preview} src={bannerImage(editing.input)} alt={t('preview')} />
              <TextField
                label={t('fields.image')}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={pick}
              />
              {editing.input.image_path ? (
                <div className={styles.actions}>
                  <Button variant="ghost" onClick={() => change({ image_path: null })}>
                    {t('useArt')}
                  </Button>
                </div>
              ) : (
                <Select
                  label={t('fields.art')}
                  value={editing.input.art}
                  options={ARTS.map((a) => ({ value: a, label: t(`art.${a}`) }))}
                  onChange={(e) => change({ art: e.target.value as BannerInput['art'] })}
                />
              )}
              <Switch
                label={t('fields.archived')}
                checked={editing.input.archived}
                onChange={(e) => change({ archived: e.target.checked })}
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
        ) : banners.length === 0 ? (
          <EmptyState title={t('empty')} />
        ) : (
          <ul className={styles.rows}>
            {banners.map((b) => (
              <li key={b.id} className={styles.row}>
                <img src={bannerImage(b)} alt="" />
                <div>
                  <strong>{b[`title_${lang}`]}</strong>
                  <p>
                    {t(`audience.${b.audience}`)}
                    {b.archived ? ` (${t('archived')})` : ''}
                  </p>
                </div>
                <div className={styles.actions}>
                  <Button variant="secondary" onClick={() => start(b)}>
                    {t('edit')}
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => {
                      const { id, ...input } = b;
                      void run(() => saveBanner(id, { ...input, archived: !b.archived }), t('saved'));
                    }}
                  >
                    {b.archived ? t('restore') : t('archive')}
                  </Button>
                  <Button variant="destructive" onClick={() => setRemoving(b)}>
                    {t('delete')}
                  </Button>
                </div>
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
        <p>{removing ? t('confirm', { title: removing[`title_${lang}`] }) : ''}</p>
        <div className={styles.actions}>
          <Button
            variant="destructive"
            loading={busy}
            onClick={() =>
              removing &&
              void run(async () => {
                await deleteBanner(removing.id);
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
