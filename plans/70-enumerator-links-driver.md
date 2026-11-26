# 70 — enumerator-links-driver

## Item
A field enumerator links a registered member, as driver, to a vehicle with no driver,
including an imported one.

## Source
The owner's voice note of 26 November 2026, `QUESTIONS.md` **VEH-46** (open). Amends VEH-40
and item 62, whose one edit may not change the linked member (`FIELDS_LOCKED_TO_ONE_EDIT`).

## Goal
From a vehicle's page, or from item 69's plate check, an officer holding `vehicle.record`
links a member to a vehicle in their area that has no driver. The act is separate from the
one edit, audited, and cannot replace a driver already linked.

## Approach
1. Domain: `driverLinkRight({ canRecord, canUpdate, hasDriver })` → `LINK`, `CHANGE`,
   `NONE`. Only holders of `vehicle.update` / `vehicle.update_imported` may `CHANGE`.
2. API: `POST /vehicles/:id/driver` (`vehicle.record`, body `{ memberId }`). Check
   `can(vehicle.record)` over the vehicle's path and that the member is active and inside
   the caller's scope, with one 404 for both. Write with a conditional `updateMany` where
   `declaredByMemberId` is null; if none is updated, answer 409. Audit it as
   `vehicle.link_driver` with ids only. It does not touch `importedEditedAt`.
3. Roles: add `member.read` to `FIELD_ENUMERATOR` (VEH-46 point 3) so `MemberPicker` works.
   That projection carries no contact data. On Neon this needs `db:seed` after deploy.
4. `VehicleDetail` carries `driverLink: 'LINK' | 'CHANGE' | 'NONE'`.
5. Web: a "Link a driver" action on the vehicle page when `driverLink === 'LINK'`, using
   `components/member-picker.tsx` in a dialog. Item 69 calls the same route.
6. Tests: domain table, e2e (link, race, out of scope, driver already linked, inactive
   member), and a role-bundle test.

## Files likely touched
`packages/domain/src/vehicle/`, `packages/contracts/src/{vehicle,permissions}.ts`,
`apps/api/src/vehicle/`, `apps/api/test/vehicle.e2e-spec.ts`,
`apps/web/src/app/(app)/vehicles/[id]/`, `apps/web/src/components/member-picker.tsx`,
`CLAUDE.md` (item 62 section), `openapi.json`.

## Out of scope
Changing or removing a linked driver (administrators, unchanged). Linking from the list
(item 71).

## Definition of done
- [x] An enumerator links a member to a driverless vehicle in scope, imported or not, without spending the one edit.
- [x] Two links at once: one wins, the other gets 409.
- [x] An enumerator can never replace a driver.
- [x] Tests, typecheck, lint pass; `openapi.json` regenerated; VEH-46 answered.

Built 26 November 2026. The route answers 201, like the other `POST` acts on a vehicle.
Home hides the area's member counts from a field-only officer, since the role now reads
members (GOV-25).
