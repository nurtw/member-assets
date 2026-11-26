import { describe, expect, it } from 'vitest';

import {
  ATTACH_STICKER_PERMISSION,
  DECLARE_PERMISSION,
  PERMISSIONS,
  PERMISSION_CODES,
  READ_INTERNAL_DOCS_PERMISSION,
  RECORD_VEHICLE_PERMISSION,
  STOCK_INTAKE_PERMISSION,
  SYSTEM_ROLES,
} from './permissions.js';

describe('permission catalogue', () => {
  it('has no duplicate codes', () => {
    expect(new Set(PERMISSION_CODES).size).toBe(PERMISSION_CODES.length);
  });

  it('names every permission resource.action', () => {
    // Matches the audit trail's action convention, so a permission and the event
    // it produces read the same in both places.
    for (const code of PERMISSION_CODES) {
      expect(code).toMatch(/^[a-z][a-z_]*\.[a-z][a-z_]*$/);
    }
  });

  it('defines no broad scope-like permission', () => {
    // PRD Requirement 12.4 — a permission that does not exist cannot be granted
    // by mistake. These are the shapes the proposal names explicitly.
    for (const code of PERMISSION_CODES) {
      expect(code).not.toMatch(/^database\.|\.all$|^.*\.read_all$/);
    }
  });

  it('gives every permission a description', () => {
    for (const permission of PERMISSIONS) {
      expect(permission.description.length).toBeGreaterThan(10);
    }
  });

  it('enables step-up only for changing the NURTW settlement account', () => {
    // Decision 9.7.3 — the capability is built but almost nothing enables it;
    // vehicle.declare was expressly determined not to require it.
    // PAY-13 is the one exception: password re-entry to change the account
    // every due settles to, in place of a second approver.
    const stepUpPermissions = PERMISSIONS.filter(
      (permission) => permission.requiresStepUp === true,
    ).map((permission) => permission.code);

    expect(stepUpPermissions).toEqual(['payment.manage_settlement']);
  });
});

