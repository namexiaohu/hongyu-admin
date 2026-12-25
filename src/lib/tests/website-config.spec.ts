import { describe, expect, it } from 'vitest';

import {
  EMPTY_STOREFRONT_WEBSITE_CONFIG,
  adminWebsiteConfigPutSchema,
  cloneNavColumns,
  compactNavColumns,
  compactNavItems,
  compactPartnershipPageConfig,
  compactPrivacyPreferenceConfig,
  createNavId,
  defaultPartnershipPageConfig,
  emptyPrivacyPreferenceConfig,
  emptyPrivacyPreferenceLocale,
  getDefaultWebsiteNavColumns,
  hasNavLocaleContent,
  hasPrivacyPreferenceLocaleContent,
  isNavEnabled,
  isZhLocale,
  navEntityTranslations,
  resolveAdminFooterNavColumns,
  resolveNavEditorDraftName,
  resolveNavName,
  resolveStorefrontNavColumns,
  resolveStorefrontPrivacyPreference,
} from '@/lib/website-config';

describe('nav id and enabled helpers', () => {
  it('creates prefixed nav ids with a random suffix', () => {
    const first = createNavId('nav-item');
    const second = createNavId('nav-item');
    expect(first).toMatch(/^nav-item-[0-9a-z]+-[0-9a-z]{6}$/);
    expect(first).not.toBe(second);
  });

  it('treats enabled !== false as enabled', () => {
    expect(isNavEnabled(undefined)).toBe(true);
    expect(isNavEnabled(null)).toBe(true);
    expect(isNavEnabled({})).toBe(true);
    expect(isNavEnabled({ enabled: true })).toBe(true);
    expect(isNavEnabled({ enabled: false })).toBe(false);
  });

  it('recognizes zh locale families', () => {
    expect(isZhLocale('zh')).toBe(true);
    expect(isZhLocale(' ZH-CN ')).toBe(true);
    expect(isZhLocale('zh-Hans')).toBe(true);
    expect(isZhLocale('en')).toBe(false);
    expect(isZhLocale('')).toBe(false);
  });
});

describe('compactNavItems and compactNavColumns', () => {
  it('returns empty arrays for undefined input', () => {
    expect(compactNavItems(undefined)).toEqual([]);
    expect(compactNavColumns(undefined)).toEqual([]);
  });

  it('trims fields, generates fallback ids and drops empty locale copies', () => {
    const items = compactNavItems([
      {
        id: '  item-1  ',
        name: '  About Us  ',
        href: '  /about  ',
        locales: { en: { name: ' About ' }, es: { name: '   ' }, 'zh-CN': { name: '关于我们' } },
      },
      { id: '', name: '', href: '', locales: { en: { name: '  ' } } },
      { id: '', name: 'Patents', href: '/patents' },
    ]);
    expect(items).toEqual([
      {
        id: 'item-1',
        name: 'About Us',
        href: '/about',
        enabled: true,
        locales: { en: { name: 'About' }, 'zh-CN': { name: '关于我们' } },
      },
      {
        id: 'nav-item-3',
        name: 'Patents',
        href: '/patents',
        enabled: true,
      },
    ]);
  });

  it('omits locales property when all locale names are blank', () => {
    const [item] = compactNavItems([{ id: 'a', name: 'A', href: '', locales: { en: { name: '  ' } } }]);
    expect('locales' in item).toBe(false);
  });

  it('compacts nested items and preserves disabled flags', () => {
    const [column] = compactNavColumns([
      {
        id: 'col-1',
        name: ' Products ',
        enabled: false,
        locales: { en: { name: 'Products' } },
        items: [
          { id: ' ', name: ' Full series ', href: '/products', enabled: false },
          { id: '', name: '', href: '' },
        ],
      },
      { id: '', name: '', href: '', items: [] },
    ]);
    expect(column).toEqual({
      id: 'col-1',
      name: 'Products',
      href: '',
      enabled: false,
      locales: { en: { name: 'Products' } },
      items: [
        { id: 'nav-item-1', name: 'Full series', href: '/products', enabled: false },
      ],
    });
  });
});

