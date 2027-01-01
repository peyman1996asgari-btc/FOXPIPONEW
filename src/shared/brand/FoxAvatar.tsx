import { useId } from 'react';
import type { FoxRecipe } from './fox';

// Pipo's faces are the drawings of the character sheets; color, background and accessories are added over them.
// Artwork colors are part of the drawing itself (like the logo), so they do not follow the theme.
const FILES = import.meta.glob<string>('./pipo/*.webp', { eager: true, query: '?url', import: 'default' });
const FACES = Object.keys(FILES)
  .sort()
  .map((key) => FILES[key]!);

type Point = [number, number];
/** Where the eyes and the top of the head sit in each face (256 units). */
const ANCHORS: [Point, Point, Point][] = [
  [
    [102, 124],
    [168, 124],
    [134, 56],
  ],
  [
    [115, 123],
    [173, 120],
    [129, 61],
  ],
  [
    [111, 105],
    [180, 101],
    [121, 49],
  ],
  [
    [113, 109],
    [180, 99],
    [115, 55],
  ],
  [
    [113, 108],
    [172, 108],
    [133, 49],
  ],
  [
    [112, 126],
    [182, 119],
    [112, 50],
  ],
  [
    [119, 133],
    [175, 138],
    [143, 62],
  ],
  [
    [124, 134],
    [176, 135],
    [120, 59],
  ],
  [
    [108, 151],
    [186, 158],
    [136, 55],
  ],
  [
    [123, 136],
    [184, 126],
    [129, 59],
  ],
  [
    [116, 139],
    [179, 137],
    [128, 61],
  ],
  [
    [116, 149],
    [187, 156],
    [132, 65],
  ],
  [
    [123, 124],
    [183, 127],
    [135, 54],
  ],
  [
    [112, 143],
    [175, 147],
    [132, 62],
  ],
  [
    [114, 114],
    [180, 122],
    [131, 59],
  ],
  [
    [117, 148],
    [191, 153],
    [132, 59],
  ],
];

const FUR = [
  'none',
  'hue-rotate(-24deg) saturate(1.15)',
  'hue-rotate(300deg)',
  'hue-rotate(245deg)',
  'hue-rotate(190deg)',
  'hue-rotate(135deg)',
  'grayscale(1) brightness(1.12)',
  'saturate(0.35) brightness(0.72) hue-rotate(200deg)',
];
const BACK: [string, string][] = [
  ['#2a3575', '#0b0e22'],
  ['#5b2f8f', '#140a2b'],
  ['#137085', '#061c26'],
  ['#8a2f57', '#230a17'],
  ['#23664a', '#07170f'],
  ['#7a5618', '#1b1204'],
  ['#3a55b5', '#0d1333'],
  ['#4a4a62', '#0d0d13'],
  ['#1761c4', '#05152f'],
  ['#93451c', '#210d05'],
  ['#8fd3ff', '#3668c9'],
  ['#ffd9a8', '#e0703f'],
];
const GOLD = '#ffc93c';
const GOLD_DARK = '#b87f08';
const DARK = '#14162b';

