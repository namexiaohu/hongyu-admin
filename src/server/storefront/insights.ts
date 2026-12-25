import 'server-only';

import { and, asc, desc, eq, inArray, ne, notInArray, sql } from 'drizzle-orm';

import { resolveBlogCategorySlug } from '@/lib/blog-categories';
import { HOME_TOP_BOARD_KEY } from '@/lib/editorial-boards';
import { resolvePinnedDisplayBoardKey } from '@/lib/insight-pinned-display';
import { resolveOssAssetUrl, rewriteHtmlOssAssets } from '@/lib/oss-asset-url';
import { resolveStorefrontCoverUrl } from '@/lib/cover-presets';
import { normalizeSlug } from '@/lib/slug';
import { db } from '@/server/db';
import {
  editorialContentBoards,
  editorialContentTranslations,
  editorialContents,
  editorialCoverageBoards,
  editorialCoverageBoardTranslations,
} from '@/server/db/schema';

import {
  buildAuthor,
  editorialLocale,
  normalizePayload,
  pickTranslation,
  type StorefrontBlogAuthor,
} from '@/server/storefront/editorial-content';

export const INSIGHT_BOARD_KEYS = ['case', 'paper', 'experience'] as const;

/** Homepage news pin board (系统内置「首页置顶」). */
export const PINNED_INSIGHT_BOARD_KEY = HOME_TOP_BOARD_KEY;
export type InsightBoardKey = (typeof INSIGHT_BOARD_KEYS)[number];

type TranslationRow = typeof editorialContentTranslations.$inferSelect;
type ContentRow = typeof editorialContents.$inferSelect;

export type StorefrontInsightListItem = {
  id: string;
  title: string;
  summary: string | null;
  slug: string;
  boardKey: string;
  boardName: string;
  coverImage: string | null;
  bodyLinkEnabled: boolean;
  bodyLinkUrl: string;
  author: StorefrontBlogAuthor;
  createdAt: string | null;
  publishedAt: string | null;
};

export type StorefrontInsightBoardCount = {
  boardKey: string;
  name: string;
  description: string;
  count: number;
};

export type StorefrontInsightRelatedItem = {
  id: string;
  title: string;
  slug: string;
  boardKey: string;
  boardName: string;
  coverImage: string | null;
  bodyLinkEnabled: boolean;
  bodyLinkUrl: string;
  createdAt: string | null;
};

export type StorefrontInsightDetail = {
  id: string;
  title: string;
  summary: string | null;
  body: string;
  slug: string;
  boardKey: string;
  boardName: string;
  category: string | null;
  categorySlug: string | null;
  coverStyle: number | null;
  coverImage: string | null;
  bodyLinkEnabled: boolean;
  bodyLinkUrl: string;
  author: StorefrontBlogAuthor;
  seo: {
    title: string | null;
    description: string | null;
  };
  createdAt: string | null;
  publishedAt: string | null;
  boardKeys: string[];
  tags: string[];
  relatedProductSlugs: string[];
  relatedReading: StorefrontInsightRelatedItem[];
  relatedArticles: StorefrontInsightRelatedItem[];
};

type BoardTranslationRow = {
  locale: string;
  name: string;
  description: string | null;
};

type BoardTranslation = {
  name: string;
  description: string;
};

function pickBoardTranslation(rows: BoardTranslationRow[], locale: string): BoardTranslation {
  if (!rows.length) return { name: '', description: '' };
  const normalized = locale.trim().toLowerCase();
  const prefix = normalized.split('-')[0];
  const chosen = rows.find((row) => row.locale.toLowerCase() === normalized)
    ?? rows.find((row) => {
      const rowLocale = row.locale.toLowerCase();
      return rowLocale === prefix || rowLocale.startsWith(`${prefix}-`);
    })
    ?? rows.find((row) => row.locale.toLowerCase().startsWith('en'))
    ?? rows[0];
  return {
    name: chosen?.name ?? '',
    description: chosen?.description?.trim() ?? '',
  };
}

const BOARD_NAME_KEYS = [...INSIGHT_BOARD_KEYS, PINNED_INSIGHT_BOARD_KEY] as const;

function pinnedContentIds() {
  return db
    .select({ contentId: editorialContentBoards.contentId })
    .from(editorialContentBoards)
    .where(eq(editorialContentBoards.boardKey, PINNED_INSIGHT_BOARD_KEY));
}

