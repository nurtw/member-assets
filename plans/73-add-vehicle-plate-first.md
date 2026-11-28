# 73 — add-vehicle-plate-first

## Item
"Record a vehicle" starts with the plate. An imported vehicle opens with everything already
recorded filled in, and any holder of `vehicle.record` may complete and onboard it, wherever
it sits.

## Source
The owner's voice note of 28 November 2026, `QUESTIONS.md` **VEH-48** (answered question by
question; the owner departed from the recommendation on four parts). It amends VEH-40 (the one
edit), VEH-45 (item 69), and VEH-46 (item 70) for imported vehicles only. PRD revision 1.23
when built.

## Goal
An enumerator on `/vehicles/new` types the plate and is told at once:
- **New plate:** the form opens with the plate filled in, as now.
- **Imported vehicle, anywhere in the Union:** the form opens filled in with every recorded
  detail (the owner's name, telephone, and address, and the chassis number included). They
  may change recorded details and fill the blanks; saving is their one edit. They may set the
  unit, if none is set, to a unit of the vehicle's own branch. Then they may link its driver
  and attach its sticker, and the onboarding is credited to them.
- **A vehicle added through the System:** VEH-45's answer stands (link where in their area
  with no driver, otherwise "ask an administrator").

The same filling-in replaces "ask an administrator" in registration's vehicle step (item 69)
for imported vehicles.

## Approach
1. **One rule, in `packages/domain`:** `importedReach(vehicle)`: an imported vehicle
   (`isLegacyImport`) is within reach of a holder of `vehicle.read`, `vehicle.record`, or
   `sticker.attach` **anywhere** (`canAnywhere`), as well as of those who hold it over its
   path. Nothing else widens: a vehicle added through the System keeps `can(path)`. A test
   pins exactly those three permissions.
2. **API, one helper** (`VehicleService.canOnVehicle`, used by the sticker service too):
   `can(path) || (isLegacyImport && canAnywhere)` for those three. Apply it in `findOne`, the
   one edit (`PATCH /vehicles/:id/imported`), `linkDriver` (the vehicle side; the member must
   still be readable by the caller), the onboarding state and reading, and `attach`. The
   declaration status, `vehicle.declare`, and every list stay scoped as now: an imported
   vehicle outside the area is reached by its plate only, never listed.
3. **Plate check:** `PlateCheckResult` gains `imported: { id, plateNumberDisplay } | null` for
   an imported vehicle the caller can reach. The audit event (`vehicle.plate_check`) records
   the vehicle's id when one is reached, never the plate.
4. **Restricted details:** `findOne` returns `chassisVinRestricted` to whoever reaches an
   imported vehicle through `vehicle.record` (VEH-48 (1)); the owner block is already
   returned. Reading it is audited as `vehicle.read_imported` with the vehicle's id.
5. **The one edit:** `FIELDS_LOCKED_TO_ONE_EDIT` keeps the plate, the branch, and the linked
   member. The unit may be set in the one edit only while it is null, and only to a unit
   beneath the vehicle's branch (`unitWithinBranch` in the domain); anything else is 403
   before the edit is claimed.
6. **Web:** `PlateCheckStep` on `/vehicles/new` in record mode. An `imported` answer opens
   `VehicleForm` in "complete" mode, filled from `GET /vehicles/:id`: every field editable
   except the plate and branch, the unit offered only if empty, and saving through the one
   edit. Then the vehicle's page, with the sticker prompt and "Link a driver". Item 69's step
   in registration gets the same answer. A plain line under the form says the details came
   from the imported register.
7. **Tests:** domain (reach, unit within branch); e2e: an enumerator in branch A completes,
   links a driver to, and attaches a sticker to an imported vehicle in branch B; cannot do any
   of it to a System-added vehicle in branch B; does not see branch B's imported vehicles in
   any list; cannot set a unit of another branch; the one edit is spent. Web unit tests for
   the step's states.

## Files likely touched
`packages/domain/src/vehicle/{imported-edit,imported-reach}.ts`,
`packages/contracts/src/vehicle.ts`, `apps/api/src/vehicle/vehicle.{service,controller}.ts`,
`apps/api/src/sticker/sticker.service.ts`, `apps/api/test/vehicle.e2e-spec.ts`,
`apps/api/test/sticker.e2e-spec.ts`, `apps/web/src/components/{plate-check-step,vehicle-form}.tsx`,
`apps/web/src/lib/plate-check.ts`, `apps/web/src/app/(app)/vehicles/new/page.tsx`,
`apps/web/src/app/(app)/applications/[id]/vehicles/page.tsx`, `PRD.md`, `CLAUDE.md`,
`docs/reference/openapi.json`.

## Out of scope
Moving a vehicle to another branch. Declaring (the super administrator's alone). Widening
reach to vehicles added through the System. A Neon check of where enumerators are assigned:
with this item it no longer decides what they can reach.

## Definition of done
- [x] On `/vehicles/new` a known plate is reported before any detail is typed.
- [x] An imported vehicle anywhere opens filled in, chassis number included, for a holder of
      `vehicle.record`; saving spends their one edit.
- [x] They can set an empty unit within the vehicle's branch, link its driver, and attach its
      sticker; the onboarding is credited to them.
- [x] Nothing changes for vehicles added through the System, for lists, or for declaring.
- [x] Every reach of an out-of-area imported vehicle is audited with its id.
- [x] e2e, web, typecheck, lint pass; `openapi.json` regenerated; PRD 1.23 and `CLAUDE.md`.
