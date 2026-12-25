import { describe, expect, it } from 'vitest';

import {
  formatMultilingualNameTag,
  getDefaultLocaleFromLanguages,
  getLocaleBadge,
  localeFamily,
  resolveMultilingualNameEntries,
  toNamedTranslations,
} from '@/lib/multilingual-name';

describe('toNamedTranslations', () => {
  it('maps locale rows using the provided name accessor', () => {
    const rows = [
      { locale: 'en', title: 'Case Review' },
      { locale: 'zh-CN', title: '病例回顾' },
    ];
    expect(toNamedTranslations(rows, (row) => row.title)).toEqual([
      { locale: 'en', name: 'Case Review' },
      { locale: 'zh-CN', name: '病例回顾' },
    ]);
  });

  it('passes through empty names for the caller to filter later', () => {
    expect(toNamedTranslations([{ locale: 'es', name: '' }], (row) => row.name)).toEqual([
      { locale: 'es', name: '' },
    ]);
  });

  it('returns an empty array for empty input', () => {
    expect(toNamedTranslations<{ locale: string; name: string }>([], (row) => row.name)).toEqual([]);
  });
});

describe('getDefaultLocaleFromLanguages', () => {
  it('prefers the language explicitly marked as default', () => {
    expect(getDefaultLocaleFromLanguages([
      { code: 'zh-CN', isDefault: false },
      { code: 'en', isDefault: true },
    ])).toBe('en');
  });

  it('falls back to the first configured language when none is marked default', () => {
    expect(getDefaultLocaleFromLanguages([{ code: 'zh-CN' }, { code: 'en' }])).toBe('zh-CN');
  });

  it('ignores entries with isDefault false when selecting the first language', () => {
    expect(getDefaultLocaleFromLanguages([{ code: 'de', isDefault: false }])).toBe('de');
  });

  it('uses the configured fallback for undefined or empty language lists', () => {
    expect(getDefaultLocaleFromLanguages(undefined)).toBe('zh-CN');
    expect(getDefaultLocaleFromLanguages([])).toBe('zh-CN');
    expect(getDefaultLocaleFromLanguages(undefined, 'en')).toBe('en');
    expect(getDefaultLocaleFromLanguages([], 'es')).toBe('es');
  });
});

describe('localeFamily', () => {
  it.each([
    ['zh', 'zh'],
    ['ZH', 'zh'],
    [' zh-CN ', 'zh'],
    ['zh-Hans', 'zh'],
    ['zh-TW', 'zh'],
    ['en', 'en'],
    ['EN-US', 'en'],
    ['en-GB', 'en'],
    ['es', 'es'],
    ['es-MX', 'es-mx'],
    ['de-DE', 'de-de'],
    ['  ', ''],
  ])('normalizes %s to family %s', (input, expected) => {
    expect(localeFamily(input)).toBe(expected);
  });
});

describe('getLocaleBadge', () => {
  it.each([
    ['zh-CN', 'ZH'],
    ['zh-Hans', 'ZH'],
    ['ZH', 'ZH'],
    ['en', 'EN'],
    ['en-US', 'EN'],
    ['es-ES', 'ES'],
    ['de', 'DE'],
    ['fr-CA', 'FR'],
    ['  ja-JP  ', 'JA'],
    ['', ''],
    ['---', '---'],
  ])('renders badge for %s as %s', (input, expected) => {
    expect(getLocaleBadge(input)).toBe(expected);
  });
});

describe('resolveMultilingualNameEntries', () => {
  it('returns an empty array when there are no translations', () => {
    expect(resolveMultilingualNameEntries([], 'en')).toEqual([]);
  });

  it('drops entries with blank locale or blank name', () => {
    expect(resolveMultilingualNameEntries([
      { locale: '  ', name: 'Orphan' },
      { locale: 'en', name: '   ' },
      { locale: 'zh-CN', name: '  病例回顾  ' },
    ], 'en')).toEqual([
      { locale: 'zh-CN', badge: 'ZH', name: '病例回顾', isDefault: false },
    ]);
  });

  it('shows default English first and Chinese as secondary badge', () => {
    expect(resolveMultilingualNameEntries([
      { locale: 'zh-CN', name: '病例回顾' },
      { locale: 'en', name: 'Case Review' },
    ], 'en')).toEqual([
      { locale: 'en', badge: 'EN', name: 'Case Review', isDefault: true },
      { locale: 'zh-CN', badge: 'ZH', name: '病例回顾', isDefault: false },
    ]);
  });

  it('shows default Chinese first when defaultLocale is zh-CN', () => {
    expect(resolveMultilingualNameEntries([
      { locale: 'en', name: 'Case Review' },
      { locale: 'zh-CN', name: '病例回顾' },
    ], 'zh-CN')).toEqual([
      { locale: 'zh-CN', badge: 'ZH', name: '病例回顾', isDefault: true },
      { locale: 'en', badge: 'EN', name: 'Case Review', isDefault: false },
    ]);
  });

  it('orders a third-language default first, then Chinese, then English', () => {
    expect(resolveMultilingualNameEntries([
      { locale: 'en', name: 'Case Review' },
      { locale: 'zh-CN', name: '病例回顾' },
      { locale: 'es', name: 'Revisión de caso' },
    ], 'es')).toEqual([
      { locale: 'es', badge: 'ES', name: 'Revisión de caso', isDefault: true },
      { locale: 'zh-CN', badge: 'ZH', name: '病例回顾', isDefault: false },
      { locale: 'en', badge: 'EN', name: 'Case Review', isDefault: false },
    ]);
  });

  it('deduplicates variants inside the same language family', () => {
    expect(resolveMultilingualNameEntries([
      { locale: 'zh-CN', name: '病例回顾' },
      { locale: 'zh-Hans', name: '病例回顾（简体）' },
      { locale: 'en-US', name: 'Case Review' },
      { locale: 'en-GB', name: 'Case Report' },
    ], 'en')).toEqual([
      { locale: 'en-US', badge: 'EN', name: 'Case Review', isDefault: true },
      { locale: 'zh-Hans', badge: 'ZH', name: '病例回顾（简体）', isDefault: false },
    ]);
  });

  it('prefers the exact default locale over a longer variant in the same family', () => {
    expect(resolveMultilingualNameEntries([
      { locale: 'en-GB', name: 'Case Report' },
      { locale: 'en', name: 'Case Review' },
    ], 'en')).toEqual([
      { locale: 'en', badge: 'EN', name: 'Case Review', isDefault: true },
    ]);
  });

  it('normalizes defaultLocale case and surrounding whitespace', () => {
    expect(resolveMultilingualNameEntries([
      { locale: 'EN', name: 'Case Review' },
      { locale: 'zh-CN', name: '病例回顾' },
    ], ' en ')).toEqual([
      { locale: 'EN', badge: 'EN', name: 'Case Review', isDefault: true },
      { locale: 'zh-CN', badge: 'ZH', name: '病例回顾', isDefault: false },
    ]);
  });

  it('deduplicates different locales with identical text (case-insensitive)', () => {
    expect(resolveMultilingualNameEntries([
      { locale: 'en', name: 'HONGYU' },
      { locale: 'zh-CN', name: 'hongyu' },
    ], 'en')).toEqual([
      { locale: 'en', badge: 'EN', name: 'HONGYU', isDefault: true },
    ]);
  });

  it('keeps a single entry when default language is also the only translation', () => {
    expect(resolveMultilingualNameEntries([
      { locale: 'en', name: 'Home Top' },
    ], 'en')).toEqual([
      { locale: 'en', badge: 'EN', name: 'Home Top', isDefault: true },
    ]);
  });
});

