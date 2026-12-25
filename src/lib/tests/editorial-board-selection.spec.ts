import { describe, expect, it } from 'vitest';

import {
  applyBoardSelectionChange,
  filterEnabledBoardKeys,
} from '@/lib/editorial-board-selection';

describe('applyBoardSelectionChange', () => {
  it('allows switching or clearing the primary board when nothing is locked', () => {
    expect(applyBoardSelectionChange(['paper'], undefined)).toEqual(['paper']);
    expect(applyBoardSelectionChange([], undefined)).toEqual([]);
  });

  it('keeps the locked board and prepends it again when the user removed it', () => {
    expect(applyBoardSelectionChange(['paper'], 'case')).toEqual(['case', 'paper']);
    expect(applyBoardSelectionChange(['case', 'paper'], 'case')).toEqual(['case', 'paper']);
    expect(applyBoardSelectionChange([], 'case')).toEqual(['case']);
  });

  it('trims, deduplicates and drops blank keys', () => {
    expect(applyBoardSelectionChange([' case ', 'case', '', 'paper'], undefined))
      .toEqual(['case', 'paper']);
    expect(applyBoardSelectionChange(['  ', 'paper', 'paper'], 'case'))
      .toEqual(['case', 'paper']);
  });

  it('treats a blank locked key as unlocked', () => {
    expect(applyBoardSelectionChange(['case'], '  ')).toEqual(['case']);
  });
});

describe('filterEnabledBoardKeys', () => {
  it('keeps only enabled keys in original order and removes duplicates', () => {
    expect(filterEnabledBoardKeys(['case', 'disabled', 'paper', 'case'], ['case', 'paper']))
      .toEqual(['case', 'paper']);
  });

  it('returns empty when every existing association points to a disabled board', () => {
    expect(filterEnabledBoardKeys(['old-board', 'case'], ['case'])).toEqual(['case']);
    expect(filterEnabledBoardKeys(['old-board'], ['case'])).toEqual([]);
  });

  it('accepts any iterable of enabled keys', () => {
    expect(filterEnabledBoardKeys(['case', 'paper'], new Set(['paper']))).toEqual(['paper']);
    expect(filterEnabledBoardKeys([], ['case'])).toEqual([]);
  });
});
