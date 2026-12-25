import { describe, expect, it, vi } from 'vitest';

import {
  ACADEMY_CERTIFICATE_ISSUER,
  generateAcademyCertificateNumber,
} from '@/lib/academy-certificate-number';

describe('generateAcademyCertificateNumber', () => {
  it('uses the configured issuer name', () => {
    expect(ACADEMY_CERTIFICATE_ISSUER).toBe('上海竑宇医疗');
  });

  it('formats HY-<year>-<8 uppercase hex chars> for a given date', () => {
    const issuedAt = new Date('2026-12-25T10:00:00Z');
    expect(generateAcademyCertificateNumber(issuedAt)).toMatch(/^HY-2026-[0-9A-F]{8}$/);
  });

  it('uses the current year when issuedAt is omitted', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2025-03-01T00:00:00Z'));
      expect(generateAcademyCertificateNumber()).toMatch(/^HY-2025-[0-9A-F]{8}$/);
    } finally {
      vi.useRealTimers();
    }
  });

  it('generates distinct numbers on repeated calls', () => {
    const issuedAt = new Date('2026-01-01T00:00:00Z');
    const first = generateAcademyCertificateNumber(issuedAt);
    const second = generateAcademyCertificateNumber(issuedAt);
    expect(first).not.toBe(second);
  });
});
