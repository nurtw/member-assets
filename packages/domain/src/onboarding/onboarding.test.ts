import { describe, expect, it } from 'vitest';

import { EXTERNAL_CHECK_FIELDS } from '../verification/external.js';
import {
  driverMatch,
  ONBOARDING_SEARCH_FIELDS,
  onboardingSearchFields,
} from './onboarding.js';

describe('onboardingSearchFields', () => {
  it('carries only what the profile names', () => {
    expect(onboardingSearchFields(['driver_name', 'plate_number'])).toEqual([
      'plate_number',
      'driver_name',
    ]);
    expect(onboardingSearchFields([])).toEqual([]);
  });

  it('never carries a field outside the search, whatever the profile says', () => {
    expect(
      onboardingSearchFields(['membership_status', 'declaration_status']),
    ).toEqual([]);
  });

  it('keeps the driver’s name out of every verification check', () => {
    expect(ONBOARDING_SEARCH_FIELDS).toContain('driver_name');
    for (const fields of Object.values(EXTERNAL_CHECK_FIELDS)) {
      expect(fields).not.toContain('driver_name');
    }
  });
});

describe('driverMatch', () => {
  it('is the one active member holding the number', () => {
    expect(driverMatch(['a'])).toBe('a');
  });

  it('is nobody when none holds it, or several share it', () => {
    expect(driverMatch([])).toBeNull();
    expect(driverMatch(['a', 'b'])).toBeNull();
  });
});
