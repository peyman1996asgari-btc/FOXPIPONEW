import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@/core/api/errors';
import { iconProblem, siteMediaUrl, uploadIcon, uploadVideo, videoProblem } from '@/core/api/siteMedia';
import { reportError } from '@/core/errors/report';
import { useMenu } from '@/core/modules';
import {
  CLIP_IDS,
  EXTRA_CUBES,
  MENU_LOOKS,
  QUICK_SPEEDS,
  SOCIAL_PLATFORMS,
  TONES,
  TOOL_IDS,
} from '@/core/site/config';
import type { SiteConfig, Tone } from '@/core/site/config';
import { iconChoice, toolVideo } from '@/core/site/media';
import { ICON_NAMES } from '@/shared/icons';
import type { IconName } from '@/shared/icons';
import { Button, IconTile, Notice, Panel, Select, Switch } from '@/shared/ui';
import styles from './appearance.module.css';

type Upload = (file: File | undefined) => void;

/** A file field that resets itself, so the same file can be chosen again. */
function FileField({ label, accept, onFile }: { label: string; accept: string; onFile: Upload }) {
  return (
    <label className={styles.file}>
      <span>{label}</span>
      <input
        type="file"
        accept={accept}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          onFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </label>
  );
}

const ICON_ACCEPT = 'image/png,image/webp';
const VIDEO_ACCEPT = 'video/mp4,video/webm';

const without = <T extends object>(map: T, key: string): T => {
  const next = { ...map } as Record<string, unknown>;
  delete next[key];
  return next as T;
};

