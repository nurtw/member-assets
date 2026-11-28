# Session Handoff

**Last revised:** 28 November 2026

Cold start: read `CLAUDE.md` first. Three rules outrank every default: no
`Co-Authored-By` or "Generated with Claude Code" anywhere; `data/` stays out of version
control, docs, plans, commits, and fixtures; the previous operator is never named.

## Status

Items 58 to 72 are done, pushed, and live, as are the plate-check reset, the
`X-Request-ID` refusal, `API_PUBLIC_URL`, and `/docs` for signed-in organisations.

Items 73 to 75 (`plans/73-*`, `74-*`, `75-*`; VEH-48, GOV-28, GOV-29 in `QUESTIONS.md`
1.29; PRD 1.23) are built, tested, and pushed on 28 November. No migration and no new
permission, so no `db:seed` is needed on release.

## Active roadmap item

None in progress. Next: confirm the DigitalOcean and Vercel deploys of items 73 to 75.

## Current state

- Passing: domain 591, api unit 226, web 143, typecheck and lint for both; e2e vehicle 97,
  sticker 62, report 48, openapi 15. `openapi.json` regenerated (two `/reports/officers`
  routes). Not clicked through in a browser.
- Item 73 reaches imported vehicles only. The Field enumerator role holds no
  `sticker.attach`, so an enumerator attaches only once granted it. A paid sticker fee for an
  out-of-area vehicle would meet payment scoping; both fees are ₦0 now.
- Still to do, by the super administrator: the Chairman's account with `report.executive`;
  revoke the organisation's test API token of 27 November.
- **Local database port:** Windows now reserves 5408 to 5507, so 5433 cannot bind. The
  container was recreated on **5633** with an override in the session scratchpad (the
  compose file is unchanged). Use `postgresql://nurtw:nurtw_local_dev@localhost:5633/nurtw`
  until the reservation is gone, then `docker compose up -d` restores 5433.
- E2e: export the local `DATABASE_URL` (setup-env reads `.env`, which is Neon); run suites
  one at a time. `docs:openapi` also takes an exported `DATABASE_URL` over `.env`.

## Conflicts

- GOV-27's member count waits on EXT-22 (the Ministry's letter). Not built.

## Do NOT

- Widen item 73's reach beyond imported vehicles, or into any list.
- Count stickers assigned as vehicles onboarded, or the reverse.
- Run `pnpm --filter api db:seed` against the local database: it reads `.env`, which is Neon.
- Run a one-off command, edit `apps/api/.env`, write Neon rows, or push without a go-ahead.
- Edit a CRLF file (CLAUDE.md, ROADMAP.md, QUESTIONS.md, API.md, OPERATIONS.md,
  `openapi.e2e-spec.ts`, `packages/domain/src/index.ts`) with a script that rewrites line
  endings.
