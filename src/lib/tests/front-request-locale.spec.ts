import { describe, expect, it, vi } from 'vitest';

import { DEFAULT_LOCALE, LOCALE_REQUEST_HEADER } from '@/lib/i18n';
import { resolveFrontRequestLocale, resolveLocaleValue } from '@/lib/front-request-locale';
import { getDefaultSiteLanguageCode } from '@/server/admin/site-locale';

vi.mock('@/server/admin/site-locale', () => ({
  getDefaultSiteLanguageCode: vi.fn(async () => 'en'),
}));

function fakeRequest(headers: Record<string, string> = {}, queryLocale?: string) {
  return {
    headers: new Headers(headers),
    nextUrl: {
      searchParams: new URLSearchParams(queryLocale ? { locale: queryLocale } : {}),
    },
  } as Parameters<typeof resolveFrontRequestLocale>[0];
}

describe('resolveFrontRequestLocale', () => {
  it('prefers the locale header over the query parameter', async () => {
    vi.mocked(getDefaultSiteLanguageCode).mockResolvedValue('en');
    expect(await resolveFrontRequestLocale(fakeRequest(
      { [LOCALE_REQUEST_HEADER]: ' zh-CN ' },
      'es',
    ))).toBe('zh-CN');
  });

  it('uses the query parameter when the header is absent', async () => {
    vi.mocked(getDefaultSiteLanguageCode).mockResolvedValue('en');
    expect(await resolveFrontRequestLocale(fakeRequest({}, ' de '))).toBe('de');
  });

  it('falls back to query parameter when the header is blank', async () => {
    vi.mocked(getDefaultSiteLanguageCode).mockResolvedValue('en');
    expect(await resolveFrontRequestLocale(fakeRequest(
      { [LOCALE_REQUEST_HEADER]: '   ' },
      'es',
    ))).toBe('es');
  });

  it('falls back to the configured site default locale when no locale is requested', async () => {
    vi.mocked(getDefaultSiteLanguageCode).mockResolvedValue('zh-CN');
    expect(await resolveFrontRequestLocale(fakeRequest())).toBe('zh-CN');
  });

  it('trims the requested header locale', async () => {
    vi.mocked(getDefaultSiteLanguageCode).mockResolvedValue('en');
    expect(await resolveFrontRequestLocale(fakeRequest({ [LOCALE_REQUEST_HEADER]: '  es  ' }))).toBe('es');
  });
});

describe('resolveLocaleValue', () => {
  it('returns trimmed value when non-blank', () => {
    expect(resolveLocaleValue('  zh-CN  ')).toBe('zh-CN');
    expect(resolveLocaleValue('en')).toBe('en');
  });

  it('returns DEFAULT_LOCALE for blank, null or undefined values', () => {
    expect(resolveLocaleValue()).toBe(DEFAULT_LOCALE);
    expect(resolveLocaleValue(null)).toBe(DEFAULT_LOCALE);
    expect(resolveLocaleValue('')).toBe(DEFAULT_LOCALE);
    expect(resolveLocaleValue('   ')).toBe(DEFAULT_LOCALE);
  });
});
