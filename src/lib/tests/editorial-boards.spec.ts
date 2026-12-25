import { describe, expect, it } from 'vitest';

import {
  HOME_TOP_BOARD_KEY,
  isSystemBoardKey,
  sortCoverageBoards,
  SYSTEM_BOARD_KEY_ORDER,
  upsertCoverageBoard,
} from '@/lib/editorial-boards';

describe('sortCoverageBoards', () => {
  it('always keeps the homepage pinned board first, whatever its input position', () => {
    const boards = [
      { key: 'case', createdAt: '2026-01-01T00:00:00Z' },
      { key: 'custom-new', createdAt: '2026-05-01T00:00:00Z' },
      { key: HOME_TOP_BOARD_KEY, createdAt: '2025-01-01T00:00:00Z' },
      { key: 'paper', createdAt: '2026-01-02T00:00:00Z' },
    ];
    expect(sortCoverageBoards(boards).map((board) => board.key)[0]).toBe(HOME_TOP_BOARD_KEY);
  });

  it('keeps system boards in the declared order ahead of custom boards', () => {
    const boards = [
      { key: 'zz-custom' },
      { key: 'support' },
      { key: 'blog' },
      { key: 'aa-custom' },
      { key: HOME_TOP_BOARD_KEY },
    ];
    expect(sortCoverageBoards(boards).map((board) => board.key))
      .toEqual([HOME_TOP_BOARD_KEY, 'blog', 'support', 'aa-custom', 'zz-custom']);
  });

  it('handles the pinned board on the right side of a comparison', () => {
    const boards = [{ key: 'case' }, { key: HOME_TOP_BOARD_KEY }];
    expect(sortCoverageBoards(boards).map((board) => board.key))
      .toEqual([HOME_TOP_BOARD_KEY, 'case']);
  });

  it('does not mutate the input array', () => {
    const boards = [{ key: 'case' }, { key: HOME_TOP_BOARD_KEY }];
    sortCoverageBoards(boards);
    expect(boards.map((board) => board.key)).toEqual(['case', HOME_TOP_BOARD_KEY]);
  });
});

describe('isSystemBoardKey', () => {
  it('recognises the pinned board and declared system boards', () => {
    expect(isSystemBoardKey(HOME_TOP_BOARD_KEY)).toBe(true);
    expect(isSystemBoardKey('blog')).toBe(true);
    expect(isSystemBoardKey('case')).toBe(false);
  });

  it('starts the declared system order with the pinned board', () => {
    expect(SYSTEM_BOARD_KEY_ORDER[0]).toBe(HOME_TOP_BOARD_KEY);
  });
});

describe('upsertCoverageBoard', () => {
  it('replaces an existing board and appends a missing one', () => {
    const boards: Array<{ key: string; title?: string }> = [
      { key: 'case', title: 'Case Review' },
      { key: 'paper' },
    ];
    expect(upsertCoverageBoard(boards, 'case', { key: 'case', title: 'Case Studies' }))
      .toEqual([{ key: 'case', title: 'Case Studies' }, { key: 'paper' }]);
    expect(upsertCoverageBoard(boards, 'new', { key: 'new', title: 'New' }))
      .toEqual([...boards, { key: 'new', title: 'New' }]);
  });
});