async function loadBoardTranslationMap(locale: string) {
  const rows = await db
    .select({
      boardKey: editorialCoverageBoards.boardKey,
      locale: editorialCoverageBoardTranslations.locale,
      name: editorialCoverageBoardTranslations.name,
      description: editorialCoverageBoardTranslations.description,
    })
    .from(editorialCoverageBoards)
    .innerJoin(
      editorialCoverageBoardTranslations,
      eq(editorialCoverageBoardTranslations.boardId, editorialCoverageBoards.id),
    );

  const grouped = new Map<string, BoardTranslationRow[]>();
  for (const row of rows) {
    const bucket = grouped.get(row.boardKey) ?? [];
    bucket.push({ locale: row.locale, name: row.name, description: row.description });
    grouped.set(row.boardKey, bucket);
  }

  const map = new Map<string, BoardTranslation>();
  for (const [boardKey, translations] of grouped) {
    const picked = pickBoardTranslation(translations, locale);
    map.set(boardKey, {
      name: picked.name || boardKey,
      description: picked.description,
    });
  }
  for (const boardKey of BOARD_NAME_KEYS) {
    if (!map.has(boardKey)) map.set(boardKey, { name: boardKey, description: '' });
  }
  return map;
}

function boardNameFromMap(map: Map<string, BoardTranslation>, boardKey: string) {
  return map.get(boardKey)?.name ?? boardKey;
}

async function loadInsightRows(boardKey?: string | null) {
  const conditions = [
    eq(editorialContents.status, 'published'),
    eq(editorialContents.contentModule, 'editorial'),
    inArray(editorialContentBoards.boardKey, [...INSIGHT_BOARD_KEYS]),
    notInArray(editorialContents.id, pinnedContentIds()),
  ];

  if (boardKey?.trim()) {
    conditions.push(eq(editorialContentBoards.boardKey, boardKey.trim()));
  }

  return db
    .select({
      content: editorialContents,
      translation: editorialContentTranslations,
      boardKey: editorialContentBoards.boardKey,
    })
    .from(editorialContents)
    .innerJoin(editorialContentBoards, eq(editorialContentBoards.contentId, editorialContents.id))
    .innerJoin(editorialContentTranslations, eq(editorialContentTranslations.contentId, editorialContents.id))
    .where(and(...conditions))
    .orderBy(desc(editorialContents.createdAt), asc(editorialContentTranslations.title));
}

function publishedTime(content: ContentRow) {
  return content.publishedAt?.getTime() || content.createdAt?.getTime() || 0;
}

/**
 * 为首页置顶资讯挑选展示用的板块：优先排除置顶板块，只有仅关联置顶板块时才回退到它。
 * 仅改变列表卡片的板块文案，不影响内容详情链接与所属关联数据。
 */
async function loadPinnedDisplayBoardKeys(contentIds: string[]) {
  if (!contentIds.length) return new Map<string, string>();

  const rows = await db
    .select({
      contentId: editorialContentBoards.contentId,
      boardKey: editorialContentBoards.boardKey,
    })
    .from(editorialContentBoards)
    .where(inArray(editorialContentBoards.contentId, contentIds));

  const byContentId = new Map<string, string[]>();
  for (const row of rows) {
    const bucket = byContentId.get(row.contentId) ?? [];
    bucket.push(row.boardKey);
    byContentId.set(row.contentId, bucket);
  }

  const resolved = new Map<string, string>();
  for (const [contentId, boardKeys] of byContentId) {
    resolved.set(contentId, resolvePinnedDisplayBoardKey(
      boardKeys,
      INSIGHT_BOARD_KEYS,
      PINNED_INSIGHT_BOARD_KEY,
    ));
  }
  return resolved;
}

