import { z } from 'zod';

import { localeFamily, type NamedTranslation } from '@/lib/multilingual-name';
import {
  compactListHeroBoards,
  createEmptyListHeroBoards,
  listHeroBoardsPutSchema,
  resolveStorefrontListHeroBoards,
  type AdminListHeroBoard,
  type AdminListHeroBoardsRecord,
  type ListHeroBoardKey,
  type ListHeroBoardsRecord,
  type StorefrontListHeroBoard,
  type StorefrontListHeroBoardsRecord,
} from '@/lib/list-hero-board';

export type {
  AdminListHeroBoard,
  AdminListHeroBoardsRecord,
  ListHeroBoardKey,
  ListHeroBoardsRecord,
  StorefrontListHeroBoard,
  StorefrontListHeroBoardsRecord,
};

export type NavItemLocale = { name: string };
export type NavColumnLocale = { name: string };

export type NavItem = {
  id: string;
  href: string;
  name: string;
  /** When false, hidden on storefront. Missing/undefined means enabled. */
  enabled?: boolean;
  locales?: Record<string, NavItemLocale>;
};

export type NavColumn = {
  id: string;
  /** Optional top-level link; when set (often with empty items), header renders as a direct `<a>`. */
  href?: string;
  name: string;
  /** When false, whole column (and its items) hidden on storefront. Missing/undefined means enabled. */
  enabled?: boolean;
  items: NavItem[];
  locales?: Record<string, NavColumnLocale>;
};

export type PrivacyPreferenceLocaleCopy = {
  title: string;
  summary: string;
  detailHtml: string;
};

export type PrivacyPreferenceConfig = {
  locales: Record<string, PrivacyPreferenceLocaleCopy>;
};

export type PartnershipPageConfig = {
  showSummaryPoints: boolean;
};

export type StorefrontPrivacyPreference = {
  title: string;
  summary: string;
  detailHtml: string;
};

export type AdminWebsiteConfig = {
  id: string;
  headerNavColumns: NavColumn[];
  footerNavColumns: NavColumn[];
  listHeroBoards: AdminListHeroBoardsRecord;
  privacyPreference: PrivacyPreferenceConfig;
  partnership: PartnershipPageConfig;
  createdAt: string;
  updatedAt: string;
};

export type StorefrontNavItem = {
  id: string;
  href: string;
  name: string;
};

export type StorefrontNavColumn = {
  id: string;
  href: string;
  name: string;
  items: StorefrontNavItem[];
};

export type StorefrontWebsiteConfig = {
  locale: string;
  headerNavColumns: StorefrontNavColumn[];
  footerNavColumns: StorefrontNavColumn[];
  listHeroBoards: StorefrontListHeroBoardsRecord;
  privacyPreference: StorefrontPrivacyPreference | null;
  partnership: PartnershipPageConfig;
};

const navItemLocaleSchema = z.object({
  name: z.string().optional().default(''),
});

const navItemSchema = z.object({
  id: z.string().optional().default(''),
  href: z.string().optional().default(''),
  name: z.string().optional().default(''),
  enabled: z.boolean().optional().default(true),
  locales: z.record(z.string(), navItemLocaleSchema).optional(),
});

const navColumnLocaleSchema = z.object({
  name: z.string().optional().default(''),
});

const navColumnSchema = z.object({
  id: z.string().optional().default(''),
  href: z.string().optional().default(''),
  name: z.string().optional().default(''),
  enabled: z.boolean().optional().default(true),
  items: z.array(navItemSchema).optional().default([]),
  locales: z.record(z.string(), navColumnLocaleSchema).optional(),
});

const privacyPreferenceLocaleSchema = z.object({
  title: z.string().optional().default(''),
  summary: z.string().optional().default(''),
  detailHtml: z.string().optional().default(''),
});

const privacyPreferenceConfigSchema = z.object({
  locales: z.record(z.string(), privacyPreferenceLocaleSchema).optional().default({}),
});

