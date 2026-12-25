import { describe, expect, it } from 'vitest';

import {
  pickTranslationForDisplay,
  pickTranslationForLocale,
  pickTranslationStrict,
  type TranslationLocaleRow,
} from '@/lib/pick-translation-for-display';

type Row = TranslationLocaleRow & { name: string };

describe('pickTranslationForDisplay', () => {
  it('returns null for an empty translation list', () => {
    expect(pickTranslationForDisplay<Row>([], 'en')).toBeNull();
  });

  it('picks the exact default locale regardless of creation time', () => {
    const rows: Row[] = [
      { locale: 'en', name: 'Case Review', createdAt: '2026-01-01T00:00:00Z' },
      { locale: 'zh-CN', name: '病例回顾', createdAt: '2025-01-01T00:00:00Z' },
    ];
    expect(pickTranslationForDisplay(rows, 'en')?.name).toBe('Case Review');
  });

  it('matches default locale case-insensitively and trims the requested locale', () => {
    const rows: Row[] = [
      { locale: 'zh-CN', name: '最早', createdAt: '2025-01-01T00:00:00Z' },
      { locale: 'EN', name: 'English', createdAt: '2026-01-01T00:00:00Z' },
    ];
    expect(pickTranslationForDisplay(rows, ' en ')?.name).toBe('English');
  });

  it('falls back to the earliest created translation when default locale is missing', () => {
    const rows: Row[] = [
      { locale: 'es', name: 'Spanish', createdAt: '2026-03-01T00:00:00Z' },
      { locale: 'zh-CN', name: '中文', createdAt: '2025-06-01T00:00:00Z' },
      { locale: 'de', name: 'Deutsch', createdAt: '2025-02-01T00:00:00Z' },
    ];
    expect(pickTranslationForDisplay(rows, 'en')?.name).toBe('Deutsch');
  });

  it('supports Date instances for createdAt fallback ordering', () => {
    const rows: Row[] = [
      { locale: 'es', name: 'Later', createdAt: new Date('2026-05-01T00:00:00Z') },
      { locale: 'de', name: 'Earlier', createdAt: new Date('2024-05-01T00:00:00Z') },
    ];
    expect(pickTranslationForDisplay(rows, 'en')?.name).toBe('Earlier');
  });

  it('treats missing createdAt as epoch 0 (earliest)', () => {
    const rows: Row[] = [
      { locale: 'es', name: 'Dated', createdAt: '2026-01-01T00:00:00Z' },
      { locale: 'de', name: 'Undated' },
    ];
    expect(pickTranslationForDisplay(rows, 'en')?.name).toBe('Undated');
  });

  it('treats an invalid createdAt string as epoch 0', () => {
    const rows: Row[] = [
      { locale: 'es', name: 'Dated', createdAt: '2026-01-01T00:00:00Z' },
      { locale: 'de', name: 'Invalid date', createdAt: 'not-a-date' },
    ];
    expect(pickTranslationForDisplay(rows, 'en')?.name).toBe('Invalid date');
  });

  it('handles all invalid createdAt values by returning the first row', () => {
    const rows: Row[] = [
      { locale: 'es', name: 'First', createdAt: 'broken' },
      { locale: 'de', name: 'Second', createdAt: 'also-broken' },
    ];
    expect(pickTranslationForDisplay(rows, 'en')?.name).toBe('First');
  });

  it('ignores a blank default locale and uses createdAt ordering', () => {
    const rows: Row[] = [
      { locale: 'zh-CN', name: 'Newer', createdAt: '2026-01-01T00:00:00Z' },
      { locale: 'es', name: 'Older', createdAt: '2024-01-01T00:00:00Z' },
    ];
    expect(pickTranslationForDisplay(rows, '   ')?.name).toBe('Older');
  });

  it('does not mutate the input array', () => {
    const rows: Row[] = [
      { locale: 'fr', name: 'Trois', createdAt: '2026-01-01T00:00:00Z' },
      { locale: 'de', name: 'Eins', createdAt: '2024-01-01T00:00:00Z' },
    ];
    pickTranslationForDisplay(rows, 'en');
    expect(rows.map((row) => row.locale)).toEqual(['fr', 'de']);
  });
});

describe('pickTranslationForLocale', () => {
  const rows: Row[] = [
    { locale: 'en', name: 'English', createdAt: '2026-01-01T00:00:00Z' },
    { locale: 'zh-CN', name: '中文', createdAt: '2025-01-01T00:00:00Z' },
    { locale: 'es', name: 'Español', createdAt: '2024-01-01T00:00:00Z' },
  ];

  it('picks the exact requested locale', () => {
    expect(pickTranslationForLocale(rows, 'zh-CN', 'en')?.name).toBe('中文');
  });

  it('matches requested locale case-insensitively with whitespace', () => {
    expect(pickTranslationForLocale(rows, ' ES ', 'en')?.name).toBe('Español');
  });

  it('falls back to the fallback locale when requested locale is missing', () => {
    expect(pickTranslationForLocale(rows, 'de', 'en')?.name).toBe('English');
  });

  it('falls back to earliest created row when both requested and fallback locales are missing', () => {
    expect(pickTranslationForLocale(rows, 'de', 'fr')?.name).toBe('Español');
  });

  it('falls back to earliest created row when requested locale is blank', () => {
    expect(pickTranslationForLocale(rows, '  ', 'fr')?.name).toBe('Español');
  });

  it('returns null for an empty list', () => {
    expect(pickTranslationForLocale([], 'en', 'zh-CN')).toBeNull();
  });
});

describe('pickTranslationStrict', () => {
  const rows: Row[] = [
    { locale: 'en', name: 'English', createdAt: '2026-01-01T00:00:00Z' },
    { locale: 'zh-CN', name: '中文', createdAt: '2025-01-01T00:00:00Z' },
  ];

  it('matches exact locale ignoring case and whitespace', () => {
    expect(pickTranslationStrict(rows, ' EN ')?.name).toBe('English');
    expect(pickTranslationStrict(rows, 'zh-cn')?.name).toBe('中文');
  });

  it('returns null when locale is blank even if rows exist', () => {
    expect(pickTranslationStrict(rows, '  ')).toBeNull();
    expect(pickTranslationStrict(rows, '')).toBeNull();
  });

  it('returns null without cross-language fallback', () => {
    expect(pickTranslationStrict(rows, 'es')).toBeNull();
  });

  it('returns null for an empty list', () => {
    expect(pickTranslationStrict([], 'en')).toBeNull();
  });
});
