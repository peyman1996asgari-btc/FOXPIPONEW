import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { FoxArt } from '@/shared/brand/FoxAvatar';
import { parseFox } from '@/shared/brand/fox';
import { signedAvatarUrl } from '../data/account.repository';
import type { Profile } from '../data/account.schemas';
import styles from './account.module.css';

const urlCache = new Map<string, { url: string; until: number }>();

function useSignedUrl(path: string | null): string | null {
  const [url, setUrl] = useState<string | null>(() => {
    const hit = path ? urlCache.get(path) : undefined;
    return hit && hit.until > Date.now() ? hit.url : null;
  });
  useEffect(() => {
    if (!path) {
      setUrl(null);
      return;
    }
    const hit = urlCache.get(path);
    if (hit && hit.until > Date.now()) {
      setUrl(hit.url);
      return;
    }
    let live = true;
    signedAvatarUrl(path, 3600)
      .then((u) => {
        urlCache.set(path, { url: u, until: Date.now() + 50 * 60_000 });
        if (live) setUrl(u);
      })
      .catch(() => {
        if (live) setUrl(null);
      });
    return () => {
      live = false;
    };
  }, [path]);
  return url;
}

export interface AvatarProps {
  profile: Pick<Profile, 'avatarType' | 'avatarPreset' | 'avatarPath' | 'displayName'>;
  size?: number;
  /** Fallback letter source when the person has no avatar. */
  fallbackText?: string;
}

/** The person's avatar: uploaded picture, their fox, or the first letter of the name. */
export function Avatar({ profile, size = 40, fallbackText }: AvatarProps) {
  const url = useSignedUrl(profile.avatarType === 'upload' ? profile.avatarPath : null);
  const fox = profile.avatarType === 'preset' ? parseFox(profile.avatarPreset) : null;
  const letter = ([...(profile.displayName || fallbackText || '?').trim()][0] ?? '?').toUpperCase();
  const style = { inlineSize: size, blockSize: size } as CSSProperties;
  return (
    <span className={styles.avatar} style={style} aria-hidden="true">
      {url ? (
        <img src={url} alt="" className={styles.photo} />
      ) : fox ? (
        <FoxArt recipe={fox} className={styles.art} />
      ) : (
        <span className={styles.letter}>{letter}</span>
      )}
    </span>
  );
}