/** `d` is the distance between the eyes; accessories are drawn around the point between them. */
function Wear({ kind, face }: { kind: number; face: number }) {
  const [left, right, top] = ANCHORS[face] ?? ANCHORS[0]!;
  const d = Math.hypot(right[0] - left[0], right[1] - left[1]);
  const angle = (Math.atan2(right[1] - left[1], right[0] - left[0]) * 180) / Math.PI;
  const mid: Point = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2];
  const onEyes = `translate(${mid[0]} ${mid[1]}) rotate(${angle}) scale(${d})`;
  const onHead = `translate(${top[0]} ${top[1]}) rotate(${angle}) scale(${d})`;

  if (kind === 1 || kind === 2)
    return (
      <g transform={onEyes} strokeLinecap="round">
        {[-0.5, 0.5].map((x) => (
          <g key={x}>
            <circle
              cx={x}
              cy="0"
              r="0.38"
              fill={kind === 2 ? DARK : '#bfe6ff'}
              fillOpacity={kind === 2 ? 0.94 : 0.22}
              stroke={kind === 2 ? GOLD : DARK}
              strokeWidth="0.07"
            />
            <path
              d={`M${x - 0.2} -0.12q0.1-0.14 0.26-0.16`}
              stroke="#fff"
              strokeOpacity="0.8"
              strokeWidth="0.06"
              fill="none"
            />
          </g>
        ))}
        <path
          d="M-0.14-0.04q0.14-0.12 0.28 0M-0.88-0.08-1.2-0.2M0.88-0.08 1.2-0.2"
          stroke={kind === 2 ? GOLD : DARK}
          strokeWidth="0.07"
          fill="none"
        />
      </g>
    );
  if (kind === 3)
    return (
      <g transform={onHead}>
        <path
          d="M-0.52 0.16-0.62-0.52-0.3-0.22 0-0.68 0.3-0.22 0.62-0.52 0.52 0.16Q0 0 -0.52 0.16Z"
          fill={GOLD}
          stroke={GOLD_DARK}
          strokeWidth="0.05"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="-0.12" r="0.09" fill="#e5484d" />
        <circle cx="-0.3" cy="-0.02" r="0.06" fill="#4fa8ff" />
        <circle cx="0.3" cy="-0.02" r="0.06" fill="#4fa8ff" />
      </g>
    );
  if (kind === 4)
    return (
      <g transform={onHead}>
        <path d="M-0.6 0.22Q-0.62-0.44 0-0.46Q0.62-0.44 0.6 0.22Q0 0 -0.6 0.22Z" fill="#2f6bff" />
        <path d="M0.2 0.08Q0.72-0.02 1.08 0.3Q0.66 0.34 0.34 0.22Z" fill="#1b46b8" />
        <circle cx="0" cy="-0.46" r="0.08" fill="#1b46b8" />
        <circle cx="0" cy="-0.14" r="0.13" fill="#fff" />
      </g>
    );
  if (kind === 5)
    return (
      <g transform={onHead}>
        <ellipse cx="0" cy="0.08" rx="0.66" ry="0.13" fill={DARK} />
        <path d="M-0.36 0.08-0.4-0.62Q0-0.74 0.4-0.62L0.36 0.08Q0 0.18 -0.36 0.08Z" fill={DARK} />
        <path d="M-0.37-0.14Q0-0.05 0.37-0.14L0.36 0.02Q0 0.12 -0.36 0.02Z" fill="#e5484d" />
      </g>
    );
  if (kind === 6)
    return (
      <g transform={onEyes}>
        <path
          d="M-1.22 0.06C-1.34-1.72 1.34-1.72 1.22 0.06"
          fill="none"
          stroke={DARK}
          strokeWidth="0.16"
          strokeLinecap="round"
        />
        {[-1.22, 1.22].map((x) => (
          <g key={x}>
            <rect x={x - 0.17} y="-0.24" width="0.34" height="0.6" rx="0.15" fill="#2f6bff" />
            <rect x={x - 0.07} y="-0.12" width="0.14" height="0.36" rx="0.07" fill="#9fd0ff" />
          </g>
        ))}
      </g>
    );
  if (kind === 7)
    return (
      <g transform={onHead}>
        <g transform="translate(-0.62 0.2)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse
              key={a}
              cx="0"
              cy="-0.17"
              rx="0.12"
              ry="0.18"
              fill="#ff86c8"
              transform={`rotate(${a})`}
            />
          ))}
          <circle r="0.11" fill={GOLD} />
        </g>
      </g>
    );
  if (kind === 8) {
    const y = Math.min(mid[1] + d * 1.55, 232);
    return (
      <g transform={`translate(${mid[0]} ${y}) scale(${d})`}>
        <path
          d="M0 0-0.48-0.26V0.26ZM0 0 0.48-0.26V0.26Z"
          fill="#e5484d"
          stroke="#8f1d28"
          strokeWidth="0.04"
        />
        <rect x="-0.11" y="-0.13" width="0.22" height="0.26" rx="0.06" fill="#ff6a70" />
      </g>
    );
  }
  return null;
}

export function FoxArt({ recipe, className }: { recipe: FoxRecipe; className?: string }) {
  const id = useId();
  const [from, to] = BACK[recipe.back]!;
  return (
    <svg className={className} viewBox="0 0 256 256" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={id} cx="0.5" cy="0.3" r="0.85">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </radialGradient>
      </defs>
      <rect width="256" height="256" fill={`url(#${id})`} />
      <image
        href={FACES[recipe.face]}
        width="256"
        height="256"
        style={recipe.color ? { filter: FUR[recipe.color] } : undefined}
      />
      <Wear kind={recipe.wear} face={recipe.face} />
    </svg>
  );
}
