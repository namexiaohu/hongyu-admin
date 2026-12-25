/**
 * 内容板块关联的纯逻辑（供编辑弹窗与多选组件共用，便于单测）。
 *
 * editorial_content_boards 是多对多关联表，editorial_contents.board_key 保存主板块。
 * 前端用「选中的第一个板块」作为主板块，服务端同步关联表时会把该主板块锁定。
 */

/**
 * 归一化板块多选的变更结果。
 *
 * - 传入 lockedBoardKey 时（如 FAQ / 固定主板块场景），该板块不可取消且始终保留；
 * - 不传时允许完全重写关联，包括取消当前主板块或清空，由调用方在保存前校验至少一个板块。
 */
export function applyBoardSelectionChange(next: string[], lockedBoardKey?: string): string[] {
  const normalized = [...new Set(next.map((key) => key.trim()).filter(Boolean))];
  const locked = lockedBoardKey?.trim();
  if (!locked) return normalized;
  return normalized.includes(locked) ? normalized : [locked, ...normalized];
}

/**
 * 仅保留启用的板块 key，供「仅显示启用的板块」场景清洗已有关联。
 * 会去重并保持原顺序，因此第一项仍是主板块（若主板块仍启用）。
 */
export function filterEnabledBoardKeys(keys: string[], enabledKeys: Iterable<string>): string[] {
  const enabled = new Set(enabledKeys);
  return [...new Set(keys.filter((key) => enabled.has(key)))];
}
