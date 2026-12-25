import { describe, expect, it } from 'vitest';

import { LOCALE_REQUEST_HEADER } from '@/lib/i18n';
import { frontCorsHeaders } from '@/lib/front-cors';

describe('frontCorsHeaders', () => {
  it('allows JSON, auth, cart/order tokens and the locale header', () => {
    const headers = frontCorsHeaders();
    expect(headers['Access-Control-Allow-Headers']).toContain('Content-Type');
    expect(headers['Access-Control-Allow-Headers']).toContain('Authorization');
    expect(headers['Access-Control-Allow-Headers']).toContain('X-Cart-Token');
    expect(headers['Access-Control-Allow-Headers']).toContain('X-Guest-Order-Token');
    expect(headers['Access-Control-Allow-Headers']).toContain(LOCALE_REQUEST_HEADER);
  });

  it('allows all storefront HTTP methods', () => {
    expect(frontCorsHeaders()['Access-Control-Allow-Methods'])
      .toBe('GET, POST, PATCH, PUT, DELETE, OPTIONS');
  });

  it('does not set Allow-Origin (owned by middleware)', () => {
    expect('Access-Control-Allow-Origin' in frontCorsHeaders('https://www.hongyuvet.com')).toBe(false);
  });

  it('returns identical headers regardless of request origin', () => {
    expect(frontCorsHeaders(null)).toEqual(frontCorsHeaders('https://example.com'));
  });
});