const partnershipPageConfigSchema = z.object({
  showSummaryPoints: z.boolean().optional().default(true),
});

export const adminWebsiteConfigPutSchema = z.object({
  headerNavColumns: z.array(navColumnSchema).optional(),
  footerNavColumns: z.array(navColumnSchema).optional(),
  listHeroBoards: listHeroBoardsPutSchema.optional(),
  privacyPreference: privacyPreferenceConfigSchema.optional(),
  partnership: partnershipPageConfigSchema.optional(),
});

export type AdminWebsiteConfigPutInput = z.infer<typeof adminWebsiteConfigPutSchema>;

export function createNavId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function isNavEnabled(row: { enabled?: boolean } | null | undefined): boolean {
  return row?.enabled !== false;
}

export function compactNavItems(rows: NavItem[] | undefined): NavItem[] {
  return (rows ?? [])
    .map((row, index) => {
      const locales = Object.fromEntries(
        Object.entries(row.locales ?? {})
          .map(([locale, copy]) => [locale, { name: copy?.name?.trim() ?? '' }] as const)
          .filter(([, copy]) => Boolean(copy.name)),
      );
      return {
        id: row.id?.trim() || `nav-item-${index + 1}`,
        href: row.href?.trim() ?? '',
        name: row.name?.trim() ?? '',
        enabled: isNavEnabled(row),
        ...(Object.keys(locales).length ? { locales } : {}),
      };
    })
    .filter((row) => row.name || row.href || Object.keys(row.locales ?? {}).length);
}

export function compactNavColumns(rows: NavColumn[] | undefined): NavColumn[] {
  return (rows ?? [])
    .map((row, index) => {
      const locales = Object.fromEntries(
        Object.entries(row.locales ?? {})
          .map(([locale, copy]) => [locale, { name: copy?.name?.trim() ?? '' }] as const)
          .filter(([, copy]) => Boolean(copy.name)),
      );
      return {
        id: row.id?.trim() || `nav-column-${index + 1}`,
        href: row.href?.trim() ?? '',
        name: row.name?.trim() ?? '',
        enabled: isNavEnabled(row),
        items: compactNavItems(row.items),
        ...(Object.keys(locales).length ? { locales } : {}),
      };
    })
    .filter((row) => row.name || row.href || row.items.length || Object.keys(row.locales ?? {}).length);
}

/** Deep clone nav columns including nested items and locales. */
export function cloneNavColumns(rows: NavColumn[] | undefined): NavColumn[] {
  return compactNavColumns(rows).map((column) => ({
    ...column,
    items: column.items.map((item) => ({
      ...item,
      ...(item.locales ? { locales: { ...item.locales } } : {}),
    })),
    ...(column.locales ? { locales: { ...column.locales } } : {}),
  }));
}

/** Footer nav: use stored footer; if empty but header has data, clone header (upgrade fallback). */
export function resolveAdminFooterNavColumns(header: NavColumn[] | undefined, footer: NavColumn[] | undefined): NavColumn[] {
  const compactedFooter = compactNavColumns(footer);
  if (compactedFooter.length) return compactedFooter;
  const compactedHeader = compactNavColumns(header);
  if (compactedHeader.length) return cloneNavColumns(compactedHeader);
  return [];
}

function localeKeysMatch(left: string, right: string) {
  const a = left.trim().toLowerCase();
  const b = right.trim().toLowerCase();
  if (a === b) return true;
  const ap = a.split('-')[0];
  const bp = b.split('-')[0];
  return Boolean(ap && bp && ap === bp);
}

export function isZhLocale(code: string) {
  const normalized = code.trim().toLowerCase();
  return normalized === 'zh' || normalized.startsWith('zh-');
}

function localeCopyName(
  entity: { name: string; locales?: Record<string, { name?: string }> },
  locale: string,
) {
  const exact = entity.locales?.[locale]?.name?.trim();
  if (exact) return exact;
  const match = Object.entries(entity.locales ?? {}).find(([key, copy]) => (
    localeKeysMatch(key, locale) && Boolean(copy?.name?.trim())
  ));
  return match?.[1]?.name?.trim() || '';
}

