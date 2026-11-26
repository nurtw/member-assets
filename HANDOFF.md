# Session Handoff

**Last revised:** 26 November 2026

Cold start: read `CLAUDE.md` first. Three rules outrank every default: no
`Co-Authored-By` or "Generated with Claude Code" anywhere; `data/` stays out of version
control, docs, plans, commits, and fixtures; the previous operator is never named.

## Status

Items 69, 70, and 71 are built, verified, and pushed (check `git log origin/main`).
Item 70 also needed `db:seed` on Neon, which ran on 26 November. Item 72 is next.

## Active roadmap item

**72 — executive-dashboard** (`plans/72-executive-dashboard.md`), accepted as GOV-27.
Build the vehicle figures; leave the member count out until EXT-22 answers.

## Done this session

- Owner's voice notes of 26 November recorded: VEH-45 to VEH-47 and GOV-27 answered as
  recommended, EXT-22 open. PRD 1.22, QUESTIONS 1.28, roadmap items 69 to 72.
- Item 70: `POST /vehicles/:id/driver`; Field enumerator role gains `member.read`.
- Item 69: `POST /vehicles/plate-check` and `PlateCheckStep` in registration.
- Item 71: `GET /reports/onboarded-vehicles` (`vehicle.declare`) and `/vehicles/onboarded`,
  with sticker origin per row, filters, and tick-to-declare.
- `CLAUDE.md` has a section for each of the three.

## Current state

- Item 71 verified: typecheck and lint (api, web), web 131, report e2e 41 of 41, openapi 15
  of 15, `openapi.json` regenerated. No migration and no new permission.
- Item 63's bulk test in `vehicle.e2e-spec.ts` can time out at 45 s when the machine is
  busy; it passes run alone. Run e2e suites one at a time, nothing else alongside.
- Run e2e and `docs:openapi` with `DATABASE_URL` exported for the local database (root
  `.env.example`), plus `NODE_ENV=test` for `docs:openapi`.

## Conflicts

- GOV-27's member count waits on EXT-22 (the Ministry's letter). Item 72 adds
  `report.executive`: a release with it needs `db:seed` on Neon, on a go-ahead.

## Do NOT

- Let an enumerator replace a linked driver, or let the plate check name a driver,
  owner, status, or where an out-of-area vehicle is.
- Show a sticker's origin anywhere but the dashboard counts and the onboarded list (GOV-21).
- Count `stickersAttached` as vehicles onboarded, or show a declared figure to anyone but a
  holder of `vehicle.declare`.
- Run a one-off command, edit `apps/api/.env`, write Neon rows, or push without a go-ahead.
- Use `sed -i` on a CRLF file: it strips the CRs.
