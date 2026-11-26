# 69 — plate-check-first

## Item
Registration's vehicle step checks the plate before the rest of the form.

## Source
The owner's voice note of 26 November 2026, `QUESTIONS.md` **VEH-45** (open; the note
breaks off). PRD Requirement 9.10. Builds on item 70's linking act.

## Goal
An officer adding a member's vehicle types the plate first. If the plate is already on
record they are told at once, not after filling in every detail. Where the vehicle is in
their area and has no driver, they link the member to it instead.

## Approach
1. Contracts: `plateCheckSchema` (`plateNumberDisplay`) and `PlateCheckResult`:
   `{ onRecord: false }`, or `{ onRecord: true, linkable: { id, plateNumberDisplay } | null }`.
   Name no driver, owner, area, or status.
2. API: `POST /vehicles/plate-check` under `vehicle.record`. Send the plate in the body so it
   stays out of URLs. Look it up on `plateNumberNormalized` across `RECORD_BLOCKING_STATUSES`,
   the same check `record()` makes. `linkable` only when `can(vehicle.record)` over the
   vehicle's path and `declaredByMemberId` is null. Rate-limit it the way the other internal
   lookups are. Audit it as `vehicle.plate_check`, without the plate.
3. Web `VehicleForm` in `record` mode with a `fixedMember`: start with the plate field alone,
   with a "Check plate" button. If the plate is new, show the rest of the form as today.
   If it is linkable, show "This vehicle is already on record. Link {member} to it?" and
   call item 70's route. Otherwise say "already on record; ask an administrator".
4. Keep `explainConflict` for the race where the plate is recorded between check and save.
5. Tests: the domain/contract schema, an e2e for the three answers (including out of scope
   and driver already linked), and web unit tests for the step's states.

## Files likely touched
`packages/contracts/src/vehicle.ts`, `apps/api/src/vehicle/vehicle.{controller,service}.ts`,
`apps/api/test/vehicle.e2e-spec.ts`, `apps/web/src/components/vehicle-form.tsx`,
`apps/web/src/app/(app)/applications/[id]/vehicles/page.tsx`, `docs/reference/openapi.json`.

## Out of scope
The linking act itself (item 70). Plate checks on `/vehicles/new` outside registration
(add later if the owner asks).

## Definition of done
- [x] A plate on record is reported before the details are entered.
- [x] The answer never names a driver or owner, and offers linking only in scope with no driver.
- [x] A new plate saves as it does today.
- [x] e2e, web, typecheck, lint pass; `openapi.json` regenerated.
- [x] VEH-45 answered, or the owner has accepted the recommendation.

Built 26 November 2026. Not rate-limited: no internal lookup is, and this one is
read-only and audited. `linkable` also needs `vehicle.read` over the vehicle, since the
link route loads it under that. "Save and add another" returns to the plate check.
