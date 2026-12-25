export const editorialEntryStatuses = ['draft', 'published', 'archived'] as const;

export type EditorialEntryStatus = (typeof editorialEntryStatuses)[number];

export const editorialContentModules = ['editorial', 'faq', 'other'] as const;
export type EditorialContentModule = (typeof editorialContentModules)[number];

import { normalizeEntityKeyForSave } from '@/lib/admin-entity-key';

export const FAQ_BOARD_KEYS = ['faq', 'tech-faq', 'glossary'] as const;

/** Sentinel board_key for content_module=other; never written to editorial_content_boards. */
export const OTHER_BOARD_KEY = 'other';

export function normalizeBoardKeyForModule(value: string | null | undefined) {
  return normalizeEntityKeyForSave(value ?? '') ?? 'content';
}

export function resolveContentModuleByBoard(boardKey: string): EditorialContentModule {
  const normalized = normalizeBoardKeyForModule(boardKey);
  if (normalized === OTHER_BOARD_KEY) return 'other';
  return (FAQ_BOARD_KEYS as readonly string[]).includes(normalized) ? 'faq' : 'editorial';
}

export function isFaqBoardKey(boardKey: string) {
  return resolveContentModuleByBoard(boardKey) === 'faq';
}

export function filterCoverageByModule<T extends { key: string }>(
  boards: T[],
  contentModule: EditorialContentModule,
): T[] {
  return boards.filter((board) => resolveContentModuleByBoard(board.key) === contentModule);
}

/** 选中看板若禁用或不存在，回退到第一个启用看板。 */
export function resolveEnabledBoardKey<T extends { key: string; enabled?: boolean }>(
  boards: T[],
  preferredBoardKey?: string | null,
) {
  const preferred = preferredBoardKey?.trim() ?? '';
  if (preferred) {
    const matched = boards.find((board) => board.key === preferred);
    if (matched && matched.enabled !== false) return matched.key;
  }
  return boards.find((board) => board.enabled !== false)?.key ?? '';
}

export type EditorialContentPayload = {
  body: string;
  coverStyle: number | null;
  tags: string[];
  relatedProductSlugs: string[];
  authorName: string | null;
  authorTitle: string | null;
  authorBio: string | null;
  category: string | null;
};

/** 列表行：一条内容对应一行，不展开多语言 */
export type AdminEditorialContentListItem = {
  id: string;
  contentType: 'content';
  contentModule: EditorialContentModule;
  boardKey: string;
  boardKeys: string[];
  coverImage: string;
  coverMode: '' | 'preset' | 'upload';
  coverValue: string;
  coverPreviewUrl: string;
  bodyLinkEnabled: boolean;
  bodyLinkUrl: string;
  status: EditorialEntryStatus;
  title: string;
  /** 全部语言标题，供后台列表展示多语言名称（默认语言 + 副语言） */
  titleTranslations?: Array<{ locale: string; name: string }>;
  slug: string;
  summary: string | null;
  primaryLocale: string;
  localeCount: number;
  locales: string[];
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** 单语言翻译（编辑弹窗 / 分组 API） */
export type AdminEditorialContentTranslation = {
  id: string;
  contentId: string;
  contentType: 'content';
  contentModule: EditorialContentModule;
  boardKey: string;
  boardKeys: string[];
  locale: string;
  title: string;
  slug: string;
  summary: string | null;
  status: EditorialEntryStatus;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  coverImage: string;
  coverMode: '' | 'preset' | 'upload';
  coverValue: string;
  coverPreviewUrl: string;
  bodyLinkEnabled: boolean;
  bodyLinkUrl: string;
  payload: EditorialContentPayload;
  createdAt: string;
  updatedAt: string;
};

/** @deprecated 使用 AdminEditorialContentListItem（列表）或 AdminEditorialContentTranslation（编辑） */
export type AdminEditorialContentEntry = AdminEditorialContentTranslation;

export const defaultEditorialContentBody = '<p></p>';

export const defaultEditorialPayloadMeta = {
  coverStyle: null,
  tags: [] as string[],
  relatedProductSlugs: [] as string[],
  authorName: null,
  authorTitle: null,
  authorBio: null,
  category: null,
} satisfies Omit<EditorialContentPayload, 'body'>;

export function resolveContentId(item: Pick<AdminEditorialContentTranslation, 'contentId'>) {
  return item.contentId;
}

/** @deprecated 使用 resolveContentId */
export function resolveTranslationGroupId(entry: Pick<AdminEditorialContentTranslation, 'contentId' | 'id'> & { translationGroupId?: string }) {
  return entry.contentId || entry.translationGroupId || entry.id;
}