describe('cloneNavColumns and resolveAdminFooterNavColumns', () => {
  const header = [{
    id: 'h1',
    name: 'Header',
    href: '',
    enabled: true,
    locales: { en: { name: 'Header EN' } },
    items: [{
      id: 'i1',
      name: 'Item',
      href: '/item',
      enabled: true,
      locales: { en: { name: 'Item EN' } },
    }],
  }];

  it('deep-clones columns, items and locales', () => {
    const cloned = cloneNavColumns(header);
    expect(cloned).toEqual(header);
    expect(cloned).not.toBe(header);
    expect(cloned[0]).not.toBe(header[0]);
    expect(cloned[0].items[0]).not.toBe(header[0].items[0]);
    expect(cloned[0].locales).not.toBe(header[0].locales);
    expect(cloned[0].items[0].locales).not.toBe(header[0].items[0].locales);
  });

  it('uses stored footer columns when present', () => {
    const footer = [{ id: 'f1', name: 'Footer', href: '/footer', enabled: true, items: [] }];
    expect(resolveAdminFooterNavColumns(header, footer)).toEqual([
      { id: 'f1', name: 'Footer', href: '/footer', enabled: true, items: [] },
    ]);
  });

  it('falls back to a clone of header columns when footer is empty', () => {
    const result = resolveAdminFooterNavColumns(header, []);
    expect(result).toEqual(header);
    expect(result[0]).not.toBe(header[0]);
  });

  it('returns an empty array when both header and footer are empty', () => {
    expect(resolveAdminFooterNavColumns(undefined, undefined)).toEqual([]);
  });
});

describe('resolveNavName, navEntityTranslations and editor draft resolvers', () => {
  const entity = {
    name: '企业介绍',
    locales: {
      en: { name: 'About Us' },
      'zh-CN': { name: '公司介绍' },
      es: { name: '   ' },
    },
  };

  it('resolves exact locale copy first', () => {
    expect(resolveNavName(entity, 'en')).toBe('About Us');
    expect(resolveNavName(entity, 'zh-CN')).toBe('公司介绍');
  });

  it('matches locale by primary language subtag', () => {
    expect(resolveNavName(entity, 'en-US')).toBe('About Us');
    expect(resolveNavName(entity, 'zh-Hans')).toBe('公司介绍');
  });

  it('falls back to canonical Chinese name only for zh locales', () => {
    expect(resolveNavName({ name: '企业介绍', locales: { en: { name: 'About Us' } } }, 'zh-TW')).toBe('企业介绍');
    expect(resolveNavName({ name: '企业介绍', locales: { en: { name: 'About Us' } } }, 'de')).toBe('');
    expect(resolveNavName({ name: '  ', locales: {} }, 'zh')).toBe('');
  });

  it('merges JSONB locales with the top-level Chinese name without duplication', () => {
    expect(navEntityTranslations(entity)).toEqual([
      { locale: 'en', name: 'About Us' },
      { locale: 'zh-CN', name: '公司介绍' },
    ]);
    expect(navEntityTranslations({ name: '企业介绍', locales: { en: { name: 'About Us' } } })).toEqual([
      { locale: 'en', name: 'About Us' },
      { locale: 'zh-CN', name: '企业介绍' },
    ]);
  });

  it('filters blank names in navEntityTranslations', () => {
    expect(navEntityTranslations({ name: '', locales: { en: { name: '  ' }, de: { name: 'Über uns' } } }))
      .toEqual([{ locale: 'de', name: 'Über uns' }]);
  });

  it('resolves editor draft names using locale or default locale fallback', () => {
    expect(resolveNavEditorDraftName(entity, 'en', 'en')).toBe('About Us');
    expect(resolveNavEditorDraftName(entity, 'zh-CN', 'en')).toBe('公司介绍');
    expect(resolveNavEditorDraftName({ name: '企业介绍', locales: {} }, 'en', 'en')).toBe('企业介绍');
    expect(resolveNavEditorDraftName({ name: '企业介绍', locales: {} }, 'de', 'en')).toBe('');
    expect(resolveNavEditorDraftName(null, 'en', 'en')).toBe('');
    expect(resolveNavEditorDraftName(undefined, 'en', 'en')).toBe('');
  });

  it('reports whether a locale has editor draft content', () => {
    expect(hasNavLocaleContent(entity, 'en', 'en')).toBe(true);
    expect(hasNavLocaleContent({ name: '企业介绍', locales: {} }, 'en', 'en')).toBe(true);
    expect(hasNavLocaleContent({ name: '企业介绍', locales: {} }, 'de', 'en')).toBe(false);
    expect(hasNavLocaleContent(null, 'en', 'en')).toBe(false);
  });
});

