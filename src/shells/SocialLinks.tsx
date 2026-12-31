import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { siDiscord, siInstagram, siTelegram, siX, siYoutube } from 'simple-icons';
import { useSiteSettings } from '@/core/site/settings';
import { SOCIAL_PLATFORMS } from '@/core/site/config';
import type { SocialPlatform } from '@/core/site/config';
import styles from './SocialLinks.module.css';

// Brand colors belong to the artwork (like the logo), so they do not follow the theme. Glyphs: simple-icons (CC0).
const ART: Record<SocialPlatform, { path: string; stops: string[]; edge: string }> = {
  telegram: { path: siTelegram.path, stops: ['#5fd0ff', '#1c8fd6'], edge: '#0e5f94' },
  instagram: { path: siInstagram.path, stops: ['#ffb347', '#ff2e74', '#8a3ab9'], edge: '#5c2180' },
  youtube: { path: siYoutube.path, stops: ['#ff5a5a', '#d60000'], edge: '#8a0000' },
  discord: { path: siDiscord.path, stops: ['#8b97ff', '#4752c4'], edge: '#2c3485' },
  x: { path: siX.path, stops: ['#4a4f5c', '#0b0c10'], edge: '#000000' },
};

/** A raised tile: a darker side below, a lit face, a gloss and the mark casting a small shadow. */
export function SocialTile({ platform }: { platform: SocialPlatform }) {
  const id = useId();
  const art = ART[platform];
  return (
    <svg className={styles.tile} viewBox="0 0 48 52" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0.6" y2="1">
          {art.stops.map((c, i) => (
            <stop key={c} offset={i / (art.stops.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <rect x="2" y="7" width="44" height="44" rx="13" fill={art.edge} />
      <g className={styles.face}>
        <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${id})`} />
        <path d="M4 17C4 8 8 4 17 4h14c9 0 13 4 13 13-12 6-28 6-40 0Z" fill="#fff" opacity="0.2" />
        <rect x="2.5" y="2.5" width="43" height="43" rx="12.5" fill="none" stroke="#fff" opacity="0.28" />
        <g transform="translate(12 12)">
          <path d={art.path} fill="#000" opacity="0.28" transform="translate(0 1.6)" />
          <path d={art.path} fill="#fff" />
        </g>
      </g>
    </svg>
  );
}

/** The networks the Owner switched on. Renders nothing when there are none. */
export function SocialLinks() {
  const { t } = useTranslation('shell');
  const { social } = useSiteSettings();
  const links = SOCIAL_PLATFORMS.flatMap((p) => {
    const found = social.find((l) => l.platform === p && l.visible && l.url.startsWith('https://'));
    return found ? [found] : [];
  });
  if (links.length === 0) return null;
  return (
    <nav className={styles.social} aria-label={t('social.title')}>
      <ul className={styles.list}>
        {links.map((l) => (
          <li key={l.platform}>
            <a
              className={styles.link}
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t(`social.${l.platform}`)}
              title={t(`social.${l.platform}`)}
              data-social={l.platform}
            >
              <SocialTile platform={l.platform} />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
