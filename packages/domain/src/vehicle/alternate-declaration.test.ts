import { describe, expect, it } from 'vitest';

import { takesTurn, turnDeclares } from './alternate-declaration.js';

const onRecord = {
  declared: false,
  status: 'ON_RECORD' as const,
  firstAttachment: true,
  plateActiveElsewhere: false,
};

describe('takesTurn', () => {
  it('gives a turn to a vehicle not declared, at its first sticker', () => {
    expect(takesTurn(onRecord)).toBe(true);
  });

  it('gives none to a vehicle already declared', () => {
    expect(takesTurn({ ...onRecord, declared: true, status: 'ACTIVE' })).toBe(false);
  });

  it('gives none to a replacement or any later sticker', () => {
    expect(takesTurn({ ...onRecord, firstAttachment: false })).toBe(false);
  });

  it('gives none to a vehicle retired or archived', () => {
    expect(takesTurn({ ...onRecord, status: 'RETIRED' })).toBe(false);
    expect(takesTurn({ ...onRecord, status: 'ARCHIVED' })).toBe(false);
  });

  it('gives one to a suspended or disputed vehicle not declared', () => {
    expect(takesTurn({ ...onRecord, status: 'SUSPENDED' })).toBe(true);
    expect(takesTurn({ ...onRecord, status: 'DISPUTED' })).toBe(true);
  });

  it('gives none while another vehicle holds the plate active', () => {
    expect(takesTurn({ ...onRecord, plateActiveElsewhere: true })).toBe(false);
  });
});

describe('turnDeclares', () => {
  it('declares the first turn and every other one after it', () => {
    expect([1, 2, 3, 4, 5, 6].map(turnDeclares)).toEqual([
      true,
      false,
      true,
      false,
      true,
      false,
    ]);
  });

  it('refuses a turn that is not a positive whole number', () => {
    expect(() => turnDeclares(0)).toThrow(RangeError);
    expect(() => turnDeclares(1.5)).toThrow(RangeError);
  });
});
