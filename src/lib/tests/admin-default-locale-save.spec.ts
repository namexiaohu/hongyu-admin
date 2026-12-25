import { describe, expect, it } from 'vitest';

import { runDefaultLocaleSaveGate } from '@/lib/admin-default-locale-save';

type Draft = { title: string; slug?: string };

const baseParams = {
  defaultLocale: 'en',
  mergedDrafts: {
    en: { title: 'Case Review' },
    'zh-CN': { title: '病例回顾', slug: 'bing-li-hui-gu' },
  } as Record<string, Draft>,
  createEmptyDraft: () => ({ title: '' }),
  validateDraft: () => ({ ok: true as const }),
};

describe('runDefaultLocaleSaveGate', () => {
  it('rejects when no default locale is configured', () => {
    const result = runDefaultLocaleSaveGate({ ...baseParams, defaultLocale: '' });
    expect(result).toEqual({
      ok: false,
      validation: {
        ok: false,
        locale: '',
        message: '请先在「多语言管理」中配置默认语言',
        section: 'content',
      },
    });
  });

  it('rejects when the default locale draft fails validation', () => {
    const result = runDefaultLocaleSaveGate({
      ...baseParams,
      validateDraft: () => ({ ok: false, locale: 'en', message: '请填写主标题', section: 'seo' }),
    });
    expect(result).toEqual({
      ok: false,
      validation: {
        ok: false,
        locale: 'en',
        message: '默认语言：请填写主标题',
        section: 'seo',
      },
    });
  });

  it('defaults validation failure section to content and forces locale to the default', () => {
    const result = runDefaultLocaleSaveGate({
      ...baseParams,
      defaultLocale: 'zh-CN',
      validateDraft: () => ({ ok: false, locale: 'en', message: '标题不能为空' }),
    });
    expect(result).toEqual({
      ok: false,
      validation: {
        ok: false,
        locale: 'zh-CN',
        message: '默认语言：标题不能为空',
        section: 'content',
      },
    });
  });

  it('does not duplicate the default-language prefix when already present', () => {
    const result = runDefaultLocaleSaveGate({
      ...baseParams,
      validateDraft: () => ({ ok: false, locale: 'en', message: '默认语言：Slug 不合法' }),
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.validation.message).toBe('默认语言：Slug 不合法');
  });

  it('returns the original mergedDrafts when validation succeeds without autoSlug', () => {
    const result = runDefaultLocaleSaveGate(baseParams);
    expect(result).toEqual({ ok: true, mergedDrafts: baseParams.mergedDrafts });
  });

  it('injects the auto-generated slug into the default locale draft only', () => {
    const result = runDefaultLocaleSaveGate({
      ...baseParams,
      validateDraft: () => ({ ok: true, autoSlug: 'case-review' }),
    });
    expect(result).toEqual({
      ok: true,
      mergedDrafts: {
        en: { title: 'Case Review', slug: 'case-review' },
        'zh-CN': { title: '病例回顾', slug: 'bing-li-hui-gu' },
      },
    });
    expect(baseParams.mergedDrafts.en.slug).toBeUndefined();
  });

  it('creates an empty default locale draft when missing and applies autoSlug', () => {
    const result = runDefaultLocaleSaveGate({
      ...baseParams,
      mergedDrafts: { 'zh-CN': { title: '病例回顾' } },
      createEmptyDraft: () => ({ title: 'Imported' }),
      validateDraft: (_locale, draft) => ({ ok: true, autoSlug: `${draft.title.toLowerCase().replace(/\s+/g, '-')}` }),
    });
    expect(result).toEqual({
      ok: true,
      mergedDrafts: {
        'zh-CN': { title: '病例回顾' },
        en: { title: 'Imported', slug: 'imported' },
      },
    });
  });

  it('passes the default locale and resolved draft to validateDraft', () => {
    let seenLocale = '';
    let seenTitle = '';
    runDefaultLocaleSaveGate({
      ...baseParams,
      validateDraft: (locale, draft) => {
        seenLocale = locale;
        seenTitle = draft.title;
        return { ok: true };
      },
    });
    expect(seenLocale).toBe('en');
    expect(seenTitle).toBe('Case Review');
  });
});