async function loadPinnedInsightItems(locale: string, boardNames: Map<string, BoardTranslation>) {
  const rows = await db
    .select({
      content: editorialContents,
      translation: editorialContentTranslations,
      boardKey: editorialContentBoards.boardKey,
    })
    .from(editorialContents)
    .innerJoin(editorialContentBoards, eq(editorialContentBoards.contentId, editorialContents.id))
    .innerJoin(editorialContentTranslations, eq(editorialContentTranslations.contentId, editorialContents.id))
    .where(and(
      eq(editorialContents.status, 'published'),
      eq(editorialContents.contentModule, 'editorial'),
      eq(editorialContentBoards.boardKey, PINNED_INSIGHT_BOARD_KEY),
    ));

  const grouped = groupInsightRows(rows, locale)
    .sort((left, right) => publishedTime(right.content) - publishedTime(left.content));
  const displayBoards = await loadPinnedDisplayBoardKeys(
    [...new Set(grouped.map(({ content }) => content.id))],
  );

  return grouped.map(({ content, picked }) => {
    const boardKey = displayBoards.get(content.id) ?? PINNED_INSIGHT_BOARD_KEY;
    return mapListItem(content, picked, boardKey, boardNameFromMap(boardNames, boardKey));
  });
}

function groupInsightRows(
  rows: Array<{ content: ContentRow; translation: TranslationRow; boardKey: string }>,
  locale: string,
) {
  const grouped = new Map<
    string,
    { content: ContentRow; translations: TranslationRow[]; boardKey: string }
  >();

  for (const row of rows) {
    const bucket = grouped.get(row.content.id) ?? {
      content: row.content,
      translations: [],
      boardKey: row.boardKey,
    };
    bucket.translations.push(row.translation);
    grouped.set(row.content.id, bucket);
  }

  return [...grouped.values()]
    .map(({ content, translations, boardKey }) => {
      const picked = pickTranslation(translations, locale);
      if (!picked) return null;
      return { content, picked, boardKey };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
}

function mapListItem(
  content: ContentRow,
  picked: TranslationRow,
  boardKey: string,
  boardName: string,
): StorefrontInsightListItem {
  const payload = normalizePayload(picked.payload);
  return {
    id: content.id,
    title: picked.title,
    summary: picked.summary,
    slug: picked.slug,
    boardKey,
    boardName,
    coverImage: resolveStorefrontCoverUrl({
      mode: content.coverMode,
      value: content.coverValue,
      legacyCoverImageKey: content.coverImage,
      toPublicUrl: resolveOssAssetUrl,
    }) || null,
    bodyLinkEnabled: content.bodyLinkEnabled === true,
    bodyLinkUrl: (content.bodyLinkUrl ?? '').trim(),
    author: buildAuthor(payload),
    createdAt: content.createdAt?.toISOString() ?? null,
    publishedAt: content.publishedAt?.toISOString() ?? null,
  };
}

function mapRelatedItem(
  content: ContentRow,
  picked: TranslationRow,
  boardKey: string,
  boardName: string,
): StorefrontInsightRelatedItem {
  return {
    id: content.id,
    title: picked.title,
    slug: picked.slug,
    boardKey,
    boardName,
    coverImage: resolveStorefrontCoverUrl({
      mode: content.coverMode,
      value: content.coverValue,
      legacyCoverImageKey: content.coverImage,
      toPublicUrl: resolveOssAssetUrl,
    }) || null,
    bodyLinkEnabled: content.bodyLinkEnabled === true,
    bodyLinkUrl: (content.bodyLinkUrl ?? '').trim(),
    createdAt: content.createdAt?.toISOString() ?? null,
  };
}

/**
 * /insights page 1 uses item[0] as featured and the rest as the grid.
 * When `reserveFeatured` is on, page 1 returns pageSize+1 items and later pages
 * skip the featured slot so the grid stays full without dropping an article.
 */
export function insightsListPageWindow(
  page: number,
  pageSize: number,
  reserveFeatured: boolean,
) {
  if (!reserveFeatured) {
    return { offset: (page - 1) * pageSize, limit: pageSize };
  }
  if (page <= 1) {
    return { offset: 0, limit: pageSize + 1 };
  }
  return { offset: (page - 1) * pageSize + 1, limit: pageSize };
}

export function insightsListTotalPages(
  total: number,
  pageSize: number,
  reserveFeatured: boolean,
) {
  if (total <= 0) return 1;
  if (!reserveFeatured) {
    return Math.max(1, Math.ceil(total / pageSize));
  }
  if (total <= pageSize + 1) return 1;
  return 1 + Math.ceil((total - pageSize - 1) / pageSize);
}

export async function getStorefrontInsightsList(input: {
  boardKey?: string | null;
  locale?: string | null;
  page?: number;
  pageSize?: number;
  /** When true, page 1 includes an extra item for the featured card. */
  reserveFeatured?: boolean;
  /** Homepage news: pinned-board items first, then the regular insights list. */
  includePinned?: boolean;
}) {
  const locale = editorialLocale(input.locale);
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 6));
  const reserveFeatured = Boolean(input.reserveFeatured);
  const boardKey = input.boardKey?.trim() || null;

  const [boardNames, rows] = await Promise.all([
    loadBoardTranslationMap(locale),
    loadInsightRows(boardKey),
  ]);

  const grouped = groupInsightRows(rows, locale);
  let items = grouped.map(({ content, picked, boardKey: key }) =>
    mapListItem(content, picked, key, boardNameFromMap(boardNames, key)),
  );

  if (input.includePinned && !boardKey) {
    const pinned = await loadPinnedInsightItems(locale, boardNames);
    const pinnedIds = new Set(pinned.map((item) => item.id));
    items = [...pinned, ...items.filter((item) => !pinnedIds.has(item.id))];
  }

  const total = items.length;
  const { offset, limit } = insightsListPageWindow(page, pageSize, reserveFeatured);
  const pageItems = items.slice(offset, offset + limit);

  return {
    locale,
    boardKey,
    items: pageItems,
    total,
    page,
    pageSize,
    totalPages: insightsListTotalPages(total, pageSize, reserveFeatured),
  };
}

