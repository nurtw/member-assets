import { describe, expect, it } from 'vitest';

import {
  IMPORTED_REACH_PERMISSIONS,
  reachesVehicle,
  unitMayBeSet,
} from './imported-reach.js';

const away = {
  imported: true,
  heldOverVehicle: false,
  heldAnywhere: true,
  recordsAnywhere: true,
};

describe('reachesVehicle', () => {
  it('names exactly three permissions that reach beyond the area', () => {
    // Widening this list widens every enumerator's reach across the Union.
    expect([...IMPORTED_REACH_PERMISSIONS]).toEqual([
      'vehicle.read',
      'vehicle.record',
      'sticker.attach',
    ]);
  });

  it('lets an enumerator reach an imported vehicle in another branch', () => {
    for (const permission of IMPORTED_REACH_PERMISSIONS) {
      expect(reachesVehicle({ ...away, permission })).toBe(true);
    }
  });

  it('never reaches a vehicle added through the System outside the area', () => {
    expect(
      reachesVehicle({ ...away, imported: false, permission: 'vehicle.read' }),
    ).toBe(false);
  });

  it('never widens declaring, amending at any time, or changing a status', () => {
    for (const permission of [
      'vehicle.declare',
      'vehicle.update',
      'vehicle.update_imported',
      'vehicle.suspend',
      'vehicle.read_restricted',
    ]) {
      expect(reachesVehicle({ ...away, permission })).toBe(false);
    }
  });

  it('needs vehicle.record somewhere, and the permission itself somewhere', () => {
    expect(
      reachesVehicle({ ...away, recordsAnywhere: false, permission: 'vehicle.read' }),
    ).toBe(false);
    expect(
      reachesVehicle({ ...away, heldAnywhere: false, permission: 'sticker.attach' }),
    ).toBe(false);
  });

  it('keeps the ordinary rule inside the area', () => {
    expect(
      reachesVehicle({
        permission: 'vehicle.update',
        imported: false,
        heldOverVehicle: true,
        heldAnywhere: true,
        recordsAnywhere: false,
      }),
    ).toBe(true);
  });
});

describe('unitMayBeSet', () => {
  const branchPath = '/c/z/b/';
  it('allows a unit of the vehicle’s own branch while it has none', () => {
    expect(
      unitMayBeSet({
        hasUnit: false,
        branchPath,
        targetLevel: 'UNIT',
        targetPath: '/c/z/b/u/',
      }),
    ).toBe(true);
  });

  it('refuses another branch’s unit, a branch, or a second unit', () => {
    expect(
      unitMayBeSet({
        hasUnit: false,
        branchPath,
        targetLevel: 'UNIT',
        targetPath: '/c/z/other/u/',
      }),
    ).toBe(false);
    expect(
      unitMayBeSet({
        hasUnit: false,
        branchPath,
        targetLevel: 'BRANCH',
        targetPath: branchPath,
      }),
    ).toBe(false);
    expect(
      unitMayBeSet({
        hasUnit: true,
        branchPath,
        targetLevel: 'UNIT',
        targetPath: '/c/z/b/u/',
      }),
    ).toBe(false);
  });
});