describe('formatMultilingualNameTag', () => {
  it('appends the secondary language name in parentheses', () => {
    expect(formatMultilingualNameTag(
      'Case Review',
      [
        { locale: 'en', name: 'Case Review' },
        { locale: 'zh-CN', name: '病例回顾' },
      ],
      'en',
      'case',
    )).toBe('Case Review (病例回顾)');
  });

  it('supports multiple secondary languages joined by slash when default is a third language', () => {
    expect(formatMultilingualNameTag(
      'Revisión de caso',
      [
        { locale: 'en', name: 'Case Review' },
        { locale: 'zh-CN', name: '病例回顾' },
        { locale: 'es', name: 'Revisión de caso' },
      ],
      'es',
      'case',
    )).toBe('Revisión de caso (病例回顾 / Case Review)');
  });

  it('only supplements Chinese and English for an English default locale', () => {
    expect(formatMultilingualNameTag(
      'Case Review',
      [
        { locale: 'en', name: 'Case Review' },
        { locale: 'zh-CN', name: '病例回顾' },
        { locale: 'es', name: 'Revisión de caso' },
      ],
      'en',
      'case',
    )).toBe('Case Review (病例回顾)');
  });

  it('falls back to the first resolved translation when primaryName is blank', () => {
    expect(formatMultilingualNameTag(
      '   ',
      [
        { locale: 'en', name: 'Industry Papers' },
        { locale: 'zh-CN', name: '行业论文' },
      ],
      'en',
      'paper',
    )).toBe('Industry Papers (行业论文)');
  });

  it('uses the default locale translation as the primary name so the pinned board matches other tabs', () => {
    expect(formatMultilingualNameTag(
      '首页置顶',
      [
        { locale: 'en', name: 'Top' },
        { locale: 'zh-CN', name: '置顶' },
      ],
      'en',
      'home-top',
    )).toBe('Top (置顶)');
  });

  it('uses the default locale name as primary when the default locale is Chinese', () => {
    expect(formatMultilingualNameTag(
      '首页置顶',
      [
        { locale: 'en', name: 'Top' },
        { locale: 'zh-CN', name: '置顶' },
      ],
      'zh-CN',
      'home-top',
    )).toBe('置顶 (Top)');
  });

  it('falls back to the key when there are no translations', () => {
    expect(formatMultilingualNameTag('首页置顶', [], 'en', 'home-top')).toBe('首页置顶 (home-top)');
  });

  it('falls back to the key when the only translation equals the primary name', () => {
    expect(formatMultilingualNameTag(
      '首页置顶',
      [{ locale: 'en', name: '首页置顶' }],
      'en',
      'home-top',
    )).toBe('首页置顶 (home-top)');
  });

  it('falls back to the key when all secondary names equal the primary name', () => {
    expect(formatMultilingualNameTag(
      'HONGYU',
      [
        { locale: 'en', name: 'HONGYU' },
        { locale: 'zh-CN', name: 'hongyu' },
      ],
      'en',
      'brand-key',
    )).toBe('HONGYU (brand-key)');
  });

  it('deduplicates secondary names before joining', () => {
    expect(formatMultilingualNameTag(
      'Case Review',
      [
        { locale: 'en', name: 'Case Review' },
        { locale: 'zh-CN', name: '病例回顾' },
        { locale: 'zh-Hans', name: '病例回顾' },
      ],
      'en',
      'case',
    )).toBe('Case Review (病例回顾)');
  });

  it('uses fallbackKey as primary when primaryName is blank and no translations exist', () => {
    expect(formatMultilingualNameTag('  ', [], 'en', 'unassigned')).toBe('unassigned (unassigned)');
  });
});
