# Session Handoff

**Last revised:** 26 November 2026

Cold start: read `CLAUDE.md` first. Three rules outrank every default: no
`Co-Authored-By` or "Generated with Claude Code" anywhere; `data/` stays out of version
control, docs, plans, commits, and fixtures; the previous operator is never named.

## Status

Item 70 is live: pushed as `cd1f344`, deployed on DigitalOcean, and the role reseeded on
Neon. Item 69 (`plans/69-plate-check-first.md`) is built and verified locally. Check
`git log origin/main` for whether it has been pushed.

## Active roadmap item

None in progress. Next: **71** (onboarded-vehicles list), then **72** (executive
dashboard). Both plans are accepted (VEH-47, GOV-27).

## Done this session

- Owner's voice notes of 26 November recorded: VEH-45 to VEH-47 and GOV-27 answered as
  recommended, EXT-22 open. PRD 1.22, QUESTIONS 1.28, roadmap items 69 to 72.
- Item 70: `POST /vehicles/:id/driver` (`vehicle.record`) links an active member to a
  vehicle with no driver, without spending the one edit. Field enumerator role gains
  `member.read`; Home still hides area member counts from field-only officers.
- Item 69: `POST /vehicles/plate-check` (`vehicle.record`) says whether a plate is on
  record, and offers a vehicle to link only in the caller's area with no driver. The
  registration step shows `PlateCheckStep` before the form in record mode.

## Current state

- Item 69 verified locally: typecheck and lint (api, web), web unit tests, e2e vehicle
  suite 88 of 89 plus the 89th rerun alone (item 63's bulk test times out at 45 s when the
  machine is busy; it passes alone), openapi suite 15 of 15, `openapi.json` regenerated.
- No migration and no new permission in item 69: nothing to run on Neon.
- Run e2e and `docs:openapi` with `DATABASE_URL` exported for the local database (root
  `.env.example`), plus `NODE_ENV=test` for `docs:openapi`.

## Conflicts

- GOV-27's member count waits on EXT-22 (the Ministry's letter). Build item 72 without it.

## Do NOT

- Let an enumerator replace a linked driver, or let the plate check name a driver,
  owner, status, or where an out-of-area vehicle is.
- Count `stickersAttached` as vehicles onboarded, or show a declared figure to anyone but a
  holder of `vehicle.declare`.
- Run a one-off command, edit `apps/api/.env`, write Neon rows, or push without a go-ahead.
- Use `sed -i` on a CRLF file: it strips the CRs.
- Start a `setInterval` that touches the database: register with `HousekeepingService`.
