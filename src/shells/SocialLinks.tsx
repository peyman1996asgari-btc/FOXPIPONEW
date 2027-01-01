import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { siDiscord, siInstagram, siTelegram, siX, siYoutube } from 'simple-icons';
import { siteMediaUrl } from '@/core/api/siteMedia';
import { useSiteSettings } from '@/core/site/settings';
import { SOCIAL_PLATFORMS } from '@/core/site/config';
import type { SocialPlatform } from '@/core/site/config';
import styles from './SocialLinks.module.css';

// Brand colors belong to the artwork (like the logo), so they do not follow the theme. Glyphs: simple-icons (CC0).
const ART: Record<SocialPlatform, { path: string; stops: string[]; edge: string }> = {
  telegram: { path: siTelegram.path, stops: ['#8fe3ff', '#2aa9ea', '#0d6fb8'], edge: '#084a80' },
  instagram: { path: siInstagram.path, stops: ['#ffd27a', '#ff3d77', '#6f2fc0'], edge: '#47187d' },
  youtube: { path: siYoutube.path, stops: ['#ff8a80', '#f21d1d', '#a80000'], edge: '#700000' },
  discord: { path: siDiscord.path, stops: ['#b3bcff', '#5865f2', '#353fa8'], edge: '#222a78' },
  x: { path: siX.path, stops: ['#8b93a7', '#262a36', '#05060a'], edge: '#000000' },
};

// The side of the coin and the raised mark are drawn as stacked copies, one unit apart.
const DEPTH = [6, 5, 4, 3, 2, 1];

/**
 * A three-dimensional coin: a thick side, a lit dome with gloss and rim light, and the mark standing out of it.
 * The admins may replace it with their own picture.
 */
export function SocialTile({ platform, image }: { platform: SocialPlatform; image?: string }) {
  const id = useId();
  const art = ART[platform];
  if (image) return <img className={styles.tile} src={image} alt="" />;
  return (
    <svg className={styles.tile} viewBox="0 0 64 70" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}f`} cx="0.34" cy="0.26" r="0.85">
          {art.stops.map((c, i) => (
            <stop key={c} offset={i / (art.stops.length - 1)} stopColor={c} />
          ))}
        </radialGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.45" />
        </linearGradient>
      </defs>
      {DEPTH.map((d) => (
        <circle key={d} cx="32" cy={31 + d} r="29" fill={art.edge} />
      ))}
      <g className={styles.face}>
        <circle cx="32" cy="31" r="29" fill={`url(#${id}f)`} />
        <circle cx="32" cy="31" r="28" fill="none" stroke={`url(#${id}r)`} strokeWidth="1.6" />
        <circle cx="32" cy="31" r="22" fill="none" stroke="#000" strokeOpacity="0.16" strokeWidth="1.2" />
        <ellipse cx="32" cy="16" rx="19" ry="11" fill={`url(#${id}g)`} opacity="0.55" />
        <g transform="translate(17 16) scale(1.25)">
          {[3, 2, 1].map((d) => (
            <path
              key={d}
              d={art.path}
              fill={art.edge}
              opacity="0.75"
              transform={`translate(${d * 0.35} ${d * 0.7})`}
            />
          ))}
          <path d={art.path} fill="#fff" />
          <path d={art.path} fill={`url(#${id}r)`} opacity="0.18" />
        </g>
      </g>
    </svg>
  );
}

/** The picture the admins uploaded for a network, if any. */
export function useSocialImage(): (platform: SocialPlatform) => string | undefined {
  const { config } = useSiteSettings();
  return (platform) => siteMediaUrl(config.socialIcons[platform]) ?? undefined;
}

/** The networks the Owner switched on. Renders nothing when there are none. */
export function SocialLinks() {
  const { t } = useTranslation('shell');
  const { social } = useSiteSettings();
  const image = useSocialImage();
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
              <SocialTile platform={l.platform} image={image(l.platform)} />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
