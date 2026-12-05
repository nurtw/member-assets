# 77 — external-onboarding

## Item
The Ministry of Transport adds vehicles and their drivers to the Union's register through the
API, searching by plate first. A vehicle it adds is declared at once; its driver becomes a
member.

## Source
The owner's voice note of 2 December 2026, `QUESTIONS.md` **EXT-23** (as recommended, except
that the search shows the driver's name). PRD Requirement 12.12, revision 1.24.

## Goal
With the scope `vehicle:onboard`, an organisation can:
- read the active units (with their branch and zone) and the vehicle categories;
- search a plate and learn whether it is on the register, with the fields its profile allows,
  `driver_name` among them;
- add a vehicle with its driver to a unit it names, or be told the plate is a duplicate.

## Approach
1. Contracts: the scope `vehicle:onboard`; snake_case bodies `externalOnboardingSearchSchema`
   (`plate_number`) and `externalOnboardingVehicleSchema` (`unit_id`, `vehicle`, `owner`
   optional, `driver` as the registration form requires, `next_of_kin`), built from the
   registration schemas so the rules are one; response types.
2. Domain: `driver_name` in the verification catalogue (`EXTERNAL`); the search's fields,
   `ONBOARDING_SEARCH_FIELDS`; `driverMatch` (exactly one active member with the telephone).
3. Schema: `vehicle.added_by_api_client_id` and
   `membership_application.registered_by_api_client_id`, both nullable.
4. API, a module `src/onboarding/` with `ExternalOnboardingController` (`/onboarding`), each
   route `@RequireScope('vehicle:onboard')` and logged by `ExternalRequestLogInterceptor`:
   - `GET /onboarding/options`: units and categories (result class `METADATA`).
   - `POST /onboarding/vehicles/search` (200): `ON_REGISTER` or `NOT_ON_REGISTER`, by
     `RECORD_BLOCKING_STATUSES`, projected through the profile on the `EXTERNAL` channel.
   - `POST /onboarding/vehicles` (201): in one transaction, register or link the driver and
     create the vehicle `ACTIVE` and declared in the unit. 409 for a plate on the register;
     404 for a unit that is not an active unit. Audited `member.register` (when new),
     `vehicle.declare` with `after.by: 'ORGANISATION'`, actor the organisation.
   `MembershipService` gains `registerInTransaction`, shared with `create`, so a registration
   is written one way.
5. Portal usage: `ADDED` and `SEARCH` count as their own classes, never as a match.
6. Docs: `API.md` section "Adding vehicles" (search first, collect the driver, the duplicate
   error); the `/docs` page's words; `openapi.json` regenerated; `openapi.e2e-spec.ts` pins
   the integration routes (seven to ten).
7. Tests: e2e `onboarding.e2e-spec.ts`: scope required; options; search on/off the register
   and `driver_name` only through a profile naming it; add creates an active member and a
   declared vehicle; an existing member's telephone links; a duplicate is 409 and writes
   nothing; a branch is not a unit; no response mentions declaring.

## Files likely touched
`packages/contracts/src/{scopes,onboarding,index}.ts`, `packages/domain/src/verification/`,
`apps/api/prisma/`, `apps/api/src/onboarding/`, `apps/api/src/membership/membership.service.ts`,
`apps/api/src/app.module.ts`, `apps/api/test/onboarding.e2e-spec.ts`,
`apps/api/test/openapi.e2e-spec.ts`, `apps/web/src/components/api-docs.tsx`,
`docs/reference/API.md`, `docs/reference/openapi.json`, `PRD.md`, `CLAUDE.md`.

## Out of scope
Approving the Ministry's application (the super administrator, on `/organisations`, after
confirming by telephone or letter). A photograph or signature from outside. Changing a vehicle
or member after it is added. Adding `driver_name` to the verification checks.

## Definition of done
- [x] Options, search, and add work under `vehicle:onboard` only.
- [x] Added vehicles are declared and placed in the unit; drivers linked or registered.
- [x] Duplicates are refused with nothing written; nothing external mentions declaring.
- [x] `driver_name` reaches only a profile that names it.
- [ ] e2e, domain, typecheck, lint pass; `openapi.json` regenerated; API.md, PRD 1.24, and
      `CLAUDE.md`.
