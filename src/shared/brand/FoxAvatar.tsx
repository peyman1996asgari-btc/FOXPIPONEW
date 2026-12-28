import { useId } from 'react';
import type { FoxRecipe } from './fox';

// Artwork colors are part of the drawing itself (like the logo), so they do not follow the theme.
const FUR = [
  ['#ff8a4c', '#e0511f'],
  ['#ff6f7d', '#d9304c'],
  ['#4fa8ff', '#1f63d6'],
  ['#9b7bff', '#5a37cf'],
  ['#ffc24d', '#d98a0b'],
  ['#42d6c0', '#10897a'],
  ['#c9d2ea', '#7f8cb4'],
  ['#ff86c8', '#c93a8d'],
  ['#6fdd7a', '#1f9a4c'],
  ['#4a5580', '#1f2747'],
];
const BACK = [
  ['#1b2250', '#0b0e22'],
  ['#3b1d5e', '#140a2b'],
  ['#0d4a5c', '#061c26'],
  ['#5c1f3a', '#230a17'],
  ['#163f2d', '#07170f'],
  ['#4a3410', '#1b1204'],
  ['#24346e', '#0d1333'],
  ['#2b2b38', '#0d0d13'],
  ['#0f3a7a', '#05152f'],
  ['#5b2a12', '#210d05'],
  ['#3d4a8a', '#171d3d'],
  ['#1f5560', '#0a2126'],
];
const EYE = ['#ffd45a', '#63e6ff', '#7dff9b', '#ff9a4d', '#c9a2ff', '#ffffff'];
const DARK = '#14162b';
const CREAM = '#fff4ea';

const EARS = [
  ['M18 44 22 8 44 30Z', 'M82 44 78 8 56 30Z', 'M23 36 25 17 37 30Z', 'M77 36 75 17 63 30Z'],
  ['M14 46 12 14 42 30Z', 'M86 46 88 14 58 30Z', 'M19 39 18 22 34 31Z', 'M81 39 82 22 66 31Z'],
  [
    'M18 44Q16 12 30 9Q42 18 44 30Z',
    'M82 44Q84 12 70 9Q58 18 56 30Z',
    'M24 35Q23 19 30 17Q36 22 37 30Z',
    'M76 35Q77 19 70 17Q64 22 63 30Z',
  ],
];

function Eyes({ kind, color }: { kind: number; color: string }) {
  const at = [36, 64];
  return (
    <>
      {at.map((x, i) => {
        const tilt = i === 0 ? 10 : -10;
        if (kind === 3)
          return (
            <path
              key={x}
              d={`M${x - 7} 53q7-8 14 0`}
              stroke={color}
              strokeWidth="3.4"
              fill="none"
              strokeLinecap="round"
            />
          );
        const wink = kind === 4 && i === 1;
        if (wink)
          return (
            <path
              key={x}
              d={`M${x - 7} 51q7 6 14 0`}
              stroke={color}
              strokeWidth="3.4"
              fill="none"
              strokeLinecap="round"
            />
          );
        return (
          <g key={x} transform={`rotate(${kind === 2 ? tilt : 0} ${x} 52)`}>
            <ellipse
              cx={x}
              cy="52"
              rx={kind === 1 ? 6.5 : 7.5}
              ry={kind === 1 ? 8 : kind === 2 ? 4 : 5.5}
              fill={color}
            />
            <ellipse
              cx={x}
              cy="52"
              rx={kind === 5 ? 1.6 : 3}
              ry={kind === 2 ? 3.4 : kind === 5 ? 5 : 4}
              fill={DARK}
            />
            <circle cx={x + 2} cy="50" r="1.3" fill="#fff" />
          </g>
        );
      })}
    </>
  );
}

function Brows({ kind }: { kind: number }) {
  if (kind === 0) return null;
  const d = ['M28 42q8-4 15 0M57 42q8-4 15 0', 'M29 40 44 45M71 40 56 45', 'M29 44q7-8 15-4M56 40q8-4 15 4'][
    kind - 1
  ];
  return <path d={d} stroke={DARK} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.75" />;
}

function Mark({ kind }: { kind: number }) {
  if (kind === 1) return <path d="M50 24 55 36 50 46 45 36Z" fill={CREAM} />;
  if (kind === 2)
    return <path d="M50 26 58 34 50 42 42 34Z" fill="none" stroke="#ffd45a" strokeWidth="2.4" />;
  if (kind === 3)
    return (
      <path
        d="M24 62l9 3M23 68l9 1M76 62l-9 3M77 68l-9 1"
        stroke={CREAM}
        strokeWidth="2"
        strokeLinecap="round"
      />
    );
  if (kind === 4) return <path d="m53 24-9 14h7l-5 12 13-17h-8l6-9Z" fill="#ffe27a" />;
  return null;
}

