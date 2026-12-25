import { describe, expect, it } from 'vitest';

import { shouldPersistLocaleDraft } from '@/lib/locale-draft-persistence';

describe('shouldPersistLocaleDraft', () => {
  it('always persists the default locale even when primary text is blank', () => {
    expect(shouldPersistLocaleDraft({
      locale: 'en',
      defaultLocale: 'en',
      primaryText: '',
    })).toBe(true);
    expect(shouldPersistLocaleDraft({
      locale: 'zh-CN',
      defaultLocale: 'zh-CN',
      primaryText: '   ',
    })).toBe(true);
  });

  it('persists non-default locales with a primary title', () => {
    expect(shouldPersistLocaleDraft({
      locale: 'zh-CN',
      defaultLocale: 'en',
      primaryText: '病例回顾',
    })).toBe(true);
  });

  it('skips non-default locales without a primary title', () => {
    expect(shouldPersistLocaleDraft({
      locale: 'zh-CN',
      defaultLocale: 'en',
      primaryText: '',
    })).toBe(false);
    expect(shouldPersistLocaleDraft({
      locale: 'es',
      defaultLocale: 'en',
      primaryText: '   \n\t  ',
    })).toBe(false);
  });

  it('requires primary text when no default locale is configured', () => {
    expect(shouldPersistLocaleDraft({
      locale: 'en',
      defaultLocale: '',
      primaryText: 'Case Review',
    })).toBe(true);
    expect(shouldPersistLocaleDraft({
      locale: 'en',
      defaultLocale: '',
      primaryText: '  ',
    })).toBe(false);
  });
});