describe('resolveStorefrontNavColumns', () => {
  it('filters disabled columns and items and drops entries without a resolved name', () => {
    const columns = [
      {
        id: 'c1',
        name: 'Products',
        href: '',
        enabled: true,
        locales: { en: { name: 'Products' } },
        items: [
          { id: 'i0', name: 'Products', href: '', enabled: true },
          {
            id: 'i1',
            name: '全系列',
            href: '/products',
            enabled: true,
            locales: { en: { name: 'Full series' } },
          },
          { id: 'i2', name: 'Disabled', href: '/disabled', enabled: false },
          { id: 'i3', name: 'No href', href: '', enabled: true },
          { id: 'i4', name: '', href: '/no-name', enabled: true },
        ],
      },
      { id: 'c2', name: 'Hidden', href: '/hidden', enabled: false, items: [] },
      { id: 'c3', name: '', href: '/no-name', enabled: true, items: [] },
    ];
    expect(resolveStorefrontNavColumns(columns, 'en')).toEqual([
      {
        id: 'c1',
        href: '',
        name: 'Products',
        items: [{ id: 'i1', href: '/products', name: 'Full series' }],
      },
    ]);
  });

  it('drops columns whose name is not translated in the requested locale', () => {
    expect(resolveStorefrontNavColumns([
      {
        id: 'c1',
        name: '中文栏目',
        href: '/zh',
        enabled: true,
        items: [{ id: 'i1', name: '中文条目', href: '/zh/1', enabled: true }],
      },
    ], 'en')).toEqual([]);
  });

  it('returns an empty array for undefined input', () => {
    expect(resolveStorefrontNavColumns(undefined, 'en')).toEqual([]);
  });

  it('provides default website nav columns with zh and en titles', () => {
    const columns = getDefaultWebsiteNavColumns();
    expect(columns.length).toBeGreaterThan(0);
    expect(columns.some((column) => column.locales?.en?.name)).toBe(true);
    expect(columns.every((column) => resolveNavName(column, 'zh-CN'))).toBe(true);
  });
});

describe('privacy preference and partnership config helpers', () => {
  it('creates empty locale and config objects', () => {
    expect(emptyPrivacyPreferenceLocale()).toEqual({ title: '', summary: '', detailHtml: '' });
    expect(emptyPrivacyPreferenceConfig()).toEqual({ locales: {} });
    expect(defaultPartnershipPageConfig()).toEqual({ showSummaryPoints: true });
  });

  it('compacts privacy preference locales and drops blank entries', () => {
    expect(compactPrivacyPreferenceConfig({
      locales: {
        en: { title: '  Privacy  ', summary: '  Summary ', detailHtml: '  <p>Hi</p> ' },
        es: { title: '  ', summary: '', detailHtml: '' },
        de: { title: '', summary: 'Nur Zusammenfassung', detailHtml: '' },
      },
    })).toEqual({
      locales: {
        en: { title: 'Privacy', summary: 'Summary', detailHtml: '<p>Hi</p>' },
        de: { title: '', summary: 'Nur Zusammenfassung', detailHtml: '' },
      },
    });
    expect(compactPrivacyPreferenceConfig(undefined)).toEqual({ locales: {} });
    expect(compactPrivacyPreferenceConfig(null)).toEqual({ locales: {} });
  });

  it('resolves exact and primary-subtag privacy preference locales', () => {
    const config = {
      locales: {
        'zh-CN': { title: '隐私偏好', summary: '说明', detailHtml: '' },
        en: { title: 'Privacy', summary: '', detailHtml: '' },
      },
    };
    expect(resolveStorefrontPrivacyPreference(config, 'zh-CN')?.title).toBe('隐私偏好');
    expect(resolveStorefrontPrivacyPreference(config, 'zh-Hans')?.title).toBe('隐私偏好');
    expect(resolveStorefrontPrivacyPreference(config, 'en')?.title).toBe('Privacy');
    expect(resolveStorefrontPrivacyPreference(config, 'de')).toBeNull();
  });

  it('returns null and false for blank or unknown locale copies', () => {
    const config = { locales: { en: { title: '  ', summary: '', detailHtml: '' } } };
    expect(resolveStorefrontPrivacyPreference(config, 'en')).toBeNull();
    expect(hasPrivacyPreferenceLocaleContent(config, 'en')).toBe(false);
    expect(hasPrivacyPreferenceLocaleContent(undefined, 'en')).toBe(false);
    expect(hasPrivacyPreferenceLocaleContent({ locales: { en: { title: 'Privacy', summary: '', detailHtml: '' } } }, 'en')).toBe(true);
  });

  it.each([
    [undefined, { showSummaryPoints: true }],
    [null, { showSummaryPoints: true }],
    ['invalid', { showSummaryPoints: true }],
    [{}, { showSummaryPoints: true }],
    [{ showSummaryPoints: 'yes' }, { showSummaryPoints: true }],
    [{ showSummaryPoints: false }, { showSummaryPoints: false }],
    [{ showSummaryPoints: true }, { showSummaryPoints: true }],
  ])('compacts partnership config %s', (input, expected) => {
    expect(compactPartnershipPageConfig(input)).toEqual(expected);
  });

  it('exports an empty storefront website config with default partnership', () => {
    expect(EMPTY_STOREFRONT_WEBSITE_CONFIG).toMatchObject({
      locale: '',
      headerNavColumns: [],
      footerNavColumns: [],
      privacyPreference: null,
      partnership: { showSummaryPoints: true },
    });
  });
});

