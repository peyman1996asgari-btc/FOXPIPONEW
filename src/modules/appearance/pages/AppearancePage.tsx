import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';
import { ARTICLE_PLACES, CLOCK_STYLES, PUBLIC_BOARDS, TIMELINE_STYLES, TOOL_IDS } from '@/core/site/config';
import type { SiteConfig } from '@/core/site/config';
import { refreshSiteSettings, setSiteSettings, useSiteSettings } from '@/core/site/settings';
import type { SiteSettings } from '@/core/site/settings';
import { PageLayout } from '@/shared/layout';
import { hasRole, useSession } from '@/core/session/store';
import { Button, Notice, Panel, Select, Switch, TextField } from '@/shared/ui';
import { MediaForm } from '../components/MediaForm';
import { SocialLinksForm } from '../components/SocialLinksForm';
import { saveSiteSettings } from '../data/appearance.repository';
import styles from '../components/appearance.module.css';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];
/** Adds or removes one design; the last one cannot be removed. */
const pick = <T extends string>(all: readonly T[], list: T[], id: T, on: boolean): T[] => {
  const next = all.filter((x) => (x === id ? on : list.includes(x)));
  return next.length ? next : list;
};

/** /admin/appearance: motion, the home page, designs, icons and clips, and (Owner) the social links. */
export default function AppearancePage() {
  const { t } = useTranslation('appearance');
  const common = useTranslation('common').t;
  const current = useSiteSettings();
  const owner = hasRole(useSession(), 'owner');
  const [draft, setDraft] = useState<SiteSettings>(current);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  useEffect(() => {
    void refreshSiteSettings();
  }, []);
  useEffect(() => setDraft(current), [current]);

  const { config } = draft;
  // The older clock_style column stays in step for databases and tabs that only know it.
  const setConfig = (patch: Partial<SiteConfig>) =>
    setDraft((old) => {
      const next = { ...old.config, ...patch };
      return { ...old, config: next, clockStyle: next.clock === 'digital' ? 'modern' : 'classic' };
    });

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
      </Panel>

      <Panel title={t('home.title')}>
        <div className={styles.form}>
          <p className={styles.hint}>{t('home.toolsHint')}</p>
          {TOOL_IDS.map((id) => (
            <fieldset key={id} className={styles.row}>
              <legend>{t(`home.tools.${id}`)}</legend>
              {(['fa', 'en'] as const).map((lang) => (
                <TextField
                  key={lang}
                  label={t(`home.name_${lang}`)}
                  dir={lang === 'fa' ? 'rtl' : 'ltr'}
                  maxLength={40}
                  value={config.tools[id]?.[lang] ?? ''}
                  onChange={(e) =>
                    setConfig({
                      tools: {
                        ...config.tools,
                        [id]: { fa: '', en: '', ...config.tools[id], [lang]: e.target.value },
                      },
                    })
                  }
                />
              ))}
            </fieldset>
          ))}
          <fieldset className={styles.checks}>
            <legend>{t('home.boards')}</legend>
            {PUBLIC_BOARDS.map((id) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={config.boards[id]}
                  onChange={(e) => setConfig({ boards: { ...config.boards, [id]: e.target.checked } })}
                />
                {t(`home.board.${id}`)}
              </label>
            ))}
          </fieldset>
        </div>
      </Panel>

      <Panel title={t('designs.title')}>
        <div className={styles.form}>
          <fieldset className={styles.checks}>
            <legend>{t('designs.clocks')}</legend>
            {CLOCK_STYLES.map((id) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={config.clocks.includes(id)}
                  onChange={(e) =>
                    setConfig({ clocks: pick(CLOCK_STYLES, config.clocks, id, e.target.checked) })
                  }
                />
                {t(`designs.clock.${id}`)}
              </label>
            ))}
          </fieldset>
          <Select
            label={t('designs.defaultClock')}
            value={config.clock}
            options={config.clocks.map((id) => ({ value: id, label: t(`designs.clock.${id}`) }))}
            onChange={(e) => setConfig({ clock: e.target.value as SiteConfig['clock'] })}
          />
          <fieldset className={styles.checks}>
            <legend>{t('designs.timelines')}</legend>
            {TIMELINE_STYLES.map((id) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={config.timelines.includes(id)}
                  onChange={(e) =>
                    setConfig({ timelines: pick(TIMELINE_STYLES, config.timelines, id, e.target.checked) })
                  }
                />
                {t(`designs.timeline.${id}`)}
              </label>
            ))}
          </fieldset>
          <Select
            label={t('designs.defaultTimeline')}
            value={config.timeline}
            options={config.timelines.map((id) => ({ value: id, label: t(`designs.timeline.${id}`) }))}
            onChange={(e) => setConfig({ timeline: e.target.value as SiteConfig['timeline'] })}
          />
        </div>
      </Panel>

      <MediaForm config={config} setConfig={setConfig} />

      <Panel title={t('articles.title')}>
        <fieldset className={styles.checks}>
          <legend>{t('articles.places')}</legend>
          {ARTICLE_PLACES.map((id) => (
            <label key={id}>
              <input
                type="checkbox"
                checked={config.articlesOn.includes(id)}
                onChange={(e) =>
                  setConfig({
                    articlesOn: ARTICLE_PLACES.filter((x) =>
                      x === id ? e.target.checked : config.articlesOn.includes(x),
                    ),
                  })
                }
              />
              {t(`articles.place.${id}`)}
            </label>
          ))}
        </fieldset>
      </Panel>

      <div>
        <Button loading={busy} onClick={() => void save()}>
          {t('save')}
        </Button>
      </div>

      {owner ? <SocialLinksForm /> : null}
    </PageLayout>
  );
}
