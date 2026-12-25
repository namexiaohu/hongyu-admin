'use client';

import { Select } from 'antd';

import { applyBoardSelectionChange } from '@/lib/editorial-board-selection';
import { formatMultilingualNameTag, type NamedTranslation } from '@/lib/multilingual-name';

export type EditorialBoardOption = {
  key: string;
  title: string;
  /** 板块的多语言名称，与板块标签栏共用同一份数据 */
  translations?: NamedTranslation[];
};

type BoardMultiSelectProps = {
  /** 调用方传入的启用板块列表，选项仅来自这里 */
  boards: EditorialBoardOption[];
  /** 传入时该板块作为不可取消的主板块；不传则允许自由改所属板块 */
  lockedBoardKey?: string;
  /** 站点默认语言，用于决定多语言标签的主名称 */
  defaultLocale?: string;
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
};

export function BoardMultiSelect({
  boards,
  lockedBoardKey,
  defaultLocale = '',
  value,
  onChange,
  disabled,
}: BoardMultiSelectProps) {
  const options = boards.map((board) => ({
    value: board.key,
    // 与板块标签栏保持同构：默认语言名 (副语言名)，无副语言时回退 key
    label: formatMultilingualNameTag(
      board.title,
      board.translations ?? [],
      defaultLocale,
      board.key,
    ),
    disabled: Boolean(lockedBoardKey) && board.key === lockedBoardKey,
  }));

  function handleChange(next: string[]) {
    onChange(applyBoardSelectionChange(next, lockedBoardKey));
  }

  return (
    <Select
      mode="multiple"
      disabled={disabled}
      value={value}
      onChange={handleChange}
      options={options}
      placeholder="选择所属板块"
      style={{ width: '100%' }}
    />
  );
}