/**
 * Storefront label resolution.
 * - zh*: locales first, then top-level `name` (canonical Chinese storage)
 * - other locales: locales only — never fall back to Chinese `name`
 */
export function resolveNavName(
  entity: { name: string; locales?: Record<string, { name?: string }> },
  locale: string,
) {
  const fromLocales = localeCopyName(entity, locale);
  if (fromLocales) return fromLocales;
  if (isZhLocale(locale)) return entity.name?.trim() || '';
  return '';
}

/** 后台列表展示用：合并 JSONB locales 与顶层中文 name，供 AdminMultilingualName 使用。 */
export function navEntityTranslations(
  entity: { name: string; locales?: Record<string, { name?: string }> },
): NamedTranslation[] {
  const entries = Object.entries(entity.locales ?? {})
    .map(([locale, copy]) => ({ locale, name: copy?.name?.trim() ?? '' }))
    .filter((item) => item.name);
  // 顶层 name 是中文规范存储；仅当 locales 中缺少中文条目时补充，避免同名覆盖
  if (entity.name?.trim() && !entries.some((item) => localeFamily(item.locale) === 'zh')) {
    entries.push({ locale: 'zh-CN', name: entity.name.trim() });
  }
  return entries;
}

/** Admin editor draft: zh / default language may read top-level `name` when locales lack that key. */
export function resolveNavEditorDraftName(
  entity: { name: string; locales?: Record<string, { name?: string }> } | null | undefined,
  locale: string,
  defaultLocale: string,
) {
  if (!entity) return '';
  const fromLocales = localeCopyName(entity, locale);
  if (fromLocales) return fromLocales;
  if (isZhLocale(locale) || localeKeysMatch(locale, defaultLocale)) {
    return entity.name?.trim() || '';
  }
  return '';
}

export function hasNavLocaleContent(
  entity: { name: string; locales?: Record<string, { name?: string }> } | null | undefined,
  locale: string,
  defaultLocale: string,
) {
  if (!entity) return false;
  return Boolean(resolveNavEditorDraftName(entity, locale, defaultLocale));
}

export function resolveStorefrontNavColumns(raw: NavColumn[] | undefined, locale: string): StorefrontNavColumn[] {
  return compactNavColumns(raw)
    .filter((column) => isNavEnabled(column))
    .map((column) => ({
      id: column.id,
      href: column.href?.trim() ?? '',
      name: resolveNavName(column, locale),
      items: column.items
        .filter((item) => isNavEnabled(item))
        .map((item) => ({
          id: item.id,
          href: item.href,
          name: resolveNavName(item, locale),
        }))
        .filter((item) => item.name && item.href),
    }))
    .filter((column) => column.name && (column.href || column.items.length));
}

