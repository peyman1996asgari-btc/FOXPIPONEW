import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('header logo PNG is byte-identical to the one in v0.17.4.3', () => {
  const hash = createHash('sha256').update(readFileSync('src/shared/brand/logo-header.png')).digest('hex');
  expect(hash).toBe('41844b9034e39a8c3768ee65c456860992cf97407418e11c000e8d8c979786ee');
});

test('logomotion timings and keyframes are the ones of v0.17.4.3', () => {
  const css = readFileSync('src/shared/ui/BrandLogo.module.css', 'utf8').replace(/\s+/g, ' ');
  const bezier = 'cubic-bezier(0.7, 0, 0.3, 1)';
  expect(css).toContain(`animation: fox-eat 2.7s ${bezier} 1.1s forwards`);
  expect(css).toContain(`animation: fox-letters 2.7s ${bezier} 1.1s forwards`);
  expect(css).toContain('fox-in 0.9s ease-out both');
  expect(css).toContain(`fox-glide 2.7s ${bezier} 1.1s both`);
  expect(css).toContain('fox-land 0.8s ease-out 3.6s');
  expect(css).toContain('animation: pipo-glow 1.1s ease-out 3.5s');
  expect(css).toContain('transform: translateX(-34px) rotate(-9deg)');
  expect(css).toContain('transform: translateX(-6px) rotate(4deg)');
  expect(css).toContain('transform: translateX(-16px) scaleX(0.2)');
  expect(css).toContain('scale: 1.22');
  expect(css).toContain('inline-size: 31.63px');
  expect(css).toContain('block-size: 58px');
  expect(css).toContain('-7.19px 50% / 46px 46px');
});
