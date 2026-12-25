import { describe, expect, it } from 'vitest';

import {
  generateSlugFromText,
  normalizeSlug,
  resolveSlugForSave,
  textToSlug,
  transliterateSlugSource,
  validateSourceThenAutoSlug,
} from '@/lib/slug';

describe('transliterateSlugSource', () => {
  it('returns empty string for blank input', () => {
    expect(transliterateSlugSource('')).toBe('');
    expect(transliterateSlugSource('   \n ')).toBe('');
  });

  it('transliterates Chinese segments into space-separated pinyin', () => {
    expect(transliterateSlugSource('病例回顾')).toBe('bing li hui gu');
  });

  it('keeps ASCII text intact while transliterating mixed Chinese/ASCII text', () => {
    expect(transliterateSlugSource('  HONGYU 病例 ')).toBe('HONGYU bing li');
  });
});

describe('normalizeSlug', () => {
  it.each([
    ['Case Review', 'case-review'],
    ['  Multiple   Spaces  ', 'multiple-spaces'],
    ['---leading-and-trailing---', 'leading-and-trailing'],
    ['a///b___c', 'a-b-c'],
    ['中文 + English', 'english'],
    ['Café & Crème', 'caf-cr-me'],
    ['', ''],
    ['!!!', ''],
  ])('normalizes %s to %s', (input, expected) => {
    expect(normalizeSlug(input)).toBe(expected);
  });
});

describe('textToSlug', () => {
  it('converts Chinese to ASCII slugs', () => {
    expect(textToSlug('心脏起搏器')).toBe('xin-zang-qi-bo-qi');
  });

  it('converts mixed strings', () => {
    expect(textToSlug('HONGYU 病例回顾 2026')).toBe('hongyu-bing-li-hui-gu-2026');
  });

  it('exposes generateSlugFromText as a deprecated alias', () => {
    expect(generateSlugFromText).toBe(textToSlug);
  });
});

describe('resolveSlugForSave', () => {
  it('normalizes a manually provided slug', () => {
    expect(resolveSlugForSave({ sourceText: '病例回顾', slug: '  My_Custom Slug  ' })).toBe('my-custom-slug');
  });

  it('returns null when manual slug contains no usable characters', () => {
    expect(resolveSlugForSave({ sourceText: '病例回顾', slug: '!!!' })).toBeNull();
  });

  it('derives a slug from sourceText when slug is blank', () => {
    expect(resolveSlugForSave({ sourceText: 'Cardiac Pacemaker', slug: '  ' })).toBe('cardiac-pacemaker');
    expect(resolveSlugForSave({ sourceText: '病例回顾', slug: null })).toBe('bing-li-hui-gu');
  });

  it('returns null when both sourceText and slug are blank', () => {
    expect(resolveSlugForSave({ sourceText: '  ', slug: '' })).toBeNull();
  });
});

describe('validateSourceThenAutoSlug', () => {
  const base = {
    locale: 'zh-CN',
    emptySourceMessage: '请填写主标题',
  };

  it('rejects empty source text with configurable section', () => {
    expect(validateSourceThenAutoSlug({
      ...base,
      sourceText: '   ',
      slug: 'manual-slug',
      section: 'seo',
    })).toEqual({ ok: false, locale: 'zh-CN', message: '请填写主标题', section: 'seo' });
  });

  it('defaults section to content for empty source text', () => {
    expect(validateSourceThenAutoSlug({ ...base, sourceText: '', slug: '' }))
      .toEqual({ ok: false, locale: 'zh-CN', message: '请填写主标题', section: 'content' });
  });

  it('rejects when neither manual slug nor sourceText yields a slug', () => {
    expect(validateSourceThenAutoSlug({ ...base, sourceText: '!!!', slug: '' }))
      .toEqual({ ok: false, locale: 'zh-CN', message: '请填写 Slug', section: 'seo' });
  });

  it('returns no autoSlug when the user supplied a valid manual slug', () => {
    expect(validateSourceThenAutoSlug({ ...base, sourceText: '病例回顾', slug: 'Case_Review' }))
      .toEqual({ ok: true, autoSlug: undefined });
  });

  it('returns an autoSlug when no manual slug was provided', () => {
    expect(validateSourceThenAutoSlug({ ...base, sourceText: '病例回顾', slug: '  ' }))
      .toEqual({ ok: true, autoSlug: 'bing-li-hui-gu' });
  });
});