describe('adminWebsiteConfigPutSchema', () => {
  it('accepts a minimal valid config', () => {
    expect(adminWebsiteConfigPutSchema.safeParse({}).success).toBe(true);
  });

  it('rejects a non-boolean showSummaryPoints in partnership', () => {
    expect(adminWebsiteConfigPutSchema.safeParse({ partnership: { showSummaryPoints: 'no' } }).success).toBe(false);
  });
});

describe('defensive nullish branches', () => {
  it('compacts nav items with missing name, href and locale copy', () => {
    const rows = [{
      id: 'item',
      name: undefined,
      href: '/keep',
      locales: { en: undefined },
    }] as unknown as Parameters<typeof compactNavItems>[0];
    expect(compactNavItems(rows)).toEqual([{ id: 'item', href: '/keep', name: '', enabled: true }]);
  });

  it('compacts nav items with undefined href when a name is present', () => {
    const rows = [{
      id: 'a',
      name: 'A',
      href: undefined,
      locales: { en: { name: 'A' } },
    }] as unknown as Parameters<typeof compactNavItems>[0];
    expect(compactNavItems(rows)).toEqual([
      { id: 'a', name: 'A', href: '', enabled: true, locales: { en: { name: 'A' } } },
    ]);
  });

  it('compacts nav columns with missing href and locale copy', () => {
    const rows = [{
      id: 'col',
      name: undefined,
      href: '/keep',
      locales: { en: undefined },
      items: [],
    }] as unknown as Parameters<typeof compactNavColumns>[0];
    expect(compactNavColumns(rows)).toEqual([{ id: 'col', href: '/keep', name: '', enabled: true, items: [] }]);
  });

  it('clones undefined and columns without locales', () => {
    expect(cloneNavColumns(undefined)).toEqual([]);
    expect(cloneNavColumns([{ id: 'c', name: 'C', href: '/c', enabled: true, items: [] }]))
      .toEqual([{ id: 'c', name: 'C', href: '/c', enabled: true, items: [] }]);
  });

  it('guards localeKeysMatch against subtags and missing locales', () => {
    expect(resolveNavName({ name: '中文', locales: undefined }, 'zh-CN')).toBe('中文');
    expect(resolveNavName({ name: '中文', locales: { en: { name: 'English' } } }, '-en')).toBe('');
    expect(resolveNavName({ name: '中文', locales: { en: { name: 'English' } } }, 'en')).toBe('English');
  });

  it('merges translations when entity has no locales map', () => {
    expect(navEntityTranslations({ name: '企业介绍', locales: undefined }))
      .toEqual([{ locale: 'zh-CN', name: '企业介绍' }]);
  });

  it('resolves storefront columns with missing href', () => {
    const columns = [{
      id: 'c1',
      name: 'About',
      enabled: true,
      locales: { en: { name: 'About' } },
      items: [{
        id: 'i1',
        name: 'Company',
        href: '/about/company',
        enabled: true,
        locales: { en: { name: 'Company' } },
      }],
    }] as unknown as Parameters<typeof resolveStorefrontNavColumns>[0];
    expect(resolveStorefrontNavColumns(columns, 'en')).toEqual([
      { id: 'c1', href: '', name: 'About', items: [{ id: 'i1', href: '/about/company', name: 'Company' }] },
    ]);
  });

  it('compacts privacy preference with undefined locale copy', () => {
    expect(compactPrivacyPreferenceConfig({ locales: { en: undefined } } as unknown as Parameters<typeof compactPrivacyPreferenceConfig>[0]))
      .toEqual({ locales: {} });
  });

  it('resolves privacy preference with missing fields and undefined config', () => {
    expect(resolveStorefrontPrivacyPreference(undefined, 'en')).toBeNull();
    expect(resolveStorefrontPrivacyPreference({ locales: { en: {} } } as unknown as Parameters<typeof resolveStorefrontPrivacyPreference>[0], 'en'))
      .toBeNull();
    expect(resolveStorefrontPrivacyPreference({
      locales: { 'en-US': undefined },
    } as unknown as Parameters<typeof resolveStorefrontPrivacyPreference>[0], 'en'))
      .toBeNull();
    expect(hasPrivacyPreferenceLocaleContent(undefined, 'en')).toBe(false);
  });
});
