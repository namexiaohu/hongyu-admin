import { describe, expect, it } from 'vitest';

import {
  decimalToTaxRatePercentValue,
  formatTaxRatePercent,
  parseTaxRatePercentInput,
} from '@/lib/tax-rate';

describe('parseTaxRatePercentInput', () => {
  it.each([
    [null, 0],
    [undefined, 0],
    ['', 0],
    ['   ', 0],
    ['%', 0],
    ['abc', 0],
    ['-5', 0],
    ['-5%', 0],
    ['Infinity', 0],
    ['NaN', 0],
    [0, 0],
    ['0', 0],
    ['8', 0.08],
    ['8%', 0.08],
    [' 8.5 % ', 0.085],
    [12.5, 0.125],
    ['150', 1],
    [200, 1],
  ])('parses %s to decimal %s', (raw, expected) => {
    expect(parseTaxRatePercentInput(raw)).toBe(expected);
  });
});

describe('decimalToTaxRatePercentValue', () => {
  it.each([
    [0, 0],
    [0.08, 8],
    [0.085, 8.5],
    [0.12345, 12.345],
    [1, 100],
  ])('converts %s to percent %s', (decimal, expected) => {
    expect(decimalToTaxRatePercentValue(decimal)).toBe(expected);
  });
});

describe('formatTaxRatePercent', () => {
  it.each([
    [0, '0%'],
    [0.08, '8%'],
    [0.085, '8.5%'],
    [0.0825, '8.25%'],
    [1, '100%'],
  ])('formats %s as %s', (decimal, expected) => {
    expect(formatTaxRatePercent(decimal)).toBe(expected);
  });
});
