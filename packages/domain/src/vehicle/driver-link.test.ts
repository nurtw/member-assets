import { describe, expect, it } from 'vitest';

import { driverLinkRight } from './driver-link.js';

const enumerator = { canAmendFully: false, canRecord: true, hasDriver: false };

describe('driverLinkRight', () => {
  it('lets a holder of vehicle.record link a driver where none is linked', () => {
    expect(driverLinkRight(enumerator)).toBe('LINK');
  });

  it('never lets them replace a driver already linked', () => {
    expect(driverLinkRight({ ...enumerator, hasDriver: true })).toBe('NONE');
  });

  it('leaves changing a driver to whoever may amend the vehicle fully', () => {
    expect(driverLinkRight({ ...enumerator, canAmendFully: true })).toBe('CHANGE');
    expect(
      driverLinkRight({ canAmendFully: true, canRecord: false, hasDriver: true }),
    ).toBe('CHANGE');
  });

  it('gives nothing to someone who may neither record nor amend', () => {
    expect(driverLinkRight({ ...enumerator, canRecord: false })).toBe('NONE');
  });
});
