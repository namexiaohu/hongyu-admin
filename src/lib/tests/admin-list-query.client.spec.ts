import { beforeEach, describe, expect, it } from 'vitest';

import {
  ADMIN_LIST_PAGE_SIZE_STORAGE_KEY,
  readStoredPageSize,
  writeStoredPageSize,
} from '@/lib/admin-list-query';

describe('admin list page size localStorage (jsdom)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns null when nothing is stored', () => {
    expect(readStoredPageSize()).toBeNull();
  });

  it('persists and reads back a valid page size', () => {
    writeStoredPageSize(50);
    expect(window.localStorage.getItem(ADMIN_LIST_PAGE_SIZE_STORAGE_KEY)).toBe('50');
    expect(readStoredPageSize()).toBe(50);
  });

  it('normalizes an invalid stored value to the default page size', () => {
    window.localStorage.setItem(ADMIN_LIST_PAGE_SIZE_STORAGE_KEY, '77');
    expect(readStoredPageSize()).toBe(20);
  });

  it('returns null when localStorage throws on read', () => {
    const original = window.localStorage.getItem;
    window.localStorage.getItem = () => {
      throw new Error('storage disabled');
    };
    try {
      expect(readStoredPageSize()).toBeNull();
    } finally {
      window.localStorage.getItem = original;
    }
  });

  it('silently ignores errors when localStorage throws on write', () => {
    const original = window.localStorage.setItem;
    window.localStorage.setItem = () => {
      throw new Error('quota exceeded');
    };
    try {
      expect(() => writeStoredPageSize(100)).not.toThrow();
    } finally {
      window.localStorage.setItem = original;
    }
  });
});