function Wear({ kind }: { kind: number }) {
  switch (kind) {
    case 1: // glasses
      return (
        <g fill="none" stroke="#e9ecff" strokeWidth="2.4">
          <circle cx="36" cy="52" r="11" />
          <circle cx="64" cy="52" r="11" />
          <path d="M47 51q3-3 6 0" />
        </g>
      );
    case 2: // headphones
      return (
        <g>
          <path d="M15 56Q14 18 50 17Q86 18 85 56" fill="none" stroke="#2f8cff" strokeWidth="5" />
          <rect x="8" y="50" width="12" height="20" rx="6" fill="#2f8cff" />
          <rect x="80" y="50" width="12" height="20" rx="6" fill="#2f8cff" />
        </g>
      );
    case 3: // cap
      return (
        <g>
          <path d="M26 32Q50 6 74 32Z" fill="#e0445a" />
          <path d="M50 32h36q-4 8-20 5Z" fill="#b92c43" />
          <circle cx="50" cy="19" r="3" fill="#fff4ea" />
        </g>
      );
    case 4: // crown
      return (
        <path
          d="M34 28 34 11 43 20 50 8 57 20 66 11 66 28Z"
          fill="#ffc94a"
          stroke="#a86a00"
          strokeWidth="1.2"
        />
      );
    case 5: // bow tie
      return <path d="M50 90 34 83v14l16-7 16 7V83Z" fill="#ff5a6e" />;
    case 6: // scarf
      return <path d="M24 82q26 14 52 0l3 9q-29 16-58 0Zm42 9 9 9-10 1-5-9Z" fill="#2ecc71" />;
    case 7: // visor
      return (
        <rect
          x="22"
          y="45"
          width="56"
          height="13"
          rx="6.5"
          fill="#63e6ff"
          opacity="0.55"
          stroke="#e9ffff"
          strokeWidth="1.5"
        />
      );
    case 8: // earring
      return (
        <g fill="none" stroke="#ffd45a" strokeWidth="2.4">
          <circle cx="19" cy="42" r="5" />
          <circle cx="80" cy="26" r="2" fill="#ffd45a" />
        </g>
      );
    default:
      return null;
  }
}

/** One fox, drawn from its recipe. */
export function FoxArt({ recipe, className }: { recipe: FoxRecipe; className?: string }) {
  const id = useId();
  const [light, deep] = FUR[recipe.fur]!;
  const [back1, back2] = BACK[recipe.back]!;
  const [earL, earR, inL, inR] = EARS[recipe.ears]!;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}b`} cx="50%" cy="35%" r="75%">
          <stop offset="0" stopColor={back1} />
          <stop offset="1" stopColor={back2} />
        </radialGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${id}b)`} />
      <path d={earL} fill={`url(#${id}f)`} />
      <path d={earR} fill={`url(#${id}f)`} />
      <path d={inL} fill={CREAM} opacity="0.85" />
      <path d={inR} fill={CREAM} opacity="0.85" />
      <path
        d="M50 23C68 23 80 34 83 52L94 66 78 68C72 82 60 90 50 93 40 90 28 82 22 68L6 66 17 52C20 34 32 23 50 23Z"
        fill={`url(#${id}f)`}
      />
      <path
        d="M17 58 6 66l16 2c6 14 18 22 28 25-4-13-9-24-20-29-4-3-9-5-13-6ZM83 58l11 8-16 2c-6 14-18 22-28 25 4-13 9-24 20-29 4-3 9-5 13-6Z"
        fill={CREAM}
      />
      <Mark kind={recipe.mark} />
      <Eyes kind={recipe.eyes} color={EYE[recipe.eyes]!} />
      <Brows kind={recipe.brows} />
      <path d="M44 70q6-4 12 0-2 7-6 7t-6-7Z" fill={DARK} />
      {recipe.mouth === 0 ? (
        <path
          d="M50 77v4q-4 4-8 1m8-1q4 4 8 1"
          stroke={DARK}
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
      ) : recipe.mouth === 1 ? (
        <path d="M41 80q9 11 18 0Z" fill={DARK} />
      ) : (
        <path d="M50 77v4m-7 2q9 2 15-4" stroke={DARK} strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
      <Wear kind={recipe.wear} />
    </svg>
  );
}
