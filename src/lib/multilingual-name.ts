export type NamedTranslation = {
  locale: string;
  name: string;
};

/** 将任意带 locale 的翻译行统一转换成多语言名称条目 */
export function toNamedTranslations<T extends { locale: string }>(
  rows: T[],
  getName: (row: T) => string,
): NamedTranslation[] {
  return rows.map((row) => ({ locale: row.locale, name: getName(row) }));
}

/** 客户端从已加载的站点语言列表中取默认语言码，避免逐页透传。 */
export function getDefaultLocaleFromLanguages(
  languages: ReadonlyArray<{ code: string; isDefault?: boolean }> | undefined,
  fallback = 'zh-CN',
): string {
  return languages?.find((language) => language.isDefault)?.code
    ?? languages?.[0]?.code
    ?? fallback;
}

export type MultilingualNameEntry = {
  locale: string;
  badge: string;
  name: string;
  isDefault: boolean;
};

/** 归一化到语言族，避免 zh-CN / zh-Hans 或 en-US / en-GB 被当成两种语言重复展示。 */
export function localeFamily(locale: string) {
  const code = locale.trim().toLowerCase();
  if (code === 'zh' || code.startsWith('zh-')) return 'zh';
  if (code === 'en' || code.startsWith('en-')) return 'en';
  return code;
}

export function getLocaleBadge(locale: string) {
  const family = localeFamily(locale);
  if (family === 'zh') return 'ZH';
  if (family === 'en') return 'EN';
  return locale.trim().toUpperCase().split('-')[0] || family.toUpperCase();
}

/**
 * 后台列表通用的多语言名称展示：默认语言 → 中文 → 英文，自动去重。
 * - 默认语言本身是中文或英文时，不再重复显示该语言
 * - 同一语言族只保留一条（优先精确匹配默认语言，其次更具体的地区变体）
 * - 不同语言但名称文本完全相同时只保留一条
 */
export function resolveMultilingualNameEntries(
  translations: NamedTranslation[],
  defaultLocale: string,
): MultilingualNameEntry[] {
  const valid = translations
    .map((item) => ({ locale: item.locale.trim(), name: item.name.trim() }))
    .filter((item) => item.locale && item.name);
  if (!valid.length) return [];

  const normalizedDefault = defaultLocale.trim().toLowerCase();
  const defaultFamily = localeFamily(normalizedDefault);

  const byFamily = new Map<string, NamedTranslation>();
  for (const entry of valid) {
    const family = localeFamily(entry.locale);
    const current = byFamily.get(family);
    if (!current) {
      byFamily.set(family, entry);
      continue;
    }
    const currentIsDefault = current.locale.toLowerCase() === normalizedDefault;
    const entryIsDefault = entry.locale.toLowerCase() === normalizedDefault;
    if (entryIsDefault || (!currentIsDefault && entry.locale.length > current.locale.length)) {
      byFamily.set(family, entry);
    }
  }

  const order: string[] = [];
  if (byFamily.has(defaultFamily)) order.push(defaultFamily);
  for (const family of ['zh', 'en']) {
    if (!order.includes(family) && byFamily.has(family)) order.push(family);
  }

  const seenNames = new Set<string>();
  const result: MultilingualNameEntry[] = [];
  for (const family of order) {
    const entry = byFamily.get(family);
    if (!entry) continue;
    const nameKey = entry.name.toLocaleLowerCase();
    if (seenNames.has(nameKey)) continue;
    seenNames.add(nameKey);
    result.push({
      locale: entry.locale,
      badge: getLocaleBadge(entry.locale),
      name: entry.name,
      isDefault: family === defaultFamily,
    });
  }
  return result;
}

/**
 * 紧凑型多语言标签：主名称 + 括号内副语言名称，如「Case Review (病例回顾)」。
 * 主名称优先取默认语言的翻译名，保证所有板块标签同构（如置顶板块显示「Top (置顶)」，
 * 而不是「首页置顶 (home-top)」）；没有默认语言翻译时才用传入的主名称。
 * 若没有任何副语言翻译，则回退显示 key，便于后台识别。
 */
export function formatMultilingualNameTag(
  primaryName: string,
  translations: NamedTranslation[],
  defaultLocale: string,
  fallbackKey: string,
): string {
  const entries = resolveMultilingualNameEntries(translations, defaultLocale);
  const defaultName = entries.find((entry) => entry.isDefault)?.name;
  const primary = defaultName || primaryName.trim() || entries[0]?.name || fallbackKey;
  const secondary: string[] = [];
  for (const entry of entries) {
    if (entry.name === primary || secondary.includes(entry.name)) continue;
    secondary.push(entry.name);
  }
  return secondary.length
    ? `${primary} (${secondary.join(' / ')})`
    : `${primary} (${fallbackKey})`;
}
