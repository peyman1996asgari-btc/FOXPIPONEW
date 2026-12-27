import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { signedAvatarUrl } from '../data/account.repository';
import type { Profile } from '../data/account.schemas';
import { TONE_VAR, presetById } from '../lib/presets';
import type { Preset } from '../lib/presets';
import styles from './account.module.css';

export function PresetArt({ preset }: { preset: Preset }) {
  const fg = TONE_VAR[preset.tone];
  const common = { fill: 'none', stroke: fg, strokeWidth: 3 } as const;
  return (
    <svg viewBox="0 0 64 64" className={styles.art} aria-hidden="true" focusable="false">
      <rect width="64" height="64" fill="var(--color-bg-elevated)" />
      {preset.shape === 'rings' ? (
        <>
          <circle cx="32" cy="32" r="8" fill={fg} />
          <circle cx="32" cy="32" r="16" {...common} />
          <circle cx="32" cy="32" r="25" {...common} opacity="0.5" />
        </>
      ) : null}
      {preset.shape === 'diamond' ? (
        <>
          <path d="M32 8 56 32 32 56 8 32Z" fill={fg} opacity="0.35" />
          <path d="M32 18 46 32 32 46 18 32Z" fill={fg} />
        </>
      ) : null}
      {preset.shape === 'stripes' ? (
        <>
          <path d="M-4 52 40 8M10 62 62 10M28 66 70 24" {...common} strokeWidth={6} />
        </>
      ) : null}
      {preset.shape === 'dots' ? (
        <>
          {[16, 32, 48].flatMap((x) =>
            [16, 32, 48].map((y) => (
              <circle
                key={`${x}-${y}`}
                cx={x}
                cy={y}
                r={x === 32 && y === 32 ? 7 : 4}
                fill={fg}
                opacity={x === 32 && y === 32 ? 1 : 0.55}
              />
            )),
          )}
        </>
      ) : null}
      {preset.shape === 'wave' ? (
        <>
          <path d="M0 26Q16 10 32 26T64 26" {...common} />
          <path d="M0 40Q16 24 32 40T64 40" {...common} opacity="0.7" />
          <path d="M0 54Q16 38 32 54T64 54" {...common} opacity="0.4" />
        </>
      ) : null}
      {preset.shape === 'peak' ? (
        <>
          <path d="M4 54 24 20 36 40 44 28 60 54Z" fill={fg} opacity="0.4" />
          <path d="M16 54 32 28 48 54Z" fill={fg} />
        </>
      ) : null}
    </svg>
  );
}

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

/** The person's avatar: uploaded picture, preset art, or the first letter of the name. */
export function Avatar({ profile, size = 40, fallbackText }: AvatarProps) {
  const url = useSignedUrl(profile.avatarType === 'upload' ? profile.avatarPath : null);
  const preset = profile.avatarType === 'preset' ? presetById(profile.avatarPreset) : null;
  const letter = ([...(profile.displayName || fallbackText || '?').trim()][0] ?? '?').toUpperCase();
  const style = { inlineSize: size, blockSize: size } as CSSProperties;
  return (
    <span className={styles.avatar} style={style} aria-hidden="true">
      {url ? (
        <img src={url} alt="" className={styles.photo} />
      ) : preset ? (
        <PresetArt preset={preset} />
      ) : (
        <span className={styles.letter}>{letter}</span>
      )}
    </span>
  );
}