/** Icons, social icons, clips and the look of the menus. Uploads happen at once; "Save" publishes the choice. */
export function MediaForm({
  config,
  setConfig,
}: {
  config: SiteConfig;
  setConfig: (patch: Partial<SiteConfig>) => void;
}) {
  const { t } = useTranslation('appearance');
  const all = useTranslation().t;
  const common = useTranslation('common').t;
  const menu = useMenu('app');
  const [busy, setBusy] = useState('');
  const [failure, setFailure] = useState('');

  const upload =
    (key: string, kind: 'icon' | 'video', apply: (path: string) => void): Upload =>
    (file) => {
      if (!file) return;
      const problem = kind === 'icon' ? iconProblem(file) : videoProblem(file);
      setFailure(problem ? t(`media.problems.${problem}`) : '');
      if (problem) return;
      setBusy(key);
      (kind === 'icon' ? uploadIcon(file) : uploadVideo(file))
        .then(apply)
        .catch((error: unknown) => {
          reportError(error, { moduleId: 'appearance', code: 'MEDIA_UPLOAD_FAILED' });
          setFailure(common(`errors.${toAppError(error).code}`));
        })
        .finally(() => setBusy(''));
    };

  const entries: { id: string; icon: IconName; label: string }[] = [
    { id: 'home', icon: 'home', label: t('media.entries.home') },
    ...menu.map((e) => ({ id: e.id, icon: e.icon, label: all(e.labelKey) })),
    ...EXTRA_CUBES.map((id) => ({
      id,
      icon: (id === 'calendar' ? 'calendar' : 'support') as IconName,
      label: t(`media.entries.${id}`),
    })),
  ];

  /** The choices of one clip field: nothing, the shipped clips and, when present, the uploaded file. */
  const clipOptions = (value: string) => [
    { value: '', label: t('media.none') },
    ...CLIP_IDS.map((id) => ({ value: `clip:${id}`, label: t(`media.clips.${id}`) })),
    ...(value && !value.startsWith('clip:') ? [{ value, label: t('media.uploaded') }] : []),
  ];

  const quick = config.quick;
  const setQuick = (patch: Partial<SiteConfig['quick']>) => setConfig({ quick: { ...quick, ...patch } });

  return (
    <>
      {failure ? <Notice tone="danger">{failure}</Notice> : null}
      <Panel title={t('media.iconsTitle')}>
        <div className={styles.form}>
          <Notice tone="info">{t('media.iconFormat')}</Notice>
          <Select
            label={t('media.menuLook')}
            value={config.menuLook}
            options={MENU_LOOKS.map((v) => ({ value: v, label: t(`media.looks.${v}`) }))}
            onChange={(e) => setConfig({ menuLook: e.target.value as SiteConfig['menuLook'] })}
          />
          <fieldset className={styles.row}>
            <legend>{t('media.quick')}</legend>
            <Select
              label={t('media.speed')}
              value={quick.speed}
              options={QUICK_SPEEDS.map((v) => ({ value: v, label: t(`media.speeds.${v}`) }))}
              onChange={(e) => setQuick({ speed: e.target.value as SiteConfig['quick']['speed'] })}
            />
            <Switch
              label={t('media.reverse')}
              checked={quick.reverse}
              onChange={(e) => setQuick({ reverse: e.target.checked })}
            />
            <Switch
              label={t('media.spin')}
              checked={quick.spin}
              onChange={(e) => setQuick({ spin: e.target.checked })}
            />
            <Switch
              label={t('media.fox')}
              checked={quick.videos}
              onChange={(e) => setQuick({ videos: e.target.checked })}
            />
          </fieldset>
          {entries.map((entry) => {
            const chosen = iconChoice(config, entry.id);
            const setIcon = (ref: string) => setConfig({ icons: { ...config.icons, [entry.id]: ref } });
            return (
              <fieldset key={entry.id} className={styles.row} data-icon-entry={entry.id}>
                <legend>{entry.label}</legend>
                <div className={styles.current}>
                  <IconTile
                    name={chosen.name ?? entry.icon}
                    image={chosen.image}
                    tone={config.tones[entry.id]}
                    look={config.menuLook}
                    size="lg"
                  />
                  <Button
                    variant="ghost"
                    disabled={!config.icons[entry.id] && !config.tones[entry.id]}
                    onClick={() =>
                      setConfig({
                        icons: without(config.icons, entry.id),
                        tones: without(config.tones, entry.id),
                      })
                    }
                  >
                    {t('media.reset')}
                  </Button>
                </div>
                <Select
                  label={t('media.tone')}
                  value={config.tones[entry.id] ?? ''}
                  options={[
                    { value: '', label: t('media.toneDefault') },
                    ...TONES.map((v) => ({ value: v, label: t(`media.tones.${v}`) })),
                  ]}
                  onChange={(e) =>
                    setConfig({
                      tones: e.target.value
                        ? { ...config.tones, [entry.id]: e.target.value as Tone }
                        : without(config.tones, entry.id),
                    })
                  }
                />
                <FileField
                  label={busy === entry.id ? t('media.uploading') : t('media.uploadIcon')}
                  accept={ICON_ACCEPT}
                  onFile={upload(entry.id, 'icon', setIcon)}
                />
                <details className={styles.library}>
                  <summary>{t('media.library')}</summary>
                  <div className={styles.icons}>
                    {ICON_NAMES.map((name) => (
                      <button
                        key={name}
                        type="button"
                        aria-label={name}
                        aria-pressed={config.icons[entry.id] === `lib:${name}`}
                        onClick={() => setIcon(`lib:${name}`)}
                      >
                        <IconTile
                          name={name}
                          tone={config.tones[entry.id]}
                          look={config.menuLook}
                          size="sm"
                        />
                      </button>
                    ))}
                  </div>
                </details>
              </fieldset>
            );
          })}
        </div>
      </Panel>

      <Panel title={t('media.socialTitle')}>
        <div className={styles.form}>
          <p className={styles.hint}>{t('media.socialHint')}</p>
          {SOCIAL_PLATFORMS.map((platform) => {
            const url = siteMediaUrl(config.socialIcons[platform]);
            return (
              <fieldset key={platform} className={styles.row}>
                <legend>{t(`social.${platform}`)}</legend>
                <div className={styles.current}>
                  {url ? (
                    <img className={styles.thumb} src={url} alt="" />
                  ) : (
                    <span>{t('media.builtIn')}</span>
                  )}
                  <Button
                    variant="ghost"
                    disabled={!config.socialIcons[platform]}
                    onClick={() => setConfig({ socialIcons: without(config.socialIcons, platform) })}
                  >
                    {t('media.reset')}
                  </Button>
                </div>
                <FileField
                  label={busy === platform ? t('media.uploading') : t('media.uploadIcon')}
                  accept={ICON_ACCEPT}
                  onFile={upload(platform, 'icon', (path) =>
                    setConfig({ socialIcons: { ...config.socialIcons, [platform]: path } }),
                  )}
                />
              </fieldset>
            );
          })}
        </div>
      </Panel>

      <Panel title={t('media.videoTitle')}>
        <div className={styles.form}>
          <Notice tone="info">{t('media.videoFormat')}</Notice>
          <fieldset className={styles.row}>
            <legend>{t('media.hero')}</legend>
            <Select
              label={t('media.show')}
              value={config.hero}
              options={clipOptions(config.hero).map((o) => (o.value ? o : { ...o, label: t('media.logo') }))}
              onChange={(e) => setConfig({ hero: e.target.value })}
            />
            <FileField
              label={busy === 'hero' ? t('media.uploading') : t('media.uploadVideo')}
              accept={VIDEO_ACCEPT}
              onFile={upload('hero', 'video', (path) => setConfig({ hero: path }))}
            />
          </fieldset>
          {TOOL_IDS.map((id) => {
            const value = toolVideo(config, id);
            const set = (ref: string) => setConfig({ toolVideos: { ...config.toolVideos, [id]: ref } });
            return (
              <fieldset key={id} className={styles.row} data-tool-video={id}>
                <legend>{t(`home.tools.${id}`)}</legend>
                <Select
                  label={t('media.show')}
                  value={value}
                  options={clipOptions(value)}
                  onChange={(e) => set(e.target.value)}
                />
                <FileField
                  label={busy === id ? t('media.uploading') : t('media.uploadVideo')}
                  accept={VIDEO_ACCEPT}
                  onFile={upload(id, 'video', set)}
                />
              </fieldset>
            );
          })}
        </div>
      </Panel>
    </>
  );
}
