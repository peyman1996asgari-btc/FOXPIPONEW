import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { FoxArt } from '@/shared/brand/FoxAvatar';
import { foxChoices, parseFox } from '@/shared/brand/fox';
import { Icon } from '@/shared/icons';
import { Button } from '@/shared/ui';
import { takenFoxes } from '../data/account.repository';
import styles from './account.module.css';

const BATCH = 16;

/** "Random" shows one free fox at a time; the person keeps pressing until one pleases, then takes it. */
export function FoxPicker({
  userId,
  current,
  busy,
  onChoose,
}: {
  userId: string;
  current: string | null;
  busy: boolean;
  onChoose: (id: string) => void;
}) {
  const { t } = useTranslation('account');
  const [batch, setBatch] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [index, setIndex] = useState(-1);
  const [taken, setTaken] = useState<string[]>([]);
  const free = foxChoices(userId, batch, BATCH).filter((id) => !taken.includes(id) && id !== current);
  const candidate = index < 0 ? null : (free[index % free.length] ?? null);

  // Which of this batch belong to somebody else. Asked again after a choice, in case one was taken meanwhile.
  useEffect(() => {
    let live = true;
    takenFoxes(foxChoices(userId, batch, BATCH))
      .then((list) => live && setTaken(list))
      .catch((error) => reportError(error, { moduleId: 'account', code: 'FOX_LIST_FAILED' }));
    return () => {
      live = false;
    };
  }, [userId, batch, busy]);

  const shuffle = () => {
    if (index + 1 < free.length) return setIndex(index + 1);
    setBatch((n) => n + 1);
    setIndex(0);
  };

  return (
    <div className={styles.picker}>
      {candidate ? (
        <span
          className={styles.avatar}
          style={{ inlineSize: 128, blockSize: 128 }}
          data-fox-preview={candidate}
        >
          <FoxArt recipe={parseFox(candidate)!} className={styles.art} />
        </span>
      ) : null}
      <p className={styles.note}>{t(candidate ? 'avatar.previewHint' : 'avatar.randomHint')}</p>
      <div className={styles.actions}>
        <Button variant="secondary" disabled={busy} onClick={shuffle}>
          <Icon name="shuffle" size={18} /> {t('avatar.random')}
        </Button>
        {candidate ? (
          <Button disabled={busy} onClick={() => onChoose(candidate)}>
            {t('avatar.choose')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
