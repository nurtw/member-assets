# 71 — onboarded-vehicles-list

## Item
The super administrator's list of onboarded vehicles: declare them, assign or change
drivers, and see where each sticker came from.

## Source
The owner's voice note of 26 November 2026, `QUESTIONS.md` **VEH-47** (open). Would amend
GOV-21 and VEH-41 (sticker origin shown per vehicle). Builds on items 63, 64, 68.

## Goal
`/vehicles/onboarded` lists every vehicle with a sticker attached (GOV-26), filterable by
imported or added, declared or not, and no driver. It shows each sticker's origin as
"Imported register" or "New stock". Ticked rows can be declared in bulk.

## Approach
1. Contracts: `onboardedVehiclesQuerySchema` (`q`, `vehicle: IMPORTED|ADDED`,
   `declared: yes|no`, `noDriver`, `limit`, `cursor`) and `OnboardedVehicleRow` (id, plate,
   category, branch/unit, onboarded at, sticker origin group, declared, driver name or null).
2. API: `GET /reports/onboarded-vehicles` under `vehicle.declare` (the super administrator
   alone, VEH-43). Filter on a sticker with `attachedAt` set (as `vehicleCounts` does), reuse `stickerOriginGroup` and
   `firstAttachments`, and use explicit selects. No phone or address; the report e2e
   already fails on those words.
3. Web: a new page under Vehicles in `OFFICER_NAVIGATION`, gated on `vehicle.declare`.
   `ListToolbar` filters, a `Table stacked`, and tick-to-declare using
   `lib/bulk-declare.ts` (`chunk`, `isTickable`). A row links to the vehicle page, whose
   existing form assigns or changes the driver.
4. Docs: record the GOV-21 amendment in VEH-47 and `CLAUDE.md` once answered.
5. Tests: e2e (only onboarded rows, filters, refused without `vehicle.declare`, no
   phone/address), and web unit tests for the filter-to-query mapping.

## Files likely touched
`packages/contracts/src/report.ts`, `apps/api/src/report/report.{controller,service}.ts`,
`apps/api/test/report.e2e-spec.ts`, `apps/web/src/app/(app)/vehicles/onboarded/page.tsx`,
`apps/web/src/lib/navigation.ts`, `CLAUDE.md`, `openapi.json`.

## Out of scope
Changing drivers inline in the list (the vehicle page does it). Bulk undeclare (VEH-44).
Showing the origin to anyone but the super administrator.

## Definition of done
- [x] Only vehicles with a sticker attached appear, with their sticker origin and declared state.
- [x] Ticked rows declare through `declare-many`.
- [x] No other officer can reach the route or the page.
- [x] Tests, typecheck, lint pass; `openapi.json` regenerated; VEH-47 answered.

Built 26 November 2026. Paged by `offset`, as item 65's list is, not by cursor. "Link a
driver" in a row opens the vehicle's Manage tab.
