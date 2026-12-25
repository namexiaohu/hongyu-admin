/**
 * 首页「置顶」资讯的板块文案归属。
 *
 * 首页资讯区展示的是关联了置顶板块（home-top）的内容，但置顶板块是系统内置的展示位，
 * 不是真正的分类。因此标签文案应优先排除置顶板块：
 * - 若该内容还关联了其它板块，优先用资讯板块（case / paper / experience）的名称；
 * - 其次用其它非置顶板块的 key，保证结果确定；
 * - 只有当它只关联了置顶板块时，才回退显示置顶板块的文案。
 */
export function resolvePinnedDisplayBoardKey(
  boardKeys: readonly string[],
  insightBoardKeys: readonly string[],
  pinnedBoardKey: string,
): string {
  const candidates = [...new Set(boardKeys.map((key) => key.trim()).filter(Boolean))]
    .filter((key) => key !== pinnedBoardKey);

  const insight = insightBoardKeys.find((key) => candidates.includes(key));
  if (insight) return insight;

  return [...candidates].sort((left, right) => left.localeCompare(right))[0] ?? pinnedBoardKey;
}
