import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AdminMultilingualName } from '@/components/admin/admin-multilingual-name';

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

describe('AdminMultilingualName (jsdom)', () => {
  it('renders the fallback when translations are empty', () => {
    render(<AdminMultilingualName translations={[]} defaultLocale="en" fallback="首页置顶" />);
    expect(container.textContent).toBe('首页置顶');
  });

  it('renders a dash by default when translations are null', () => {
    render(<AdminMultilingualName translations={null} defaultLocale="en" />);
    expect(container.textContent).toBe('—');
  });

  it('renders the default language as the bold primary line and Chinese as a badged secondary line', () => {
    render(
      <AdminMultilingualName
        defaultLocale="en"
        translations={[
          { locale: 'zh-CN', name: '病例回顾' },
          { locale: 'en', name: 'Case Review' },
        ]}
      />,
    );
    const spans = container.querySelectorAll<HTMLSpanElement>(':scope > div > span');
    expect(spans).toHaveLength(2);
    expect(spans[0].textContent).toBe('Case Review');
    expect(spans[0].getAttribute('title')).toBe('Case Review');
    expect(spans[0].style.fontWeight).toBe('600');
    expect(spans[1].textContent).toBe('ZH病例回顾');
    const secondaryItem = spans[1].querySelector('span');
    expect(secondaryItem?.textContent).toBe('ZH病例回顾');
    expect(secondaryItem?.getAttribute('title')).toBe('ZH 病例回顾');
    expect(secondaryItem?.querySelectorAll('span')[0]?.textContent).toBe('ZH');
    expect(secondaryItem?.querySelectorAll('span')[1]?.textContent).toBe('病例回顾');
  });

  it('does not render a secondary line when only one language remains after deduplication', () => {
    render(
      <AdminMultilingualName
        defaultLocale="en"
        translations={[
          { locale: 'en', name: 'Home Top' },
          { locale: 'zh-CN', name: 'home top' },
        ]}
      />,
    );
    expect(container.querySelectorAll(':scope > div > span')).toHaveLength(1);
    expect(container.textContent).toBe('Home Top');
  });

  it('applies compact ellipsis styles and single-line secondary rows', () => {
    render(
      <AdminMultilingualName
        compact
        defaultLocale="en"
        translations={[
          { locale: 'en', name: 'Small Animal Internal Medicine Fundamentals' },
          { locale: 'zh-CN', name: '小动物内科学基础' },
        ]}
      />,
    );
    const primary = container.querySelector(':scope > div > span') as HTMLSpanElement;
    expect(primary.style.overflow).toBe('hidden');
    expect(primary.style.textOverflow).toBe('ellipsis');
    expect(primary.style.whiteSpace).toBe('nowrap');
    const secondaryRow = container.querySelectorAll(':scope > div > span')[1] as HTMLSpanElement;
    expect(secondaryRow.style.flexWrap).toBe('nowrap');
    const secondaryItem = secondaryRow.querySelector(':scope > span') as HTMLSpanElement;
    expect(secondaryItem.style.flex).toBe('1 1 0px');
    expect(secondaryItem.style.minWidth).toBe('0px');
  });

  it('uses wrap for non-compact secondary rows', () => {
    render(
      <AdminMultilingualName
        defaultLocale="es"
        translations={[
          { locale: 'es', name: 'Revisión de caso' },
          { locale: 'zh-CN', name: '病例回顾' },
          { locale: 'en', name: 'Case Review' },
        ]}
      />,
    );
    const secondaryRow = container.querySelectorAll(':scope > div > span')[1] as HTMLSpanElement;
    expect(secondaryRow.style.flexWrap).toBe('wrap');
    expect(secondaryRow.textContent).toContain('ZH病例回顾');
    expect(secondaryRow.textContent).toContain('ENCase Review');
  });
});
