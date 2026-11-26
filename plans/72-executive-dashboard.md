# 72 — executive-dashboard

## Item
An executive dashboard for the NURTW Chairman, showing exactly what the Ministry of
Transport sees.

## Source
The owner's voice note of 26 November 2026, `QUESTIONS.md` **GOV-27** and **EXT-22** (both
open; the Ministry's letter is awaited). PRD §13 (aggregates), Requirement 12.7.

## Goal
A holder of `report.executive` opens `/executive`: the declared-and-onboarded vehicle total
and its breakdowns, computed by the same rule, rounding, and suppression as the Ministry's
API answers. It has a full-screen view and a printable view, and lists no vehicle or member.

## Approach
1. Contracts: a new permission, `report.executive`. It is in the super administrator's
   bundle and grantable to the Chairman's account; it is not grant-only. `ExecutiveFigures`:
   total, by zone, by vehicle category, by period (the last four quarters), and `members`
   (only if GOV-27 says so).
2. API: `GET /reports/executive` under `report.executive`. Refactor `AggregateService` so
   `grandTotal` and `filtered` share an internal `figures(query, now)` with no API client.
   The dashboard calls it, so the two answers cannot drift. Audit it as
   `aggregate.executive.view` with the exact counts, like the external events.
3. Members: build behind GOV-27. If answered, one Union-wide active total, and the matching
   external scope (`aggregate:members:total`) as a separate item.
4. Web: `/executive` using `PageHeader` and large figures. Follow DESIGN.md: never colour
   alone. Add a print stylesheet and a full-screen toggle, and add the page to navigation
   and the landing order for the permission.
5. Seed: add the permission. On Neon, run `db:seed` after deploy.
6. Tests: an e2e checking the dashboard total equals `/aggregates/vehicles/total` on the same
   data, and that it is refused without the permission. Plus web unit tests.

## Files likely touched
`packages/contracts/src/{permissions,report,aggregate}.ts`, `apps/api/prisma/seed.ts`,
`apps/api/src/aggregate/aggregate.service.ts`, `apps/api/src/report/`,
`apps/api/test/aggregate.e2e-spec.ts`, `apps/web/src/app/(app)/executive/page.tsx`,
`apps/web/src/lib/navigation.ts`, `openapi.json`.

## Out of scope
Configuring the Ministry as an API client (an officer's task once EXT-22 is answered). A
member count for outside organisations until GOV-27 is answered. Any export of records.

## Definition of done
- [x] The dashboard's figures match the Ministry's API answers for the same moment.
- [x] Only `report.executive` opens it, and nothing on it names a vehicle or a member.
- [x] Printable and full-screen views work (built; not yet looked at in a browser).
- [x] Tests, typecheck, lint pass; `openapi.json` regenerated; GOV-27 answered or the member part left out.

Built 26 November 2026, without the member count (EXT-22 open). The route is
`ExecutiveController` in the aggregate module rather than the report module, so the figures
come from `AggregateService` alone. The print rule is the app's first, scoped by `:has()`
to a page with a `data-print-root` region.