/** Seed navigation aligned with storefront footer structure (zh default + en/es titles). */
export function getDefaultWebsiteNavColumns(): NavColumn[] {
  return [
    {
      id: 'nav-hongyu',
      name: '竑宇医疗',
      locales: {
        en: { name: 'Hongyu Medical' },
        es: { name: 'Hongyu Medical' },
      },
      items: [
        {
          id: 'nav-hongyu-about',
          href: '/about',
          name: '企业介绍',
          locales: { en: { name: 'About Us' }, es: { name: 'Sobre nosotros' } },
        },
        {
          id: 'nav-hongyu-patents',
          href: '/patents',
          name: '技术专利',
          locales: { en: { name: 'Patents' }, es: { name: 'Patentes' } },
        },
        {
          id: 'nav-hongyu-history',
          href: '/history',
          name: '发展历程',
          locales: { en: { name: 'Our History' }, es: { name: 'Nuestra historia' } },
        },
      ],
    },
    {
      id: 'nav-solutions',
      name: '解决方案',
      locales: {
        en: { name: 'Solutions' },
        es: { name: 'Soluciones' },
      },
      items: [
        {
          id: 'nav-solutions-vclamp',
          href: '/solutions/v-clamp',
          name: 'V-CLAMP',
          locales: { en: { name: 'V-CLAMP' }, es: { name: 'V-CLAMP' } },
        },
        {
          id: 'nav-solutions-sports',
          href: '/solutions/sports-medicine',
          name: '运动医学',
          locales: { en: { name: 'Sports Medicine' }, es: { name: 'Medicina deportiva' } },
        },
        {
          id: 'nav-solutions-cardio',
          href: '/solutions/pacemaker',
          name: '心脏起搏器',
          locales: { en: { name: 'Cardiac Pacemakers' }, es: { name: 'Marcapasos cardíacos' } },
        },
        {
          id: 'nav-solutions-pipeline',
          href: '/solutions/in-research',
          name: '在研产品',
          locales: { en: { name: 'Pipeline' }, es: { name: 'Productos en desarrollo' } },
        },
      ],
    },
    {
      id: 'nav-global',
      name: '全球布局',
      locales: {
        en: { name: 'Global Presence' },
        es: { name: 'Presencia global' },
      },
      items: [
        {
          id: 'nav-global-surgeons',
          href: '/surgeons',
          name: '认证术者',
          locales: { en: { name: 'Certified Surgeons' }, es: { name: 'Cirujanos certificados' } },
        },
        {
          id: 'nav-global-centers',
          href: '/centers',
          name: '合作中心',
          locales: { en: { name: 'Partner Centers' }, es: { name: 'Centros colaboradores' } },
        },
      ],
    },
    {
      id: 'nav-insights',
      name: '前沿资讯',
      locales: {
        en: { name: 'Insights' },
        es: { name: 'Perspectivas' },
      },
      items: [
        {
          id: 'nav-insights-case',
          href: '/insights?category=case',
          name: '病例回顾',
          locales: { en: { name: 'Case Reviews' }, es: { name: 'Revisión de casos' } },
        },
        {
          id: 'nav-insights-paper',
          href: '/insights?category=paper',
          name: '行业论文',
          locales: { en: { name: 'Industry Papers' }, es: { name: 'Artículos del sector' } },
        },
        {
          id: 'nav-insights-experience',
          href: '/insights?category=experience',
          name: '术者经验',
          locales: { en: { name: 'Surgeon Insights' }, es: { name: 'Experiencia quirúrgica' } },
        },
      ],
    },
    {
      id: 'nav-education',
      name: '持续教育',
      locales: {
        en: { name: 'Continuing Education' },
        es: { name: 'Educación continua' },
      },
      items: [
        {
          id: 'nav-education-course',
          href: '/course',
          name: '录播课程',
          locales: { en: { name: 'Recorded Courses' }, es: { name: 'Cursos grabados' } },
        },
        {
          id: 'nav-education-training',
          href: '/training',
          name: '培训计划',
          locales: { en: { name: 'Training Programs' }, es: { name: 'Programas de formación' } },
        },
        {
          id: 'nav-education-summit',
          href: '/summit',
          name: '行业峰会',
          locales: { en: { name: 'Industry Summit' }, es: { name: 'Cumbre del sector' } },
        },
        {
          id: 'nav-education-market-events',
          href: '/market-events',
          name: '市场活动',
          locales: { en: { name: 'Market Events' }, es: { name: 'Eventos de mercado' } },
        },
      ],
    },
    {
      id: 'nav-contact',
      name: '联系我们',
      locales: {
        en: { name: 'Contact Us' },
        es: { name: 'Contáctenos' },
      },
      items: [
        {
          id: 'nav-contact-company',
          href: '/company',
          name: '企业信息',
          locales: { en: { name: 'Company Info' }, es: { name: 'Información corporativa' } },
        },
        {
          id: 'nav-contact-contact',
          href: '/contact',
          name: '联系我们',
          locales: { en: { name: 'Contact Us' }, es: { name: 'Contáctenos' } },
        },
        {
          id: 'nav-contact-partnership',
          href: '/partnership',
          name: '商务合作',
          locales: { en: { name: 'Business Partnership' }, es: { name: 'Cooperación comercial' } },
        },
        {
          id: 'nav-contact-media',
          href: '/media',
          name: '海外媒体',
          locales: { en: { name: 'Overseas Media' }, es: { name: 'Medios internacionales' } },
        },
      ],
    },
  ];
}

