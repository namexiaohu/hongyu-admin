import { describe, expect, it } from 'vitest';

import { resolvePinnedDisplayBoardKey } from '@/lib/insight-pinned-display';

const insightBoards = ['case', 'paper', 'experience'];
const pinned = 'home-top';

describe('resolvePinnedDisplayBoardKey', () => {
  it('prefers an associated insight board over the pinned board', () => {
    expect(resolvePinnedDisplayBoardKey([pinned, 'case'], insightBoards, pinned)).toBe('case');
    expect(resolvePinnedDisplayBoardKey(['paper', pinned], insightBoards, pinned)).toBe('paper');
  });

  it('follows the insight board declaration order when several are associated', () => {
    expect(resolvePinnedDisplayBoardKey(['experience', pinned, 'case'], insightBoards, pinned))
      .toBe('case');
  });

  it('falls back to another non-pinned board deterministically', () => {
    expect(resolvePinnedDisplayBoardKey(['press', pinned, 'blog'], insightBoards, pinned))
      .toBe('blog');
  });

  it('shows the pinned copy only when the pinned board is the only association', () => {
    expect(resolvePinnedDisplayBoardKey([pinned], insightBoards, pinned)).toBe(pinned);
    expect(resolvePinnedDisplayBoardKey([pinned, pinned], insightBoards, pinned)).toBe(pinned);
    expect(resolvePinnedDisplayBoardKey([], insightBoards, pinned)).toBe(pinned);
  });

  it('ignores blank and duplicate keys', () => {
    expect(resolvePinnedDisplayBoardKey(['  case ', '', pinned, 'case'], insightBoards, pinned))
      .toBe('case');
  });
});
