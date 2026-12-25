import { describe, expect, it } from 'vitest';

import {
  MIN_VOLUME_PRICING_QUANTITY,
  buildVolumePricingLabel,
  formatDiscountPercent,
  parseDiscountPercentToPriceFactor,
  priceFactorToDiscountPercentValue,
  validateVolumePricingDiscountPercent,
  validateVolumePricingMinQuantity,
} from '@/lib/volume-discount';

describe('discount percent <-> priceFactor conversions', () => {
  it('converts discount percent to priceFactor', () => {
    expect(parseDiscountPercentToPriceFactor(7)).toBe(0.93);
    expect(parseDiscountPercentToPriceFactor('7%')).toBe(0.93);
    expect(parseDiscountPercentToPriceFactor(0)).toBe(1);
    expect(parseDiscountPercentToPriceFactor(null)).toBe(1);
    expect(parseDiscountPercentToPriceFactor(100)).toBe(0);
    expect(parseDiscountPercentToPriceFactor(200)).toBe(0);
    expect(parseDiscountPercentToPriceFactor(-5)).toBe(1);
  });

  it('converts priceFactor back to discount percent value', () => {
    expect(priceFactorToDiscountPercentValue(0.93)).toBe(7);
    expect(priceFactorToDiscountPercentValue(1)).toBe(0);
    expect(priceFactorToDiscountPercentValue(0)).toBe(100);
  });

  it('formats priceFactor as a discount label', () => {
    expect(formatDiscountPercent(0.93)).toBe('7%');
    expect(formatDiscountPercent(1)).toBe('0%');
    expect(formatDiscountPercent(0.9)).toBe('10%');
  });
});

describe('buildVolumePricingLabel', () => {
  it('uses a custom label when present', () => {
    expect(buildVolumePricingLabel('  Clinic Pack  ', 5)).toBe('Clinic Pack');
  });

  it('falls back to Tier N for blank labels', () => {
    expect(buildVolumePricingLabel('', 5)).toBe('Tier 5');
    expect(buildVolumePricingLabel('   ', 10)).toBe('Tier 10');
    expect(buildVolumePricingLabel(null, 2)).toBe('Tier 2');
  });
});

describe('validateVolumePricingDiscountPercent', () => {
  it('rejects blank discount', () => {
    expect(validateVolumePricingDiscountPercent(null)).toEqual({ ok: false, message: '请填写优惠幅度' });
    expect(validateVolumePricingDiscountPercent('')).toEqual({ ok: false, message: '请填写优惠幅度' });
  });

  it.each(['abc', 0, -1, 'NaN', 'Infinity'])('rejects non-positive or invalid discount %s', (value) => {
    expect(validateVolumePricingDiscountPercent(value)).toEqual({ ok: false, message: '优惠幅度必须大于 0' });
  });

  it.each([1, 7, 50, 100, '12.5'])('accepts valid discount %s', (value) => {
    expect(validateVolumePricingDiscountPercent(value)).toEqual({ ok: true });
  });

  it('rejects discount above 100%', () => {
    expect(validateVolumePricingDiscountPercent(101)).toEqual({ ok: false, message: '优惠幅度不能超过 100%' });
  });
});

describe('validateVolumePricingMinQuantity', () => {
  const rules = [
    { id: 'rule-1', minQuantity: 2 },
    { id: 'rule-2', minQuantity: 10 },
  ];

  it('requires an integer >= 2', () => {
    const expected = { ok: false, message: `起订数量必须是大于 1 的整数（至少 ${MIN_VOLUME_PRICING_QUANTITY}）` };
    expect(validateVolumePricingMinQuantity(rules, { minQuantity: 1 })).toEqual(expected);
    expect(validateVolumePricingMinQuantity(rules, { minQuantity: 0 })).toEqual(expected);
    expect(validateVolumePricingMinQuantity(rules, { minQuantity: -3 })).toEqual(expected);
    expect(validateVolumePricingMinQuantity(rules, { minQuantity: Number.NaN })).toEqual(expected);
    expect(validateVolumePricingMinQuantity(rules, { minQuantity: 1.9 })).toEqual(expected);
  });

  it('rejects duplicate minQuantity on other rules', () => {
    expect(validateVolumePricingMinQuantity(rules, { minQuantity: 10 }))
      .toEqual({ ok: false, message: '该起订数量已存在，请使用其他数量' });
  });

  it('allows keeping the same minQuantity on the rule being edited', () => {
    expect(validateVolumePricingMinQuantity(rules, { minQuantity: 10, editingId: 'rule-2' }))
      .toEqual({ ok: true });
  });

  it('accepts a new unique minQuantity', () => {
    expect(validateVolumePricingMinQuantity(rules, { minQuantity: 5 })).toEqual({ ok: true });
    expect(validateVolumePricingMinQuantity([], { minQuantity: 2 })).toEqual({ ok: true });
  });
});
