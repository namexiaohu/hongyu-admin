import { describe, expect, it } from 'vitest';

import {
  SHIPPING_CONTINENTS,
  getShippingContinent,
  getShippingContinentLabel,
  getShippingContinentSelectOptions,
  getShippingContinentShortLabel,
  isShippingContinentCode,
  migrateLegacyRegionCode,
} from '@/lib/shipping-continents';

describe('shipping continent lookups', () => {
  it('recognizes all defined continent codes', () => {
    for (const continent of SHIPPING_CONTINENTS) {
      expect(isShippingContinentCode(continent.code)).toBe(true);
      expect(getShippingContinent(continent.code)).toEqual(continent);
    }
    expect(isShippingContinentCode('MARS')).toBe(false);
    expect(getShippingContinent('UNKNOWN')).toBeNull();
  });

  it('formats full, short and fallback labels', () => {
    expect(getShippingContinentLabel('ASIA')).toBe('AS — Asia — 亚洲');
    expect(getShippingContinentLabel('MARS')).toBe('MARS');
    expect(getShippingContinentShortLabel('EUROPE')).toBe('EU — 欧洲');
    expect(getShippingContinentShortLabel('MARS')).toBe('MARS');
  });

  it('filters excluded codes from select options', () => {
    expect(getShippingContinentSelectOptions()).toHaveLength(SHIPPING_CONTINENTS.length);
    const options = getShippingContinentSelectOptions(['OTHER', 'ANTARCTICA']);
    expect(options).toHaveLength(SHIPPING_CONTINENTS.length - 2);
    expect(options.some((option) => option.value === 'OTHER')).toBe(false);
    expect(options.find((option) => option.value === 'ASIA')?.label).toBe('AS — Asia — 亚洲');
  });
});

describe('migrateLegacyRegionCode', () => {
  it.each([
    ['us', { regionCode: 'NORTH_AMERICA', countryIsoCode: 'US' }],
    [' CA ', { regionCode: 'NORTH_AMERICA', countryIsoCode: 'CA' }],
    ['GB', { regionCode: 'EUROPE', countryIsoCode: 'GB' }],
    ['de', { regionCode: 'EUROPE', countryIsoCode: 'DE' }],
    ['AU', { regionCode: 'OCEANIA', countryIsoCode: 'AU' }],
    ['OTHER', { regionCode: 'OTHER', countryIsoCode: null }],
    ['JP', { regionCode: 'OTHER', countryIsoCode: null }],
    ['', { regionCode: 'OTHER', countryIsoCode: null }],
  ])('migrates legacy region %s', (legacy, expected) => {
    expect(migrateLegacyRegionCode(legacy)).toEqual(expected);
  });
});
