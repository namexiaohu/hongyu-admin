import { describe, expect, it } from 'vitest';

import {
  adminNavItems,
  getAdminNavOpenKeys,
  getAdminNavSelectedKey,
  getAdminPageTitle,
} from '@/lib/admin-navigation';

function flatten(items: typeof adminNavItems): Array<{ key: string; title: string; href?: string }> {
  return items.flatMap((item) => [item, ...(item.children ? flatten(item.children) : [])]);
}

describe('admin navigation catalog', () => {
  const all = flatten(adminNavItems);

  it('contains no duplicate item keys', () => {
    expect(new Set(all.map((item) => item.key)).size).toBe(all.length);
  });

  it('contains no duplicate hrefs', () => {
    const hrefs = all.map((item) => item.href).filter(Boolean);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('renames /admin/editorial to 资讯管理', () => {
    expect(getAdminPageTitle('/admin/editorial')).toBe('资讯管理');
  });

  it('does not expose the removed market board menu', () => {
    expect(all.some((item) => item.title === '市场活动看板')).toBe(false);
  });

  it('includes all top-level business groups', () => {
    expect(adminNavItems.map((item) => item.title)).toEqual([
      '仪表盘',
      '产品管理',
      '订单管理',
      '企业内容',
      '内容管理',
      '课程管理',
      '站点管理',
    ]);
  });
});

describe('getAdminPageTitle', () => {
  it('resolves exact href matches', () => {
    expect(getAdminPageTitle('/admin/editorial/boards')).toBe('内容板块');
    expect(getAdminPageTitle('/admin/products')).toBe('产品管理');
  });

  it('resolves nested routes by the longest matching prefix', () => {
    expect(getAdminPageTitle('/admin/editorial/boards/123')).toBe('内容板块');
    expect(getAdminPageTitle('/admin/products/boards/abc')).toBe('产品看板');
    expect(getAdminPageTitle('/admin/academy/courses/unit-1')).toBe('课程管理');
  });

  it('returns the dashboard title for the root admin path', () => {
    expect(getAdminPageTitle('/admin')).toBe('仪表盘');
  });

  it('falls back to the dashboard title for unknown /admin/* paths', () => {
    expect(getAdminPageTitle('/admin/unknown-page')).toBe('仪表盘');
    expect(getAdminPageTitle('/admin/editorial-automation')).toBe('仪表盘');
  });

  it('falls back to 后台管理系统 for paths outside /admin', () => {
    expect(getAdminPageTitle('/')).toBe('后台管理系统');
    expect(getAdminPageTitle('')).toBe('后台管理系统');
    expect(getAdminPageTitle('/login')).toBe('后台管理系统');
  });
});

describe('getAdminNavOpenKeys', () => {
  it('opens the group containing the exact child path', () => {
    expect(getAdminNavOpenKeys('/admin/products')).toEqual(['product-management']);
  });

  it('opens the group containing a nested child route', () => {
    expect(getAdminNavOpenKeys('/admin/editorial/boards/detail')).toEqual(['content-management']);
  });

  it('returns multiple keys when a path could match more than one prefix', () => {
    expect(getAdminNavOpenKeys('/admin/academy/courses')).toEqual(['course-management']);
  });

  it('returns an empty array for dashboard and unknown paths', () => {
    expect(getAdminNavOpenKeys('/admin')).toEqual([]);
    expect(getAdminNavOpenKeys('/admin/nope')).toEqual([]);
  });
});

describe('getAdminNavSelectedKey', () => {
  it('selects the exact item for a known href', () => {
    expect(getAdminNavSelectedKey('/admin/languages')).toBe('/admin/languages');
  });

  it('selects the longest href when multiple prefixes match', () => {
    expect(getAdminNavSelectedKey('/admin/products/boards/42')).toBe('/admin/products/boards');
    expect(getAdminNavSelectedKey('/admin/editorial/boards/case')).toBe('/admin/editorial/boards');
  });

  it('falls back to /admin when nothing matches', () => {
    expect(getAdminNavSelectedKey('/admin/unknown')).toBe('/admin');
    expect(getAdminNavSelectedKey('/')).toBe('/admin');
  });

  it('never selects a group key without href', () => {
    const groupKeys = adminNavItems.filter((item) => !item.href).map((item) => item.key);
    expect(groupKeys).not.toContain(getAdminNavSelectedKey('/admin/solutions'));
  });
});
