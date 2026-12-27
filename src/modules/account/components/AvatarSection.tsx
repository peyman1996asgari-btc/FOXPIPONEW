import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { useSession } from '@/core/session/store';
import { Icon } from '@/shared/icons';
import { Button, WidgetCard } from '@/shared/ui';
import { setProfile, useProfileState } from '../account.store';
import { removeAvatarObject, saveProfile, uploadAvatarObject } from '../data/account.repository';
import { PRESETS, randomPreset } from '../lib/presets';
import { avatarObjectName, checkAvatarFile, encodeAvatar } from '../lib/avatarImage';
import { Avatar, PresetArt } from './Avatar';
import styles from './account.module.css';

type Result = 'saved' | 'failed' | 'EMPTY' | 'TOO_BIG' | 'NOT_AN_IMAGE' | 'UNREADABLE' | null;

/** Three ways to pick an avatar: a random preset, a preset chosen by hand, or an uploaded picture (checked, re-encoded and stored privately). */
export function AvatarSection() {
  const { t } = useTranslation('account');
  const session = useSession();
  const { profile } = useProfileState();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const userId = session.status === 'authenticated' ? session.user.id : null;

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setResult(null);
    try {
      await work();
      setResult('saved');
    } catch (error) {
      reportError(error, { moduleId: 'account', code: 'AVATAR_CHANGE_FAILED' });
      setResult('failed');
    } finally {
      setBusy(false);
    }
  };

  const oldUpload = profile.avatarType === 'upload' ? profile.avatarPath : null;

  const choosePreset = (id: string) =>
    run(async () => {
      if (!userId) return;
      const saved = await saveProfile(userId, {
        avatar_type: 'preset',
        avatar_preset: id,
        avatar_path: null,
      });
      setProfile(saved);
      if (oldUpload) void removeAvatarObject(oldUpload);
    });

  const remove = () =>
    run(async () => {
      if (!userId) return;
      const saved = await saveProfile(userId, { avatar_type: null, avatar_preset: null, avatar_path: null });
      setProfile(saved);
      if (oldUpload) void removeAvatarObject(oldUpload);
    });

  const upload = async (file: File) => {
    if (!userId) return;
    setBusy(true);
    setResult(null);
    let uploaded: string | null = null;
    try {
      const check = await checkAvatarFile(file);
      if (!check.ok) {
        setResult(check.problem);
        return;
      }
      let encoded;
      try {
        encoded = await encodeAvatar(file);
      } catch {
        setResult('UNREADABLE');
        return;
      }
      const path = avatarObjectName(userId, encoded.ext);
      await uploadAvatarObject(path, encoded.blob);
      uploaded = path;
      const saved = await saveProfile(userId, {
        avatar_type: 'upload',
        avatar_preset: null,
        avatar_path: path,
      });
      setProfile(saved);
      if (oldUpload && oldUpload !== path) void removeAvatarObject(oldUpload);
      setResult('saved');
    } catch (error) {
      reportError(error, { moduleId: 'account', code: 'AVATAR_UPLOAD_FAILED' });
      // The picture reached storage but the profile did not change: take it out again.
      if (uploaded) void removeAvatarObject(uploaded);
      setResult('failed');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const message = result ? t(`avatar.result.${result}`) : '';
  return (
    <WidgetCard title={t('avatar.title')} size="lg">
      <div className={styles.stack}>
        <div className={styles.row}>
          <Avatar
            profile={profile}
            size={72}
            fallbackText={session.status === 'authenticated' ? session.user.email : ''}
          />
          <div className={styles.actions}>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => void choosePreset(randomPreset(profile.avatarPreset).id)}
            >
              <Icon name="shuffle" size={18} /> {t('avatar.random')}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => fileRef.current?.click()}>
              <Icon name="upload" size={18} /> {t('avatar.upload')}
            </Button>
            <Button
              variant="ghost"
              disabled={busy || profile.avatarType === null}
              onClick={() => void remove()}
            >
              <Icon name="trash" size={18} /> {t('avatar.remove')}
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className={styles.fileInput}
            aria-label={t('avatar.upload')}
            tabIndex={-1}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
            }}
          />
        </div>
        <p className={styles.note}>{t('avatar.uploadHint')}</p>
        <ul className={styles.grid} aria-label={t('avatar.presets')}>
          {PRESETS.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className={styles.choice}
                aria-pressed={profile.avatarType === 'preset' && profile.avatarPreset === p.id}
                aria-label={t(`avatar.names.${p.shape}`, { tone: t(`avatar.tones.${p.tone}`) })}
                disabled={busy}
                onClick={() => void choosePreset(p.id)}
              >
                <span className={styles.avatar} style={{ inlineSize: 48, blockSize: 48 }}>
                  <PresetArt preset={p} />
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p role="status" className={result && result !== 'saved' ? styles.error : styles.success}>
          {message}
        </p>
      </div>
    </WidgetCard>
  );
}
