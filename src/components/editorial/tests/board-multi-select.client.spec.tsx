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
  {
    key: 'case',
    title: 'Case Review',
    translations: [
      { locale: 'en', name: 'Case Review' },
      { locale: 'zh-CN', name: '病例回顾' },
    ],
  },
  {
    key: 'paper',
    title: 'Brand Events',
    translations: [
      { locale: 'en', name: 'Brand Events' },
      { locale: 'zh-CN', name: '品牌活动' },
    ],
  },
  {
    key: 'experience',
    title: 'Team Training',
    translations: [
      { locale: 'en', name: 'Team Training' },
      { locale: 'zh-CN', name: '团队培训' },
    ],
  },
];
const defaultLocale = 'en';

describe('BoardMultiSelect (jsdom)', () => {
  it('renders selected boards with the default + secondary language names', () => {
    render(
      <BoardMultiSelect
        boards={enabledBoards}
        defaultLocale={defaultLocale}
        value={['case', 'paper']}
        onChange={vi.fn()}
      />,
    );
    const tags = container.querySelectorAll('.ant-select-selection-item');
    expect(tags).toHaveLength(2);
    expect(container.textContent).toContain('Case Review (病例回顾)');
    expect(container.textContent).toContain('Brand Events (品牌活动)');
    expect(container.textContent).not.toContain('Team Training');
  });

  it('renders with a locked primary board (FAQ semantics)', () => {
    render(
      <BoardMultiSelect
        boards={enabledBoards}
        defaultLocale={defaultLocale}
        lockedBoardKey="case"
        value={['case']}
        onChange={vi.fn()}
      />,
    );
    expect(container.querySelectorAll('.ant-select-selection-item')).toHaveLength(1);
    expect(container.textContent).toContain('Case Review (病例回顾)');
  });

  it('is disabled for archived/read-only entries', () => {
    render(
      <BoardMultiSelect
        boards={enabledBoards}
        defaultLocale={defaultLocale}
        value={['case']}
        onChange={vi.fn()}
        disabled
      />,
    );
    expect(container.querySelector('.ant-select-disabled')).not.toBeNull();
  });

  it('falls back to the key when a board has no secondary language translation', () => {
    render(
      <BoardMultiSelect
        boards={[{ key: 'case', title: 'Case Review' }]}
        defaultLocale={defaultLocale}
        value={['case']}
        onChange={vi.fn()}
      />,
    );
    expect(container.textContent).toContain('Case Review (case)');
  });

  it('uses the default-language translation as the primary name', () => {
    render(
      <BoardMultiSelect
        boards={[enabledBoards[0]]}
        defaultLocale="zh-CN"
        value={['case']}
        onChange={vi.fn()}
      />,
    );
    expect(container.textContent).toContain('病例回顾 (Case Review)');
  });
});