export function emptyPrivacyPreferenceLocale(): PrivacyPreferenceLocaleCopy {
  return { title: '', summary: '', detailHtml: '' };
}

export function emptyPrivacyPreferenceConfig(): PrivacyPreferenceConfig {
  return { locales: {} };
}

export function compactPrivacyPreferenceConfig(
  input: PrivacyPreferenceConfig | null | undefined,
): PrivacyPreferenceConfig {
  const locales = Object.fromEntries(
    Object.entries(input?.locales ?? {})
      .map(([locale, copy]) => {
        const next: PrivacyPreferenceLocaleCopy = {
          title: copy?.title?.trim() ?? '',
          summary: copy?.summary?.trim() ?? '',
          detailHtml: copy?.detailHtml?.trim() ?? '',
        };
        return [locale, next] as const;
      })
      .filter(([, copy]) => Boolean(copy.title || copy.summary || copy.detailHtml)),
  );
  return { locales };
}

function pickPrivacyPreferenceLocale(
  config: PrivacyPreferenceConfig | null | undefined,
  locale: string,
): PrivacyPreferenceLocaleCopy | null {
  const locales = config?.locales ?? {};
  const exact = locales[locale];
  if (exact) {
    const title = exact.title?.trim() ?? '';
    const summary = exact.summary?.trim() ?? '';
    const detailHtml = exact.detailHtml?.trim() ?? '';
    if (title || summary || detailHtml) {
      return { title, summary, detailHtml };
    }
    return null;
  }
  const match = Object.entries(locales).find(([key]) => localeKeysMatch(key, locale));
  if (!match) return null;
  const copy = match[1];
  const title = copy?.title?.trim() ?? '';
  const summary = copy?.summary?.trim() ?? '';
  const detailHtml = copy?.detailHtml?.trim() ?? '';
  if (!title && !summary && !detailHtml) return null;
  return { title, summary, detailHtml };
}

/** Storefront: only the requested locale — no cross-language content fallback. */
export function resolveStorefrontPrivacyPreference(
  config: PrivacyPreferenceConfig | null | undefined,
  locale: string,
): StorefrontPrivacyPreference | null {
  return pickPrivacyPreferenceLocale(config, locale);
}

export function defaultPartnershipPageConfig(): PartnershipPageConfig {
  return { showSummaryPoints: true };
}

export function compactPartnershipPageConfig(value: unknown): PartnershipPageConfig {
  if (!value || typeof value !== 'object') return defaultPartnershipPageConfig();
  const showSummaryPoints = (value as { showSummaryPoints?: unknown }).showSummaryPoints;
  if (typeof showSummaryPoints !== 'boolean') return defaultPartnershipPageConfig();
  return { showSummaryPoints };
}

export function hasPrivacyPreferenceLocaleContent(
  config: PrivacyPreferenceConfig | null | undefined,
  locale: string,
) {
  return Boolean(pickPrivacyPreferenceLocale(config, locale));
}

export const EMPTY_STOREFRONT_WEBSITE_CONFIG: StorefrontWebsiteConfig = {
  locale: '',
  headerNavColumns: [],
  footerNavColumns: [],
  listHeroBoards: resolveStorefrontListHeroBoards(createEmptyListHeroBoards()),
  privacyPreference: null,
  partnership: defaultPartnershipPageConfig(),
};
