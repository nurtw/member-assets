# 75 — officer-history

## Item
Each officer's work from the start to date, and the records behind the counts.

## Source
The owner's voice note of 28 November 2026, `QUESTIONS.md` **GOV-29** (accepted as
recommended). Builds on item 66's onboarding report and item 74's sticker count. PRD revision
1.23 when built.

## Goal
A reader of the onboarding report picks a range, "since the start" included, and sees one
row per officer: vehicles onboarded (legacy and new) and that officer's share of all vehicles
onboarded in the range, vehicles recorded, members registered, and stickers assigned
(imported register and new stock), with totals. Opening an officer lists the vehicles they
onboarded and the members they registered.

## Approach
1. Domain: a range that may be open at the start (`readOfficerRange`: `from` absent means
   since the first record), still Lagos days; `share` computed from the exact counts.
2. Contracts: `OfficerHistory { from: string | null, to, rows: OfficerHistoryRow[], totals }`
   and `OfficerRecords` (vehicles: id, plate, type, first attached at, sticker origin group;
   members: id, full name, membership number, registered at). No telephone, address, owner,
   chassis number, or declared figure.
3. API, under `report.read` and scoped as item 66 is (`scopesHolding`, the vehicle's unit or
   branch path, the member's organisation):
   - `GET /reports/officers?from&to`: grouped counts, the same rules as the onboarding report
     (`firstAttachments` for vehicles onboarded, so a replacement credits nobody; every
     attachment for stickers assigned, as item 74).
   - `GET /reports/officers/:userId/records?from&to&kind=vehicles|members&page`: paginated,
     only records inside the reader's scope; an officer the reader cannot see answers 404.
   Audited as `report.officers.view` and `report.officer_records.view`.
   **As built:** no audit event, like every other route in `src/report/`; both are read-only
   counts and lists over what the reader may already open. Add one only if the Union asks.
4. Web: a tab "By officer, to date" on the onboarding report (`/reports/onboarding`), with the
   range picker defaulting to "since the start"; each row opens the officer's records, vehicles
   and members in two tabs, each row linking to the vehicle's or member's page.
   **As built:** a page of its own, `/reports/officers` ("By officer" under Reports), linked
   from the onboarding report's header; the records are `/reports/officers/[id]`.
5. Tests: e2e: totals across more than 92 days; share adds up; a branch administrator sees only
   their branch's officers and records; no phone, address, or declared figure in either
   response (`report.e2e-spec.ts`'s word checks). Web unit tests for the share and the range.

## Files likely touched
`packages/domain/src/report/onboarding.ts`, `packages/contracts/src/report.ts`,
`apps/api/src/report/report.{service,controller}.ts`, `apps/api/test/report.e2e-spec.ts`,
`apps/web/src/app/(app)/reports/onboarding/page.tsx`, a new officer records page,
`apps/web/src/lib/navigation.ts` if a new route is added, `PRD.md`, `CLAUDE.md`,
`docs/reference/openapi.json`.

## Out of scope
Exports. Changing the daily onboarding report. Officers' names to anyone without
`report.read` (GOV-25).

## Definition of done
- [x] Per-officer totals for any range, "since the start" included, with each officer's share.
- [x] Stickers assigned split into imported register and new stock.
- [x] Each officer's vehicles and members listed, within the reader's area, with no contact
      details.
- [x] e2e, web, typecheck, lint pass; `openapi.json` regenerated; PRD 1.23 and `CLAUDE.md`.
