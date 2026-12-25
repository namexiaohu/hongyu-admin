import { describe, expect, it } from 'vitest';

import { extractSummaryFromHtmlBody, stripHtmlToText } from '@/lib/editorial-summary';

describe('stripHtmlToText', () => {
  it('removes style and script blocks entirely', () => {
    expect(stripHtmlToText('<style>.a{color:red}</style><p>Hello</p><script>alert(1)</script>'))
      .toBe('Hello');
  });

  it('replaces tags, nbsp and collapsed whitespace', () => {
    expect(stripHtmlToText('<div>  Case&nbsp;&nbsp;Review\n\t 2026 </div>')).toBe('Case Review 2026');
  });

  it('returns empty string for empty or tag-only input', () => {
    expect(stripHtmlToText('')).toBe('');
    expect(stripHtmlToText('<p> &nbsp; </p>')).toBe('');
  });
});

describe('extractSummaryFromHtmlBody', () => {
  it('returns the whole text when shorter than minStart', () => {
    expect(extractSummaryFromHtmlBody('<p>Short summary</p>', 50)).toBe('Short summary');
  });

  it('returns empty string for blank HTML', () => {
    expect(extractSummaryFromHtmlBody('<p></p>')).toBe('');
  });

  it('cuts at the first delimiter after minStart', () => {
    const html = `<p>${'A'.repeat(60)}，这是后面的内容。再后面还有</p>`;
    expect(extractSummaryFromHtmlBody(html, 50)).toBe('A'.repeat(60));
  });

  it('cuts at whitespace after minStart', () => {
    const text = 'word '.repeat(20);
    expect(extractSummaryFromHtmlBody(`<p>${text}</p>`, 50).endsWith('word')).toBe(true);
  });

  it('returns the full text when no delimiter appears after minStart', () => {
    const text = 'A'.repeat(120);
    expect(extractSummaryFromHtmlBody(`<p>${text}</p>`, 50)).toBe(text);
  });

  it('honors a custom minStart', () => {
    const text = 'First sentence. Second sentence.';
    expect(extractSummaryFromHtmlBody(`<p>${text}</p>`, 10)).toBe('First sentence');
  });
});
