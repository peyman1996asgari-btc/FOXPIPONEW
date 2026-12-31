import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';
import type { SocialLink, SocialPlatform } from '@/core/site/config';
import { refreshSiteSettings } from '@/core/site/settings';
import { Button, ErrorState, Loader, Notice, Panel, Switch, TextField } from '@/shared/ui';
import { listSocial, saveSocial } from '../data/appearance.repository';
import styles from './appearance.module.css';

/** The same rule as the database: empty, or an https address. */
export const validUrl = (url: string): boolean => url === '' || /^https:\/\/[^\s<>"']{3,200}$/.test(url);

/** Owner only: the addresses of the social networks and which of them are shown. */
export function SocialLinksForm() {
  const { t } = useTranslation('appearance');
  const common = useTranslation('common').t;
  const [links, setLinks] = useState<SocialLink[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const load = () => {
    setFailed(false);
    listSocial()
      .then(setLinks)
      .catch((error: unknown) => {
        reportError(error, { moduleId: 'appearance', code: 'SOCIAL_LOAD_FAILED' });
        setFailed(true);
      });
  };
  useEffect(load, []);

  const change = (platform: SocialPlatform, patch: Partial<SocialLink>) =>
    setLinks((old) => old && old.map((l) => (l.platform === platform ? { ...l, ...patch } : l)));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!links || !links.every((l) => validUrl(l.url.trim()))) return;
    setBusy(true);
    setMessage(null);
    try {
      await saveSocial(links.map((l) => ({ ...l, url: l.url.trim() })));
      await refreshSiteSettings();
      setMessage({ tone: 'success', text: t('saved') });
    } catch (error) {
      reportError(error, { moduleId: 'appearance', code: 'SOCIAL_SAVE_FAILED' });
      setMessage({ tone: 'danger', text: common(`errors.${toAppError(error).code}`) });
    }
    setBusy(false);
  };

  return (
    <Panel title={t('social.title')}>
      {failed ? (
        <ErrorState title={t('notReady')} retryLabel={common('actions.retry')} onRetry={load} />
      ) : !links ? (
        <Loader />
      ) : (
        <form className={styles.form} onSubmit={(e) => void save(e)}>
          <p className={styles.hint}>{t('social.intro')}</p>
          {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
          {links.map((l) => (
            <fieldset key={l.platform} className={styles.row}>
              <legend>{t(`social.${l.platform}`)}</legend>
              <TextField
                label={t('social.address')}
                type="url"
                dir="ltr"
                placeholder="https://"
                value={l.url}
                error={validUrl(l.url.trim()) ? undefined : t('social.invalid')}
                onChange={(e) => change(l.platform, { url: e.target.value })}
              />
              <Switch
                label={t('social.show')}
                checked={l.visible}
                onChange={(e) => change(l.platform, { visible: e.target.checked })}
              />
            </fieldset>
          ))}
          <div>
            <Button type="submit" loading={busy}>
              {t('social.save')}
            </Button>
          </div>
        </form>
      )}
    </Panel>
  );
}
