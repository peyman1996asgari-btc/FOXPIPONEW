import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const read = (path: string) => readFileSync(path, 'utf8');

function parseTokens(css: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const [, name, value] of css.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g))
    if (!map.has(name)) map.set(name, value.trim());
  return map;
}

const base = parseTokens(read('src/shared/styles/tokens.css'));
const dark = parseTokens(read('src/shared/styles/themes/dark.css'));
const light = parseTokens(read('src/shared/styles/themes/light.css'));

function hexToRgb(value: string): [number, number, number] {
  let hex = value.replace('#', '').toLowerCase();
  if (hex.length === 3) hex = [...hex].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

function luminance(value: string): number {
  const [r, g, b] = hexToRgb(value).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const get = (map: Map<string, string>, name: string): string => {
  const value = map.get(name);
  if (!value) throw new Error(`missing token ${name}`);
  return value;
};

test('dark and light define exactly the same theme tokens', () => {
  expect([...light.keys()].sort()).toEqual([...dark.keys()].sort());
});

test('spacing, radius and motion tokens follow the design specification', () => {
  const spacing = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => get(base, `--space-${n}`));
  expect(spacing).toEqual(['4px', '8px', '12px', '16px', '24px', '32px', '48px', '64px']);
  expect([get(base, '--radius-sm'), get(base, '--radius-md'), get(base, '--radius-lg')]).toEqual([
    '8px',
    '12px',
    '16px',
  ]);
  expect([get(base, '--motion-fast'), get(base, '--motion-base'), get(base, '--motion-slow')]).toEqual([
    '120ms',
    '200ms',
    '320ms',
  ]);
});

test('colors match the visual design specification', () => {
  expect(get(dark, '--color-bg-canvas')).toBe('#0a0e1a');
  expect(get(dark, '--color-bg-surface')).toBe('#121a2e');
  expect(get(dark, '--color-bg-elevated')).toBe('#17243b');
  expect(get(dark, '--color-text-primary')).toBe('#eaf0ff');
  expect(get(dark, '--color-text-secondary')).toBe('#8c99b3');
  expect(get(dark, '--color-border-subtle')).toBe('#263550');
  expect(get(dark, '--color-accent-teal')).toBe('#49d6c8');
  expect(get(light, '--color-bg-canvas')).toBe('#f4f7fc');
  expect(get(light, '--color-bg-surface')).toBe('#fff');
  expect(get(light, '--color-bg-elevated')).toBe('#eaf0f8');
  expect(get(light, '--color-text-primary')).toBe('#17243a');
  expect(get(light, '--color-border-subtle')).toBe('#d8e1ef');
  expect(get(base, '--color-brand-coral')).toBe('#ff5a6e');
  expect(get(base, '--color-brand-gold')).toBe('#e0b44c');
  expect(get(base, '--color-action-primary')).toBe('#2f8cff');
});

for (const [name, theme] of [
  ['dark', dark],
  ['light', light],
] as const) {
  test(`${name} theme: text colors reach 4.5:1 on every surface`, () => {
    const surfaces = ['--color-bg-canvas', '--color-bg-surface', '--color-bg-elevated'].map((t) =>
      get(theme, t),
    );
    const texts = [
      '--color-text-primary',
      '--color-text-secondary',
      '--color-action-text',
      '--color-accent-teal',
      '--color-gold-text',
      '--color-danger-text',
      '--color-success-text',
    ];
    for (const text of texts)
      for (const surface of surfaces) {
        const ratio = contrast(get(theme, text), surface);
        expect(ratio, `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
  });
}

test('text on filled buttons reaches 4.5:1', () => {
  expect(
    contrast(get(base, '--color-on-action'), get(base, '--color-action-primary')),
  ).toBeGreaterThanOrEqual(4.5);
  expect(contrast(get(base, '--color-on-brand'), get(base, '--color-brand-coral'))).toBeGreaterThanOrEqual(
    4.5,
  );
});