export async function getStorefrontInsightsBoardCounts(localeInput?: string | null) {
  const locale = editorialLocale(localeInput);
  const [boardNames, rows] = await Promise.all([
    loadBoardTranslationMap(locale),
    loadInsightRows(),
  ]);

  const grouped = groupInsightRows(rows, locale);
  const counts = new Map<string, number>();
  for (const key of INSIGHT_BOARD_KEYS) {
    counts.set(key, 0);
  }
  for (const item of grouped) {
    counts.set(item.boardKey, (counts.get(item.boardKey) ?? 0) + 1);
  }

  const boards: StorefrontInsightBoardCount[] = INSIGHT_BOARD_KEYS.map((boardKey) => ({
    boardKey,
    name: boardNameFromMap(boardNames, boardKey),
    description: boardNames.get(boardKey)?.description ?? '',
    count: counts.get(boardKey) ?? 0,
  }));

  return {
    locale,
    total: grouped.length,
    boards,
  };
}

export async function getStorefrontRandomInsights(input: {
  limit?: number;
  excludeIds?: string[];
  locale?: string | null;
}) {
  const locale = editorialLocale(input.locale);
  const limit = Math.min(20, Math.max(1, input.limit ?? 6));
  const excludeIds = input.excludeIds ?? [];

  const excludeClause = excludeIds.length
    ? sql`${editorialContents.id} NOT IN (${sql.join(excludeIds.map((id) => sql`${id}`), sql`, `)})`
    : sql`true`;

  const rows = await db
    .select({
      content: editorialContents,
      translation: editorialContentTranslations,
      boardKey: editorialContentBoards.boardKey,
    })
    .from(editorialContents)
    .innerJoin(editorialContentBoards, eq(editorialContentBoards.contentId, editorialContents.id))
    .innerJoin(editorialContentTranslations, eq(editorialContentTranslations.contentId, editorialContents.id))
    .where(and(
      eq(editorialContents.status, 'published'),
      eq(editorialContents.contentModule, 'editorial'),
      inArray(editorialContentBoards.boardKey, [...INSIGHT_BOARD_KEYS]),
      notInArray(editorialContents.id, pinnedContentIds()),
      excludeClause,
    ))
    .orderBy(sql`random()`)
    .limit(limit * 3);

  const boardNames = await loadBoardTranslationMap(locale);
  const grouped = groupInsightRows(rows, locale).slice(0, limit);

  return {
    locale,
    items: grouped.map(({ content, picked, boardKey }) =>
      mapRelatedItem(content, picked, boardKey, boardNameFromMap(boardNames, boardKey)),
    ),
  };
}

async function loadPrimaryBoardKey(contentId: string) {
  const rows = await db
    .select({ boardKey: editorialContentBoards.boardKey })
    .from(editorialContentBoards)
    .where(eq(editorialContentBoards.contentId, contentId));
  const keys = rows.map((row) => row.boardKey);
  if (keys.includes(PINNED_INSIGHT_BOARD_KEY)) return PINNED_INSIGHT_BOARD_KEY;
  return keys.find((key) => (INSIGHT_BOARD_KEYS as readonly string[]).includes(key)) ?? 'case';
}

