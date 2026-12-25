import { describe, expect, it } from 'vitest';

import {
  getShippingRateScopeKey,
  validateShippingRateScope,
} from '@/lib/shipping-rate-uniqueness';
import type { ShippingCountryRateConfig } from '@/lib/commerce-config';

type Rate = Pick<ShippingCountryRateConfig, 'id' | 'shippingMethodCode' | 'regionCode' | 'countryIsoCode'>;

const existing: Rate[] = [
  { id: 'r1', shippingMethodCode: 'DHL', regionCode: 'EUROPE', countryIsoCode: 'DE' },
  { id: 'r2', shippingMethodCode: 'DHL', regionCode: 'ASIA', countryIsoCode: null },
  { id: 'r3', shippingMethodCode: 'UPS', regionCode: 'EUROPE', countryIsoCode: 'DE' },
];

describe('getShippingRateScopeKey', () => {
  it('normalizes country ISO code and uses * for region-wide rates', () => {
    expect(getShippingRateScopeKey({ regionCode: 'EUROPE', countryIsoCode: ' de ' })).toBe('EUROPE::DE');
    expect(getShippingRateScopeKey({ regionCode: 'ASIA', countryIsoCode: null })).toBe('ASIA::*');
    expect(getShippingRateScopeKey({ regionCode: 'ASIA', countryIsoCode: '  ' })).toBe('ASIA::*');
  });
});

describe('validateShippingRateScope', () => {
  it('allows a new scope under the same shipping method', () => {
    expect(validateShippingRateScope(existing as ShippingCountryRateConfig[], {
      shippingMethodCode: 'DHL',
      regionCode: 'ASIA',
      countryIsoCode: 'JP',
    })).toEqual({ ok: true });
  });

  it('allows the same scope under a different shipping method', () => {
    expect(validateShippingRateScope(existing as ShippingCountryRateConfig[], {
      shippingMethodCode: 'FEDEX',
      regionCode: 'EUROPE',
      countryIsoCode: 'DE',
    })).toEqual({ ok: true });
  });

  it('allows editing the existing rate itself', () => {
    expect(validateShippingRateScope(existing as ShippingCountryRateConfig[], {
      shippingMethodCode: 'DHL',
      regionCode: 'EUROPE',
      countryIsoCode: ' de ',
      editingId: 'r1',
    })).toEqual({ ok: true });
  });

  it('detects duplicate country-specific rates case-insensitively', () => {
    expect(validateShippingRateScope(existing as ShippingCountryRateConfig[], {
      shippingMethodCode: 'DHL',
      regionCode: 'EUROPE',
      countryIsoCode: 'de',
    })).toEqual({ ok: false, message: '该物流方式下已存在相同地区与国家的费率' });
  });

  it('detects duplicate region-wide rates', () => {
    expect(validateShippingRateScope(existing as ShippingCountryRateConfig[], {
      shippingMethodCode: 'DHL',
      regionCode: 'ASIA',
      countryIsoCode: '',
    })).toEqual({ ok: false, message: '该物流方式下已存在相同地区的费率' });
  });

  it('does not confuse region-wide and country-specific rates in the same region', () => {
    expect(validateShippingRateScope(existing as ShippingCountryRateConfig[], {
      shippingMethodCode: 'DHL',
      regionCode: 'EUROPE',
      countryIsoCode: null,
    })).toEqual({ ok: true });
  });
});
