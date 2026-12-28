import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { useSession } from '@/core/session/store';
import { Icon } from '@/shared/icons';
import { Button, WidgetCard } from '@/shared/ui';
import { setProfile, useProfileState } from '../account.store';
import { removeAvatarObject, saveProfile, uploadAvatarObject } from '../data/account.repository';
import { avatarObjectName, checkAvatarFile, encodeAvatar } from '../lib/avatarImage';
import { Avatar } from './Avatar';
import { FoxPicker } from './FoxPicker';
import styles from './account.module.css';

type Result = 'saved' | 'failed' | 'EMPTY' | 'TOO_BIG' | 'NOT_AN_IMAGE' | 'UNREADABLE' | null;

/** Draw a random fox (each belongs to one person only) or upload a picture (checked, re-encoded and stored privately). */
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
        {userId ? (
          <FoxPicker
            userId={userId}
            current={profile.avatarType === 'preset' ? profile.avatarPreset : null}
            busy={busy}
            onChoose={(id) => void choosePreset(id)}
          />
        ) : null}
        <p className={styles.note}>{t('avatar.uploadHint')}</p>
        <p role="status" className={result && result !== 'saved' ? styles.error : styles.success}>
          {message}
        </p>
      </div>
    </WidgetCard>
  );
}
