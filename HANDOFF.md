# Session Handoff

**Last revised:** 5 December 2026

Cold start: read `CLAUDE.md` first. Three rules outrank every default: no
`Co-Authored-By` or "Generated with Claude Code" anywhere; `data/` stays out of version
control, docs, plans, commits, and fixtures; the previous operator is never named.

## Status

Items up to 75 are done, pushed, and live.

## Active roadmap item

**76 and 77 are built and tested, not committed, not released** (`plans/76-*`, `77-*`;
VEH-49, EXT-23; PRD 1.24). Next: the owner's go-ahead to commit, apply the migrations to
Neon, and push.

## Release steps

1. `db:deploy` against Neon **before** the push: `20261203090000_declaration_turn`,
   `20261203100000_external_onboarding`. No new permission, so no `db:seed`.
2. Push; confirm DigitalOcean and Vercel.
3. Super administrator, on `/organisations`: approve the Ministry's pending application
   (telephone or letter confirmation, agreement reference and date), with the scope
   `vehicle:onboard` and a **new** disclosure profile naming `driver_name`.

## Current state

- Passing: domain 604, contracts 162, api unit 226, web 143; typecheck and lint per
  package; e2e onboarding 15, sticker 70, openapi 15, docs 7, membership 39,
  member-identity 16, vehicle 97, external-verification 24, verification 34, portal 30,
  portal-invitations 10, api-client 61, aggregate 16, report 48, rate-limit 19.
  `openapi.json` regenerated. Not clicked through in a browser.
- `pnpm typecheck` and `pnpm lint` at the root fail on this machine (pnpm cannot
  re-launch itself); run them with `--filter`.
- Local database is back on port **5433**.
- E2e: export the local `DATABASE_URL`; run suites one at a time.

## Open points for the owner

- State of origin is required of the Ministry (as chosen), but optional on our own form.
- No photograph can be sent through the API.
- The Ministry's register search is not watched by abuse detection; rate limits apply.
- Members it registers have no officer, so are absent from the members-by-officer report.
- Still to do from earlier: grant `sticker.attach` to enumerators who attach; revoke the
  27 November test token; the Chairman's account.

## Do NOT

- Add `driver_name` to a verification check.
- Reset or read-then-write `declaration_turn`.
- Run `db:seed` against the local database: it reads `.env`, which is Neon.
- Edit `apps/api/.env`, write Neon rows, or push without a go-ahead.
