'use client';

import { Select } from 'antd';

import { applyBoardSelectionChange } from '@/lib/editorial-board-selection';

export type EditorialBoardOption = {
  key: string;
  title: string;
};

type BoardMultiSelectProps = {
  /** 调用方传入的启用板块列表，选项仅来自这里 */
  boards: EditorialBoardOption[];
  /** 传入时该板块作为不可取消的主板块；不传则允许自由改所属板块 */
  lockedBoardKey?: string;
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
};

export function BoardMultiSelect({
  boards,
  lockedBoardKey,
  value,
  onChange,
  disabled,
}: BoardMultiSelectProps) {
  const options = boards.map((board) => ({
    value: board.key,
    label: board.title || board.key,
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
