import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BoardMultiSelect } from '@/components/editorial/board-multi-select';

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function render(element: React.ReactElement) {
  act(() => root.render(element));
}

/** 调用方（内容板块列表）已按 enabled 过滤，组件只应拿到启用板块 */
const enabledBoards = [
  { key: 'case', title: '案例' },
  { key: 'paper', title: '论文' },
  { key: 'experience', title: '经验分享' },
];

describe('BoardMultiSelect (jsdom)', () => {
  it('renders the selected board titles from the enabled boards list', () => {
    render(
      <BoardMultiSelect boards={enabledBoards} value={['case', 'paper']} onChange={vi.fn()} />,
    );
    const tags = container.querySelectorAll('.ant-select-selection-item');
    expect(tags).toHaveLength(2);
    expect(container.textContent).toContain('案例');
    expect(container.textContent).toContain('论文');
    expect(container.textContent).not.toContain('经验分享');
  });

  it('renders with a locked primary board (FAQ semantics)', () => {
    render(
      <BoardMultiSelect
        boards={enabledBoards}
        lockedBoardKey="case"
        value={['case']}
        onChange={vi.fn()}
      />,
    );
    expect(container.querySelectorAll('.ant-select-selection-item')).toHaveLength(1);
    expect(container.textContent).toContain('案例');
  });

  it('is disabled for archived/read-only entries', () => {
    render(
      <BoardMultiSelect boards={enabledBoards} value={['case']} onChange={vi.fn()} disabled />,
    );
    expect(container.querySelector('.ant-select-disabled')).not.toBeNull();
  });
});