export async function getStorefrontInsightDetailBySlug(slugInput: string, localeInput?: string | null) {
  const locale = editorialLocale(localeInput);
  const slug = normalizeSlug(slugInput);
  if (!slug) return null;

  const rows = await db
    .select({
      content: editorialContents,
      translation: editorialContentTranslations,
    })
    .from(editorialContentTranslations)
    .innerJoin(editorialContents, eq(editorialContents.id, editorialContentTranslations.contentId))
    .where(and(
      eq(editorialContentTranslations.slug, slug),
      eq(editorialContentTranslations.contentModule, 'editorial'),
      eq(editorialContents.status, 'published'),
      eq(editorialContents.contentModule, 'editorial'),
    ));

  if (!rows.length) return null;

  const preferred = rows.find((row) => row.translation.locale === locale)
    ?? rows.find((row) => row.translation.locale.toLowerCase().startsWith('en'))
    ?? rows[0];
  if (!preferred) return null;

  const content = preferred.content;
  const contentId = content.id;

  const translations = await db
    .select()
    .from(editorialContentTranslations)
    .where(eq(editorialContentTranslations.contentId, contentId));

  const picked = pickTranslation(translations, locale) ?? preferred.translation;
  const payload = normalizePayload(picked.payload);
  const boardKey = await loadPrimaryBoardKey(contentId);
  const boardNames = await loadBoardTranslationMap(locale);
  const boardName = boardNameFromMap(boardNames, boardKey);

  const boardKeys = await db
    .select({ boardKey: editorialContentBoards.boardKey })
    .from(editorialContentBoards)
    .where(eq(editorialContentBoards.contentId, contentId))
    .orderBy(asc(editorialContentBoards.boardKey));

  const relatedRows = await db
    .select({
      content: editorialContents,
      translation: editorialContentTranslations,
      boardKey: editorialContentBoards.boardKey,
    })
    .from(editorialContents)
    .innerJoin(editorialContentBoards, eq(editorialContentBoards.contentId, editorialContents.id))
    .innerJoin(editorialContentTranslations, eq(editorialContentTranslations.contentId, editorialContents.id))
    .where(and(
      eq(editorialContents.status, 'published'),
      eq(editorialContents.contentModule, 'editorial'),
      eq(editorialContentBoards.boardKey, boardKey),
      ne(editorialContents.id, contentId),
      ...(boardKey === PINNED_INSIGHT_BOARD_KEY ? [] : [notInArray(editorialContents.id, pinnedContentIds())]),
    ))
    .orderBy(desc(editorialContents.createdAt))
    .limit(20);

  const relatedGrouped = groupInsightRows(relatedRows, locale).slice(0, 4);
  const randomResult = await getStorefrontRandomInsights({
    limit: 4,
    excludeIds: [contentId],
    locale,
  });

  const detail: StorefrontInsightDetail = {
    id: content.id,
    title: picked.title,
    summary: picked.summary,
    body: rewriteHtmlOssAssets(payload.body, 'toPublicUrl'),
    slug: picked.slug,
    boardKey,
    boardName,
    category: payload.category,
    categorySlug: resolveBlogCategorySlug(payload.category),
    coverStyle: payload.coverStyle,
    coverImage: resolveStorefrontCoverUrl({
      mode: content.coverMode,
      value: content.coverValue,
      legacyCoverImageKey: content.coverImage,
      toPublicUrl: resolveOssAssetUrl,
    }) || null,
    bodyLinkEnabled: content.bodyLinkEnabled === true,
    bodyLinkUrl: (content.bodyLinkUrl ?? '').trim(),
    author: buildAuthor(payload),
    seo: {
      title: picked.seoTitle,
      description: picked.seoDescription,
    },
    createdAt: content.createdAt?.toISOString() ?? null,
    publishedAt: content.publishedAt?.toISOString() ?? null,
    boardKeys: boardKeys.map((row) => row.boardKey),
    tags: payload.tags,
    relatedProductSlugs: payload.relatedProductSlugs,
    relatedReading: relatedGrouped.map(({ content: c, picked: t, boardKey: key }) =>
      mapRelatedItem(c, t, key, boardNameFromMap(boardNames, key)),
    ),
    relatedArticles: randomResult.items,
  };

  return detail;
}
