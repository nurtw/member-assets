# Session Handoff

**Last revised:** 26 November 2026

Cold start: read `CLAUDE.md` first. Three rules outrank every default: no
`Co-Authored-By` or "Generated with Claude Code" anywhere; `data/` stays out of version
control, docs, plans, commits, and fixtures; the previous operator is never named.

## Status

Items 69 to 72 are pushed and live, and Neon is seeded for them. A fix to item 69 found in
the local click-through (`plate-check-step.tsx`: the step resets after a link) is pushed.
A live test with an organisation's token (27 November) found an external request without
`X-Request-ID` accepted: the logging middleware minted one before the guard looked. Fixed
(`requestIdMinted`); `rate-limit.e2e-spec.ts` now mounts that middleware. `API_PUBLIC_URL`
set on DigitalOcean, so the published reference names the live server.
The docs page is now for signed-in organisations only (owner, 27 November): the route list
moved to `GET /portal/docs/integration.json`, and `/docs` asks anyone else to sign in.
`CLAUDE.md` "The docs page (item 54)" has the rules. Not yet clicked through in a browser.

## Active roadmap item

None in progress. Items 58 to 72 are done. Nothing further is planned.

## Done this session

- Owner's voice notes of 26 November: VEH-45 to VEH-47 and GOV-27 answered, EXT-22 open.
  PRD 1.22, QUESTIONS 1.28. Items 69 to 72 built; `CLAUDE.md` has a section for each.

## Current state

- Items 69 to 72 were clicked through on 26 November against a local build and made-up
  records (all removed afterwards): executive dashboard, onboarded list, plate check, link
  a driver, and the enumerator's Home (own work only; executive refused). Not on the live
  site: the Chrome extension would not connect. The full e2e suite was not rerun.
- For a local click-through: run the API's `dist/main.js` from a folder with no `.env`,
  every setting given; build the web with `NEXT_PUBLIC_API_BASE_URL` ending in `/api/v1`;
  port 3200 is Docker's (3220 is free). The local proxy can drop a request on a stale
  connection (`ECONNRESET`): retry, it is not the System.
- Still to do, by the super administrator: an officer account for the Chairman, granted
  `report.executive`.
- Seed the local database with `node --experimental-strip-types prisma/seed.ts` and only
  the local `DATABASE_URL`; it never reads `.env`. Run e2e suites one at a time.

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
