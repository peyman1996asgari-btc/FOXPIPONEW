import { expect, it } from 'vitest';
import { articleInputSchema } from '../data/articles.repository';
import { toBlocks } from '../logic/blocks';
import manifest from '../manifest';

it('has a valid identity', () => {
  expect(manifest.id).toBe('articles');
});

it('reads headings, lists and paragraphs, and keeps HTML as text', () => {
  expect(toBlocks('a\nb\n\n## h\n- x\n- y\n<script>')).toEqual([
    { type: 'paragraph', text: 'a b' },
    { type: 'heading', text: 'h' },
    { type: 'list', items: ['x', 'y'] },
    { type: 'paragraph', text: '<script>' },
  ]);
});

it('refuses a bad address', () => {
  const input = {
    slug: 'Bad Slug',
    title_fa: 'a',
    summary_fa: '',
    body_fa: '',
    title_en: 'a',
    summary_en: '',
    body_en: '',
    published: false,
    image_path: null,
  };
  expect(articleInputSchema.safeParse(input).error?.issues[0]?.message).toBe('slug');
});
