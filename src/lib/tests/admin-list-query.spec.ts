import { describe, expect, it } from 'vitest';

import {
  ADMIN_LIST_DEFAULT_PAGE_SIZE,
  ADMIN_LIST_PAGE_SIZE_OPTIONS,
  ADMIN_LIST_PAGE_SIZE_STORAGE_KEY,
  buildAdminListQueryString,
  buildAdminListRowIndexColumn,
  buildAdminListUrl,
  getAdminListRowIndex,
  getTotalPages,
  normalizePageSize,
  parseAdminListQuery,
  readStoredPageSize,
  writeStoredPageSize,
} from '@/lib/admin-list-query';

describe('normalizePageSize', () => {
  it.each(ADMIN_LIST_PAGE_SIZE_OPTIONS)('accepts valid option %s as number and string', (size) => {
    expect(normalizePageSize(size)).toBe(size);
    expect(normalizePageSize(String(size))).toBe(size);
  });

  it.each(['1', '5', '25', '999', '0', '-10', 'abc', '', '20.5', 'Infinity', 'NaN', null, undefined])(
    'falls back to default size for invalid value %s',
    (value) => {
      expect(normalizePageSize(value as string | number | null | undefined)).toBe(ADMIN_LIST_DEFAULT_PAGE_SIZE);
    },
  );

  it('honors a valid custom fallback', () => {
    expect(normalizePageSize('invalid', 50)).toBe(50);
    expect(normalizePageSize(undefined, 100)).toBe(100);
  });

  it('sanitizes an invalid custom fallback to default', () => {
    expect(normalizePageSize('invalid', 33 as 20)).toBe(ADMIN_LIST_DEFAULT_PAGE_SIZE);
  });
});

describe('parseAdminListQuery', () => {
  it('returns defaults for empty params', () => {
    expect(parseAdminListQuery({})).toEqual({
      page: 1,
      pageSize: ADMIN_LIST_DEFAULT_PAGE_SIZE,
      keyword: '',
      board: '',
      parentId: '',
    });
  });

  it('takes the first value from array search params', () => {
    expect(parseAdminListQuery({
      page: ['3', '9'],
      page_size: ['50', '10'],
      keyword: ['  heart ', 'other'],
      board: ['case', 'paper'],
      parent_id: ['p-1', 'p-2'],
    })).toEqual({
      page: 3,
      pageSize: 50,
      keyword: 'heart',
      board: 'case',
      parentId: 'p-1',
    });
  });

  it.each([
    ['0', 1],
    ['-5', 1],
    ['abc', 1],
    ['', 1],
    ['3.9', 3],
    ['3.1', 3],
    ['Infinity', 1],
    ['2', 2],
  ])('normalizes page %s to %s', (raw, expected) => {
    expect(parseAdminListQuery({ page: raw }).page).toBe(expected);
  });

  it('prefers URL page_size over storedPageSize', () => {
    expect(parseAdminListQuery({ page_size: '10' }, { storedPageSize: 100 }).pageSize).toBe(10);
  });

  it('uses storedPageSize when URL page_size is absent', () => {
    expect(parseAdminListQuery({}, { storedPageSize: 50 }).pageSize).toBe(50);
  });

  it('uses defaultBoard when URL board is missing or blank', () => {
    expect(parseAdminListQuery({}, { defaultBoard: 'case' }).board).toBe('case');
    expect(parseAdminListQuery({ board: '   ' }, { defaultBoard: 'case' }).board).toBe('case');
  });

  it('prefers URL board over defaultBoard', () => {
    expect(parseAdminListQuery({ board: 'paper' }, { defaultBoard: 'case' }).board).toBe('paper');
  });

  it('trims keyword and parentId', () => {
    expect(parseAdminListQuery({ keyword: '  pacemaker \n', parent_id: '  root ' })).toMatchObject({
      keyword: 'pacemaker',
      parentId: 'root',
    });
  });
});

describe('buildAdminListQueryString and buildAdminListUrl', () => {
  it('returns an empty query string for default-only params', () => {
    expect(buildAdminListQueryString({})).toBe('');
    expect(buildAdminListQueryString({ page: 1, pageSize: ADMIN_LIST_DEFAULT_PAGE_SIZE })).toBe('');
    expect(buildAdminListUrl('/admin/products', {})).toBe('/admin/products');
  });

  it('serializes every non-default parameter in stable order', () => {
    expect(buildAdminListQueryString({
      board: 'case',
      parentId: 'root',
      keyword: 'ultrasound',
      page: 3,
      pageSize: 50,
    })).toBe('?board=case&parent_id=root&keyword=ultrasound&page=3&page_size=50');
  });

  it('omits empty strings and keeps page_size for non-default sizes', () => {
    expect(buildAdminListQueryString({
      board: '',
      keyword: '',
      parentId: '',
      page: 2,
      pageSize: 10,
    })).toBe('?page=2&page_size=10');
  });

  it('URL-encodes special characters', () => {
    expect(buildAdminListUrl('/admin/inquiries', { keyword: 'A & B / C' }))
      .toBe('/admin/inquiries?keyword=A+%26+B+%2F+C');
  });
});

describe('pagination helpers', () => {
  it.each([
    [0, 20, 1],
    [-10, 20, 1],
    [1, 20, 1],
    [20, 20, 1],
    [21, 20, 2],
    [100, 20, 5],
    [101, 20, 6],
  ])('computes total pages for total=%s pageSize=%s', (total, pageSize, expected) => {
    expect(getTotalPages(total, pageSize)).toBe(expected);
  });

  it('guards against non-positive pageSize by clamping the denominator to 1', () => {
    expect(getTotalPages(50, 0)).toBe(50);
    expect(getTotalPages(50, -5)).toBe(50);
  });

  it('computes 1-based row index across pages', () => {
    expect(getAdminListRowIndex(1, 20, 0)).toBe(1);
    expect(getAdminListRowIndex(1, 20, 19)).toBe(20);
    expect(getAdminListRowIndex(3, 10, 4)).toBe(25);
  });

  it('builds an Ant Design row-index column with render', () => {
    const column = buildAdminListRowIndexColumn(2, 10);
    expect(column).toMatchObject({ title: '序号', key: '__rowIndex', width: 64, align: 'center' });
    expect(column.onHeaderCell()).toEqual({ style: { whiteSpace: 'nowrap' } });
    expect(column.render(null, null, 0)).toBe(11);
    expect(column.render(null, null, 9)).toBe(20);
  });
});

describe('server-side storage helpers', () => {
  it('returns null and does not throw when window is unavailable', () => {
    expect(readStoredPageSize()).toBeNull();
    expect(() => writeStoredPageSize(50)).not.toThrow();
  });

  it('exports the expected localStorage key', () => {
    expect(ADMIN_LIST_PAGE_SIZE_STORAGE_KEY).toBe('vexmotor-admin-list-page-size');
  });
});
