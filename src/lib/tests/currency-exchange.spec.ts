import { describe, expect, it } from 'vitest';

import {
  buildSnapshotFromConfig,
  ceilToMoneyDecimals,
  convertPrice,
  convertProductPrices,
  convertViaBase,
  isValidPositivePrice,
  type ExchangeRateSnapshot,
} from '@/lib/currency-exchange';

const snapshot: ExchangeRateSnapshot = {
  baseCurrencyCode: 'USD',
  ratesByCurrency: { USD: 1, EUR: 0.92, GBP: 0.8 },
};

describe('buildSnapshotFromConfig', () => {
  it('normalizes base currency and inserts an identity rate', () => {
    expect(buildSnapshotFromConfig({
      baseCurrencyCode: ' usd ',
      rates: [],
    })).toEqual({ baseCurrencyCode: 'USD', ratesByCurrency: { USD: 1 } });
  });

  it('normalizes codes and skips base currency, non-finite and non-positive rates', () => {
    expect(buildSnapshotFromConfig({
      baseCurrencyCode: 'USD',
      rates: [
        { currencyCode: 'usd', rateToBase: 0.5 },
        { currencyCode: ' eur ', rateToBase: 0.92 },
        { currencyCode: 'GBP', rateToBase: 0 },
        { currencyCode: 'JPY', rateToBase: -1 },
        { currencyCode: 'CAD', rateToBase: Number.NaN },
        { currencyCode: 'AUD', rateToBase: Number.POSITIVE_INFINITY },
      ],
    })).toEqual({ baseCurrencyCode: 'USD', ratesByCurrency: { USD: 1, EUR: 0.92 } });
  });
});

describe('ceilToMoneyDecimals', () => {
  it('rounds up to two decimals by default', () => {
    expect(ceilToMoneyDecimals(1.001)).toBe(1.01);
    expect(ceilToMoneyDecimals(1.01)).toBe(1.01);
    expect(ceilToMoneyDecimals(0)).toBe(0);
  });

  it('supports custom decimal precision', () => {
    expect(ceilToMoneyDecimals(1.0001, 3)).toBe(1.001);
    expect(ceilToMoneyDecimals(1.1, 0)).toBe(2);
  });
});

describe('isValidPositivePrice', () => {
  it('accepts only finite positive numbers', () => {
    expect(isValidPositivePrice(0.01)).toBe(true);
    expect(isValidPositivePrice(100)).toBe(true);
    expect(isValidPositivePrice(0)).toBe(false);
    expect(isValidPositivePrice(-1)).toBe(false);
    expect(isValidPositivePrice(Number.NaN)).toBe(false);
    expect(isValidPositivePrice(Number.POSITIVE_INFINITY)).toBe(false);
    expect(isValidPositivePrice(null)).toBe(false);
    expect(isValidPositivePrice(undefined)).toBe(false);
    expect(isValidPositivePrice('10' as unknown as number)).toBe(false);
  });
});

describe('convertViaBase and convertPrice', () => {
  it('returns null for non-positive or non-finite amounts', () => {
    expect(convertViaBase(0, 'USD', 'EUR', snapshot)).toBeNull();
    expect(convertViaBase(-10, 'USD', 'EUR', snapshot)).toBeNull();
    expect(convertViaBase(Number.NaN, 'USD', 'EUR', snapshot)).toBeNull();
    expect(convertViaBase(Number.POSITIVE_INFINITY, 'USD', 'EUR', snapshot)).toBeNull();
  });

  it('ceils same-currency amounts without requiring a rate', () => {
    expect(convertViaBase(1.001, 'USD', ' usd ', snapshot)).toBe(1.01);
    expect(convertViaBase(10, 'JPY', 'JPY', snapshot)).toBe(10);
  });

  it('converts via the base currency using amount * fromRate / toRate and ceils', () => {
    expect(convertViaBase(100, 'USD', 'EUR', snapshot)).toBe(108.7);
    expect(convertViaBase(92, 'EUR', 'USD', snapshot)).toBe(84.64);
    expect(convertViaBase(100, 'EUR', 'GBP', snapshot)).toBe(115);
  });

  it('returns null when either currency rate is missing', () => {
    expect(convertViaBase(100, 'JPY', 'USD', snapshot)).toBeNull();
    expect(convertViaBase(100, 'USD', 'JPY', snapshot)).toBeNull();
  });

  it('exposes convertPrice as an alias of convertViaBase', () => {
    expect(convertPrice(100, 'USD', 'EUR', snapshot)).toBe(convertViaBase(100, 'USD', 'EUR', snapshot));
  });
});

describe('convertProductPrices', () => {
  it('normalizes same-currency prices without needing rates', () => {
    expect(convertProductPrices({
      price: 10.001,
      compareAtPrice: 12.999,
      fromCurrency: 'usd',
      toCurrency: 'USD',
      snapshot,
    })).toEqual({ price: 10.01, compareAtPrice: 13, currencyCode: 'USD' });
  });

  it('drops null or invalid prices for same currency', () => {
    expect(convertProductPrices({
      price: null,
      compareAtPrice: 0,
      fromCurrency: 'USD',
      toCurrency: 'USD',
      snapshot,
    })).toEqual({ price: null, compareAtPrice: null, currencyCode: 'USD' });
  });

  it('reports the missing currency pair when rates are unavailable', () => {
    expect(convertProductPrices({
      price: 100,
      compareAtPrice: 150,
      fromCurrency: 'jpy',
      toCurrency: 'usd',
      snapshot,
    })).toEqual({
      price: null,
      compareAtPrice: null,
      currencyCode: 'USD',
      missingRate: 'JPY→USD',
    });
  });

  it('converts valid prices and leaves invalid prices null', () => {
    expect(convertProductPrices({
      price: 100,
      compareAtPrice: -5,
      fromCurrency: 'USD',
      toCurrency: 'EUR',
      snapshot,
    })).toEqual({ price: 108.7, compareAtPrice: null, currencyCode: 'EUR' });
  });
});
