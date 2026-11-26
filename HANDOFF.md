# Session Handoff

**Last revised:** 26 November 2026

Cold start: read `CLAUDE.md` first. Three rules outrank every default: no
`Co-Authored-By` or "Generated with Claude Code" anywhere; `data/` stays out of version
control, docs, plans, commits, and fixtures; the previous operator is never named.

## Status

Items 69 to 72 are pushed and live. Item 72 (`plans/72-executive-dashboard.md`) is
built and verified locally; check `git log origin/main` for whether it has been pushed.

## Active roadmap item

None in progress. Items 58 to 72 are done. Nothing further is planned.

## Done this session

- Owner's voice notes of 26 November recorded: VEH-45 to VEH-47 and GOV-27 answered as
  recommended, EXT-22 open. PRD 1.22, QUESTIONS 1.28.
- Item 70: link a driver (`POST /vehicles/:id/driver`); enumerator role reads members.
- Item 69: plate check first (`POST /vehicles/plate-check`, `PlateCheckStep`).
- Item 71: onboarded vehicles (`GET /reports/onboarded-vehicles`, `/vehicles/onboarded`).
- Item 72: executive dashboard (`GET /reports/executive`, `report.executive`,
  `/executive`), vehicle figures only. `CLAUDE.md` has a section for each item.

## Current state

- Item 72 verified: domain, contracts, web 137; typecheck and lint (api, web); aggregate
  e2e 16 of 16 (the dashboard equals the Ministry's answers); openapi 15 of 15. Not yet
  looked at in a browser. The full e2e suite was not rerun.
- **Item 72 is live** (`2a109c9`, deployed on DigitalOcean), and `db:seed` ran on Neon on
  26 November: `report.executive` exists, held by the super administrator's role. Still to
  do, by the super administrator: an officer account for the Chairman, granted it.
- The local database was seeded directly (`node --experimental-strip-types
  prisma/seed.ts` with only the local `DATABASE_URL`), which never reads `.env`.
- Run e2e suites one at a time, with the local `DATABASE_URL` exported.

## Conflicts

- GOV-27's member count waits on EXT-22 (the Ministry's letter). Not built.

## Do NOT

- Count the Ministry's or the Chairman's figures anywhere but `AggregateService`.
- Let an enumerator replace a linked driver, or let the plate check name a driver,
  owner, status, or where an out-of-area vehicle is.
- Show a sticker's origin anywhere but the dashboard counts and the onboarded list (GOV-21).
- Run `pnpm --filter api db:seed` against the local database: it reads `.env`, which is Neon.
- Run a one-off command, edit `apps/api/.env`, write Neon rows, or push without a go-ahead.
- Use `sed -i` on a CRLF file: it strips the CRs.
