# Session Handoff

**Last revised:** 26 November 2026

Cold start: read `CLAUDE.md` first. Three rules outrank every default: no
`Co-Authored-By` or "Generated with Claude Code" anywhere; `data/` stays out of version
control, docs, plans, commits, and fixtures; the previous operator is never named.

## Status

Item 70 (`plans/70-enumerator-links-driver.md`) is **built, verified, and committed** (`6992677`).
The owner accepted the recommendations on VEH-45, VEH-46, VEH-47, and GOV-27
(PRD revision 1.22). Items 69, 71, and 72 are planned.

## Active roadmap item

None in progress. Next: **69** (plate check first, which calls item 70's route), then 71,
then 72.

## Done this session

- `POST /vehicles/:id/driver` (`vehicle.record`): links an active member, in the caller's
  `member.read` scope, to a vehicle with no driver. It never replaces a driver and spends no
  one edit. It is audited as `vehicle.link_driver`. `VehicleDetail.driverLink` comes from
  `driverLinkRight` (domain).
- The Field enumerator role gains `member.read`. Home hides the area's member counts from
  field-only officers (GOV-25).
- Web: "Link a driver" on the vehicle's Details tab. `MemberPicker` takes `statuses`.
- Docs: QUESTIONS 1.28 (VEH-45 to 47, GOV-27 answered; EXT-22 open, waiting on the
  Ministry's letter), PRD 1.22 (Requirements 9.10, 9.11, 9.15, 13.9), roadmap, `CLAUDE.md`,
  `openapi.json`.
- Earlier, 21 November (not yet committed): the test records from before 14 November were
  deleted on Neon (`test_records.removed`). The two media files may still be in storage.

## Current state

- Verified: domain 573, contracts 162, web 125; typecheck and lint for api and web;
  e2e vehicle suite 83 of 83 and openapi suite 15 of 15 on the local database. The full e2e
  suite was not rerun.
- **Neon: `db:deploy` (nothing pending) and `db:seed` ran on 26 November** on the owner's
  go-ahead. The enumerator role there holds `member.read`. The code is committed as
  `6992677`; until it is deployed, the live Home shows enumerators their area's member counts.
- Run e2e and `docs:openapi` with `DATABASE_URL` exported for the local database (root
  `.env.example`), plus `NODE_ENV=test` for `docs:openapi`.

## Conflicts

- GOV-27's member count waits on EXT-22. Do not build it until the Ministry's letter answers.

## Do NOT

- Let an enumerator replace a linked driver, or name the driver in item 69's plate check.
- Count `stickersAttached` as vehicles onboarded, or show a declared figure to anyone but a
  holder of `vehicle.declare`.
- Run a one-off command, edit `apps/api/.env`, write Neon rows, or push without a go-ahead.
- Use `sed -i` on a CRLF file: it strips the CRs.
- Start a `setInterval` that touches the database: register with `HousekeepingService`.
