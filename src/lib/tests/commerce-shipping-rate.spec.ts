import { describe, expect, it } from 'vitest';

import {
  getShippingRateChipLabel,
  getShippingRateDisplayLabel,
  normalizeShippingCountryRateConfig,
  resolveShippingRatesForCountry,
} from '@/lib/commerce-shipping-rate';
import type { ShippingCountryRateConfig } from '@/lib/commerce-config';
import type { ShippingContinentCode } from '@/lib/shipping-continents';

function makeRate(overrides: Partial<ShippingCountryRateConfig> = {}): ShippingCountryRateConfig {
  return {
    id: 'r1',
    regionCode: 'EUROPE',
    countryIsoCode: null,
    regionName: 'Europe',
    countryName: null,
    countryCode: 'EUROPE',
    shippingMethodCode: 'DHL',
    currencyCode: 'USD',
    rate: 25,
    freeShippingThreshold: null,
    taxRate: 0,
    enabled: true,
    note: null,
    ...overrides,
  };
}

describe('normalizeShippingCountryRateConfig', () => {
  it('normalizes a legacy country code into continent + ISO', () => {
    expect(normalizeShippingCountryRateConfig({
      id: 'r1',
      shippingMethodCode: 'DHL',
      countryCode: ' de ',
      rate: 30,
      currencyCode: 'eur',
    })).toEqual({
      id: 'r1',
      regionCode: 'EUROPE',
      countryIsoCode: 'DE',
      regionName: 'Europe',
      countryName: null,
      countryCode: 'DE',
      shippingMethodCode: 'DHL',
      currencyCode: 'EUR',
      rate: 30,
      freeShippingThreshold: null,
      taxRate: 0,
      enabled: true,
      note: null,
    });
  });

  it('prefers explicit regionCode over legacy migration and uses custom names', () => {
    const result = normalizeShippingCountryRateConfig({
      id: 'r2',
      shippingMethodCode: 'UPS',
      regionCode: 'ASIA',
      countryCode: 'US',
      countryIsoCode: '  jp  ',
      countryName: 'Japan',
      regionName: ' Asia Pacific ',
      rate: 18,
      currencyCode: 'UNKNOWN',
      freeShippingThreshold: 500,
      taxRate: 0.05,
      enabled: false,
      note: 'Remote',
    });
    expect(result).toMatchObject({
      regionCode: 'ASIA',
      countryIsoCode: 'JP',
      countryCode: 'JP',
      regionName: 'Asia Pacific',
      countryName: 'Japan',
      currencyCode: 'USD',
      freeShippingThreshold: 500,
      taxRate: 0.05,
      enabled: false,
      note: 'Remote',
    });
  });

  it('falls back to OTHER for unknown region and legacy code', () => {
    const result = normalizeShippingCountryRateConfig({
      id: 'r3',
      shippingMethodCode: 'FEDEX',
      countryCode: 'ZZ',
      rate: 99,
    });
    expect(result).toMatchObject({
      regionCode: 'OTHER',
      countryIsoCode: 'ZZ',
      countryCode: 'ZZ',
      regionName: 'Other',
      currencyCode: 'USD',
    });
  });

  it('uses regionCode as storefront country code for region-wide rates', () => {
    const result = normalizeShippingCountryRateConfig({
      id: 'r4',
      shippingMethodCode: 'DHL',
      regionCode: 'ASIA',
      countryIsoCode: null,
      rate: 40,
    });
    expect(result.countryIsoCode).toBeNull();
    expect(result.countryCode).toBe('ASIA');
  });

  it('maps OTHER legacy code to a null ISO country', () => {
    const result = normalizeShippingCountryRateConfig({
      id: 'r5',
      shippingMethodCode: 'DHL',
      countryCode: 'OTHER',
      rate: 60,
    });
    expect(result).toMatchObject({ regionCode: 'OTHER', countryIsoCode: null, countryCode: 'OTHER' });
  });

  it('respects an explicit null countryIsoCode even when legacy countryCode is present', () => {
    const result = normalizeShippingCountryRateConfig({
      id: 'r6',
      shippingMethodCode: 'DHL',
      countryCode: 'US',
      countryIsoCode: null,
      rate: 20,
    });
    expect(result.countryIsoCode).toBeNull();
  });
});

describe('shipping rate labels', () => {
  it('formats display labels for region-wide and country-specific rates', () => {
    expect(getShippingRateDisplayLabel(makeRate())).toBe('EU — Europe — 欧洲');
    expect(getShippingRateDisplayLabel(makeRate({ countryIsoCode: 'DE', countryName: 'Germany' })))
      .toBe('EU — Europe — 欧洲 / Germany (DE)');
    expect(getShippingRateDisplayLabel(makeRate({ countryIsoCode: 'DE', countryName: null })))
      .toBe('EU — Europe — 欧洲 / DE');
  });

  it('formats compact chip labels', () => {
    expect(getShippingRateChipLabel(makeRate())).toBe('EU');
    expect(getShippingRateChipLabel(makeRate({ countryIsoCode: 'DE' }))).toBe('EU/DE');
    expect(getShippingRateChipLabel(makeRate({ regionCode: 'CUSTOM' as ShippingContinentCode }))).toBe('CUSTOM');
  });
});

describe('resolveShippingRatesForCountry', () => {
  const rates = [
    makeRate({ id: 'de', countryIsoCode: 'DE', countryCode: 'DE' }),
    makeRate({ id: 'eu', regionCode: 'EUROPE', countryCode: 'EUROPE' }),
    makeRate({ id: 'other', regionCode: 'OTHER', countryCode: 'OTHER' }),
    makeRate({ id: 'disabled-de', countryIsoCode: 'DE', enabled: false }),
  ];

  it('returns an empty array for blank country code', () => {
    expect(resolveShippingRatesForCountry(rates, '  ', {})).toEqual([]);
  });

  it('prefers exact country rates over continent rates', () => {
    expect(resolveShippingRatesForCountry(rates, 'de', { DE: 'EUROPE' }).map((rate) => rate.id))
      .toEqual(['de']);
  });

  it('falls back to continent rates when no exact country rate exists', () => {
    expect(resolveShippingRatesForCountry(rates, 'FR', { FR: 'EUROPE' }).map((rate) => rate.id))
      .toEqual(['eu']);
  });

  it('falls back to OTHER rates when no country or continent mapping matches', () => {
    expect(resolveShippingRatesForCountry(rates, 'JP', {}).map((rate) => rate.id)).toEqual(['other']);
  });

  it('returns an empty array when no rate matches at all', () => {
    const withoutOther = rates.filter((rate) => rate.id !== 'other');
    expect(resolveShippingRatesForCountry(withoutOther, 'JP', {})).toEqual([]);
  });

  it('ignores disabled rates in every matching tier', () => {
    const onlyDisabled = [makeRate({ id: 'off', countryIsoCode: 'DE', enabled: false })];
    expect(resolveShippingRatesForCountry(onlyDisabled, 'DE', { DE: 'EUROPE' })).toEqual([]);
  });
});
