import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';
import { refreshSiteSettings, setSiteSettings, useSiteSettings } from '@/core/site/settings';
import type { SiteSettings } from '@/core/site/settings';
import { PageLayout } from '@/shared/layout';
import { Button, Notice, Panel, Segmented, Select, Switch } from '@/shared/ui';
import { saveSiteSettings } from '../data/appearance.repository';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];

/** /admin/appearance: motion on or off, its speed, and which session clock everyone sees. */
export default function AppearancePage() {
  const { t } = useTranslation('appearance');
  const common = useTranslation('common').t;
  const current = useSiteSettings();
  const [draft, setDraft] = useState<SiteSettings>(current);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  useEffect(() => {
    void refreshSiteSettings();
  }, []);
  useEffect(() => setDraft(current), [current]);

  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await saveSiteSettings(draft);
      setSiteSettings(draft);
      setMessage({ tone: 'success', text: t('saved') });
    } catch (error) {
      reportError(error, { moduleId: 'appearance', code: 'APPEARANCE_SAVE_FAILED' });
      setMessage({ tone: 'danger', text: common(`errors.${toAppError(error).code}`) });
    }
    setBusy(false);
  };

  return (
    <PageLayout title={t('title')}>
      <Panel>
        <p>{t('intro')}</p>
        {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
        <Switch
          label={t('motion')}
          hint={t('motionHint')}
          checked={draft.motionEnabled}
          onChange={(e) => setDraft({ ...draft, motionEnabled: e.target.checked })}
        />
        <Select
          label={t('speed')}
          disabled={!draft.motionEnabled}
          value={String(draft.motionSpeed)}
          options={SPEEDS.map((v) => ({ value: String(v), label: t('speedValue', { value: v }) }))}
          onChange={(e) => setDraft({ ...draft, motionSpeed: Number(e.target.value) })}
        />
        <Segmented
          label={t('clock')}
          value={draft.clockStyle}
          options={[
            { value: 'classic', label: t('classic') },
            { value: 'modern', label: t('modern') },
          ]}
          onChange={(clockStyle) => setDraft({ ...draft, clockStyle })}
        />
        <div>
          <Button loading={busy} onClick={() => void save()}>
            {t('save')}
          </Button>
        </div>
      </Panel>
    </PageLayout>
  );
}