describe('system roles', () => {
  it('defines the eleven roles of PRD §16 plus the Field enumerator of revision 1.3', () => {
    expect(SYSTEM_ROLES).toHaveLength(12);
    expect(SYSTEM_ROLES.map((role) => role.code)).toContain('FIELD_ENUMERATOR');
  });

  it('has no duplicate role codes', () => {
    const codes = SYSTEM_ROLES.map((role) => role.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('references only permissions that exist in the catalogue', () => {
    // A bundle naming a permission that was renamed or removed would silently
    // grant nothing, and the role would look correct while conferring less than
    // intended.
    const known = new Set(PERMISSION_CODES);
    for (const role of SYSTEM_ROLES) {
      for (const permission of role.permissions) {
        expect(
          known,
          `${role.code} references unknown ${permission}`,
        ).toContain(permission);
      }
    }
  });

  it('gives the super administrator the whole catalogue', () => {
    const superAdmin = SYSTEM_ROLES.find(
      (r) => r.code === 'SUPER_ADMINISTRATOR',
    );
    expect([...(superAdmin?.permissions ?? [])].sort()).toEqual(
      [...PERMISSION_CODES].sort(),
    );
  });
});

describe('vehicle.declare containment', () => {
  /**
   * ARCHITECTURE.md Decision 9.7 — `vehicle.declare` belongs to the super
   * administrator alone, and reaches anyone else only by express per-user grant.
   *
   * This is the single most load-bearing assertion in this file. The permission
   * is the only route by which a declaration can come into existence (PRD §9.5),
   * so adding it to a convenient-looking bundle would quietly undo the control.
   */
  it('appears in the super administrator bundle and no other', () => {
    const holders = SYSTEM_ROLES.filter((role) =>
      (role.permissions as readonly string[]).includes(DECLARE_PERMISSION),
    ).map((role) => role.code);

    expect(holders).toEqual(['SUPER_ADMINISTRATOR']);
  });

  it('is absent from the vehicle-record officer bundle', () => {
    // The role whose name most invites the mistake.
    const officer = SYSTEM_ROLES.find(
      (r) => r.code === 'VEHICLE_RECORD_OFFICER',
    );
    expect(officer?.permissions as readonly string[]).not.toContain(
      DECLARE_PERMISSION,
    );
    // It can still read and amend declarations — only creation is withheld.
    expect(officer?.permissions as readonly string[]).toContain(
      'vehicle.update',
    );
  });

  it('is absent from the branch and unit administrator bundle', () => {
    const admin = SYSTEM_ROLES.find(
      (r) => r.code === 'BRANCH_UNIT_ADMINISTRATOR',
    );
    expect(admin?.permissions as readonly string[]).not.toContain(
      DECLARE_PERMISSION,
    );
  });
});

describe('vehicle.update_imported', () => {
  it('marks the senior roles: the administrators and the super administrator', () => {
    const holders = SYSTEM_ROLES.filter((role) =>
      (role.permissions as readonly string[]).includes('vehicle.update_imported'),
    ).map((role) => role.code);

    expect(holders).toEqual(['SUPER_ADMINISTRATOR', 'BRANCH_UNIT_ADMINISTRATOR']);
  });

  it('is absent from the field enumerator and the vehicle-record officer', () => {
    for (const code of ['FIELD_ENUMERATOR', 'VEHICLE_RECORD_OFFICER']) {
      const role = SYSTEM_ROLES.find((r) => r.code === code);
      expect(role?.permissions as readonly string[]).not.toContain(
        'vehicle.update_imported',
      );
    }
  });
});

describe('sticker.stock_intake containment', () => {
  /**
   * PRD Requirement 9A.8 (VEH-29) — a legacy barcode proves nothing by itself,
   * so whoever may add one to stock decides which stickers count. The owner
   * holds it, and gives it to named officers. `sticker.manage_stock` is a
   * different permission and does not confer it.
   */
  it('appears in the super administrator bundle and no other', () => {
    const holders = SYSTEM_ROLES.filter((role) =>
      (role.permissions as readonly string[]).includes(STOCK_INTAKE_PERMISSION),
    ).map((role) => role.code);

    expect(holders).toEqual(['SUPER_ADMINISTRATOR']);
  });
});

describe('docs.read_internal containment', () => {
  /**
   * Item 54 — the owner's direction of 19 October 2026: the full API reference
   * is shown only to the super administrator. It reaches anyone else only by an
   * express grant.
   */
  it('appears in the super administrator bundle and no other', () => {
    const holders = SYSTEM_ROLES.filter((role) =>
      (role.permissions as readonly string[]).includes(
        READ_INTERNAL_DOCS_PERMISSION,
      ),
    ).map((role) => role.code);

    expect(holders).toEqual(['SUPER_ADMINISTRATOR']);
  });
});

describe('field enumerator records but never declares', () => {
  /**
   * PRD Requirement 9.7 / QUESTIONS.md VEH-23 — enumerators capture; somebody
   * else declares, attaches, and approves. The role exists precisely so that
   * enumerators need not be granted `vehicle.declare`, so holding it here would
   * defeat the point of creating the role at all.
   */
  const enumerator = SYSTEM_ROLES.find((r) => r.code === 'FIELD_ENUMERATOR');
  const held = (enumerator?.permissions ?? []) as readonly string[];

  it('can register a member and record a vehicle', () => {
    expect(held).toContain('member.create');
    expect(held).toContain(RECORD_VEHICLE_PERMISSION);
  });

  it('reads members, to link one as a vehicle\'s driver (item 70)', () => {
    expect(held).toContain('member.read');
    expect(held).not.toContain('member_sensitive.read');
    expect(held).not.toContain('member.update');
  });

  it('cannot declare or attach a sticker', () => {
    expect(held).not.toContain(DECLARE_PERMISSION);
    expect(held).not.toContain(ATTACH_STICKER_PERMISSION);
  });

  it('has no application to decide: registering needs no approval (item 61)', () => {
    const codes = PERMISSIONS.map((entry) => entry.code as string);
    expect(codes).not.toContain('application.decide');
    expect(codes).not.toContain('application.review');
  });
});

describe('verification officer holds no write permission', () => {
  it('carries only read and verify permissions', () => {
    // PRD §9.5–9.6 — verification is read-only without exception. Expressed here
    // as data so the role cannot drift into holding a write permission.
    const officer = SYSTEM_ROLES.find((r) => r.code === 'VERIFICATION_OFFICER');
    const writeVerbs =
      /\.(declare|create|update|issue|approve|replace|suspend|revoke|manage|decide|grant|export)$/;

    for (const permission of officer?.permissions ?? []) {
      expect(permission, `${permission} is a write permission`).not.toMatch(
        writeVerbs,
      );
    }
  });
});

describe('external organisations receive no internal permission', () => {
  it('defines no permission granting unrestricted record access', () => {
    // PRD Requirement 16.1 — no external organisation may receive administrator,
    // record-editing, issuance, or unrestricted database privileges. Internal
    // permissions and external scopes share no storage (Decision 9.8); this test
    // guards the catalogue against a permission that would blur the two.
    for (const code of PERMISSION_CODES) {
      expect(code).not.toMatch(/^client\.|^external\./);
    }
  });
});
