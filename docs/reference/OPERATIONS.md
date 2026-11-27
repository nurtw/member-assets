# Operations Runbook

## NURTW Membership and Vehicle Verification System

**Last revised:** 6 October 2026

---

## 1. Scope of this document

How to run, deploy, and recover the System. It is written for whoever is on duty, including
someone who did not build it. Where a procedure is destructive, the consequence is stated
before the command.

Sections marked **NOT YET IMPLEMENTED** describe procedures that become applicable at a
later roadmap item. They are listed rather than omitted so that the gap is visible.

---

## 2. Components

| Component | Runs on | Notes |
|---|---|---|
| API (NestJS) | **DigitalOcean App Platform** since 19 October 2026 (Render before). Containerised | Listens on `PORT`, 3001, which the app's HTTP port matches. Does not sleep. App `member-assets`, region `fra`: see §7 |
| Web (Next.js) | Vercel | Officer dashboard and verification portal |
| Database | Neon PostgreSQL, EU region | Branch-per-preview |

The container is deliberately cloud-agnostic: all configuration arrives through environment
variables, and no DigitalOcean- or Vercel-specific interface is called from domain code. The
System can be moved between providers without a rewrite.

---

## 3. Local development

Node ≥ 22, pnpm ≥ 10, Docker.

```bash
pnpm install
docker compose up -d              # PostgreSQL 17 on port 5433 — wait for healthy
cp .env.example apps/api/.env     # then set DATABASE_URL
pnpm --filter api db:migrate
pnpm --filter api db:seed
pnpm build                        # required once: web imports the workspace packages
pnpm dev
```

The API serves on 3001 and the web application on 3000.

**Port 5433, not 5432.** The default is occupied by an unrelated stack on the maintainer's
machine. A shared default port is how two projects end up writing to one another's
database.

### Verifying a change before declaring it done

```bash
pnpm test         # unit and integration
pnpm typecheck    # catches what build does not — the build excludes test files
pnpm lint
pnpm --filter api test:e2e
```

`typecheck` is not redundant with `build`. `nest build` uses `tsconfig.build.json`, which
excludes tests, so a type error in a spec file surfaces only under `typecheck`.

---

## 4. Creating the first administrator

The seed creates **no default administrator**, deliberately: a known credential in a seed
script reaches production far more often than anyone expects, and this account holds
`vehicle.declare` and every other permission in the catalogue.

```bash
# Set for one run only, then remove from the environment.
SEED_ADMIN_EMAIL=<address> SEED_ADMIN_PASSWORD=<generated> pnpm --filter api db:seed
```

The password must be at least 12 characters. Generate it rather than choosing it, and
deliver it through a channel separate from the address. The seed is idempotent and will not
overwrite an administrator that already exists.

Confirm afterwards, and record the result:

```bash
curl -s "$API/auth/holders?permission=vehicle.declare" -b cookies.txt
```

---

## 5. Database

```bash
pnpm --filter api db:migrate      # create and apply a migration (development)
pnpm --filter api db:deploy       # apply pending migrations (production)
pnpm --filter api db:status       # what is applied versus pending
pnpm --filter api db:generate     # regenerate the client after a schema edit
pnpm --filter api db:studio       # browse data
```

### After every migration, verify the partial indexes survived

PRD §9.2 allows at most one **ACTIVE** declaration per normalised plate while history stays
open. Prisma cannot express a partial unique index in the schema, so it is raw SQL appended
to the initial migration and is **not** regenerated:

```sql
SELECT indexdef FROM pg_indexes
 WHERE indexname = 'vehicle_one_active_declaration_per_plate';
```

The definition must still carry `WHERE (status = 'ACTIVE'::"VehicleStatus")`. If it is
absent, the database will accept two active declarations for one plate.

A plain `@@unique([plateNumberNormalized, status])` is **not equivalent and is wrong**: it
permits only one row per status per plate, so a vehicle could be retired exactly once and
never again.

Two further partial indexes were added at item 06 and are subject to the same rule:

```sql
SELECT indexname, indexdef FROM pg_indexes
 WHERE indexname IN (
   'vehicle_one_active_declaration_per_plate',
   'card_one_live_per_member',
   'officer_signature_one_active_per_position',
   'member_identity_one_held_per_nin'
 );
```

All four must be present after every migration.

| Index | What it prevents |
|---|---|
| `card_one_live_per_member` | Two credentials answering for one member. Covers `ISSUED` and `ACTIVE`; `EXPIRED`, `REPLACED`, `LOST`, and `CANCELLED` accumulate without limit, which is PRD Requirement 8.1 |
| `officer_signature_one_active_per_position` | Two active president signatures, which would make "which signature was this card composited from" a matter of query ordering |
| `member_identity_one_held_per_nin` | One NIN recorded for two members (item 44). Its definition must carry `WHERE (released_at IS NULL)`: a cancelled membership releases its own, so a rejoining member can be registered with it |

Item 23 adds `dedicated_account_one_active_per_member` (`WHERE active`). Without it, two
officers assigning at once could give one member two dedicated accounts, and transfers
into either would still credit them, but the screen would show only one.

Item 31 adds `pay_link_one_live_per_subject` (`WHERE revoked_at IS NULL`). Without it, a
vehicle or member could hold two working pay links, and replacing one would leave the
other in use.

Item 45 adds `sms_message_one_per_source` (`WHERE resend_of_id IS NULL AND source_id IS NOT
NULL`). Without it, a replayed Paystack webhook would text a member a second confirmation
for one payment.

### Destructive commands

`prisma migrate reset` **drops every table and all data**. It is gated behind an
explicit-consent prompt; do not bypass that prompt. In local development, drop the container
instead:

```bash
docker compose down -v && docker compose up -d
```

Never run either against production.

### Prisma version constraint

Both `prisma` and `@prisma/client` are pinned to **7.10.0**. The `latest` tag on npm is an
8.0 release candidate; installing it desynchronises the CLI from the client. Do not run
`prisma@latest`.

---

## 6. Configuration

All configuration is environment variables; see `.env.example` for the full annotated list.
The API **refuses to start without `DATABASE_URL`**, by design — a service that starts
without its database and fails per request is harder to diagnose than one that does not
start.

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | Yes | Startup fails without it |
| `PORT` | No | Default 3001 |
| `CORS_ORIGINS` | No | Comma-separated; empty permits none |
| `API_PUBLIC_URL` | On DigitalOcean | The API's own public address, without `/api/v1` (`https://member-assets-aa8oq.ondigitalocean.app`). The published API reference names it as the server; unset, it says `http://localhost:3001` |
| `NODE_ENV` | No | `production` enables `secure` cookies |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | No | One run only, then remove |
| `STICKER_SIGNING_SECRET` / `STICKER_SIGNING_KEY_ID` | From item 08 | Never reaches the web application or a QR payload |
| `IDENTITY_ENCRYPTION_KEY` | To record NINs | Seals members' NINs (item 44). Without it, recording one answers 503 and the rest of registering works. **Set it once and never change it**: every recorded NIN would become unreadable |
| `PAYSTACK_SECRET_KEY` | For payments | A test key (`sk_test_…`) everywhere except production. Also verifies the webhook signature |
| `TERMII_API_KEY` / `TERMII_BASE_URL` | For text messages | Termii's API key, and the account's own base URL from Termii's dashboard (item 45). Without both, nothing is sent and messages cannot be switched on |
| `TERMII_SECRET_KEY` | For delivery reports | Termii's secret key, which signs delivery reports. Without it every report is refused, and messages read "Sent" rather than "Delivered" |
| `PAYSTACK_DVA_PREFERRED_BANK` | No | The bank dedicated accounts are opened with (item 23). `test-bank` in test mode; a provider slug such as `wema-bank` in live mode. Unset lets Paystack choose |
| `CLOUDINARY_URL` | No | Selects `CloudinaryStorage` over the local-filesystem adapter for uploaded media (`media.module.ts`). Unset in development stores under `MEDIA_STORAGE_DIR` on disk instead — set this in production, since a container's filesystem does not survive a redeploy. |
| `MEDIA_STORAGE_DIR` | No | Local-filesystem adapter only; ignored once `CLOUDINARY_URL` is set. Default `var/media` |
| `MEDIA_URL_SIGNING_SECRET` | No | Falls back to a value generated at startup, which invalidates outstanding signed media links on restart |
| `EDGE_PROXY` | On DigitalOcean | `cloudflare`: the API trusts one Cloudflare hop beyond the host's router when it works out who is calling (item 55). Unset (`none`) trusts the router alone. Any other value stops startup |
| `WEB_FORWARDING_SECRET` | On the API and the web | Shared by the API and the website's server, never as `NEXT_PUBLIC_`. With it, the website names each visitor's address to the API; without it, every browser is recorded at the website host's address. At least 32 characters. The same value on both |

### Secrets that must never be logged or exported

API tokens, passport images, signatures, guarantor details, chassis and VIN numbers, NINs,
internal notes, the sticker signing secret, the Termii keys, the web forwarding secret, and
password hashes. Nothing in this list may
appear in a log line, an error message, a URL, a QR payload, or a support ticket.

---

## 7. Deployment

**NOT YET IMPLEMENTED — roadmap item 15.** Provisioning, the release pipeline, and rollback
are established at go-live hardening. What is fixed already:

- **The API runs on DigitalOcean App Platform** (app `member-assets`, Frankfurt), built
  from `main` on every push by its Node buildpack: `pnpm install --frozen-lockfile &&
  pnpm --filter api db:generate && pnpm --filter api... build`, then `pnpm --filter api
  start:prod`. **The build runs no migration**: apply one with `db:deploy` before the push
  that needs it.
- **`NODE_ENV=production` is set for run time only.** At build time it strips the Nest
  CLI and the build fails (`ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`). Editing the
  variables in the dashboard reset its scope once: check it after every edit.
- **The app holds no Functions component.** App Platform offers one on seeing
  `packages/`; it broke the first deploy.
- **Who is calling** (item 55): `EDGE_PROXY=cloudflare` on the API, and the same
  `WEB_FORWARDING_SECRET` on the API and on Vercel. The API's startup log says which
  it has: `Caller address: the router and one cloudflare hop; visitors named by the
  website: accepted`.
- Migrations run with `db:deploy`, never `db:migrate`, against production.
- Migrations are applied **before** the new image serves traffic.
- **A release that adds a permission needs `db:seed` run once after `db:deploy`.** The seed
  is what puts a new permission in the catalogue and in the super administrator's role; it
  is safe to run again. Without it nobody holds the permission, and its screens stay
  hidden. `sticker.stock_intake` (item 27) is one such, and `docs.read_internal` (item 54)
  another, and `vehicle.update_imported` (item 62) a third: it is what lets the branch and unit
  administrators amend an imported vehicle more than once.
- The container reads configuration from the environment; no configuration is baked in.
- Production data resides in an **EU region** (London or Frankfurt), per Decision 10.4.

> **Outstanding governance action.** Storing Nigerian members' personal data outside Nigeria
> is a cross-border transfer under the Nigeria Data Protection Act 2023. The Union's lawful
> basis for that transfer is not yet recorded. This is a Union governance action, not an
> engineering task, and it is **due before go-live**.

---

## 8. Backup and restoration

**NOT YET IMPLEMENTED — roadmap item 15.** Required before go-live:

- Automated daily backup with point-in-time recovery, retained per PRD §22.
- A **restoration rehearsal**, performed and timed against a non-production environment. A
  backup that has never been restored is not a backup.
- Documented recovery point and recovery time objectives, agreed with the Union.

---

## 9. Monitoring and incident response

**NOT YET IMPLEMENTED — roadmap item 15.** Required before go-live: uptime and error-rate
alerting, an on-call contact, and an incident-response document naming who declares an
incident and who notifies the Union.

### Health

`GET /api/v1/health` is unauthenticated and answers `200` when healthy, `503` when degraded.
A healthy answer is remembered for 60 seconds, so a frequent caller queries the database
once a minute at most. A failure is never remembered.

`GET /api/v1/health/live` answers `200` while the process runs, and queries nothing. **Point
the host's health check (DigitalOcean's `health_check.http_path`) at `/api/v1/health/live`.**
A probe on `/health` still reaches the database once a minute, and Neon scales its compute to
zero only after five minutes with no query: a probe that reaches the database every minute
keeps it running all day.

It reports **only** `status` and `timestamp`. It carries no version, hostname, dependency
name, uptime, or build identifier, because anything disclosed there is disclosed to
everyone, including someone probing for an exploitable dependency version. The database is
checked but never described: a caller learns that the service is degraded, not which
component failed. Where richer diagnostics are needed, add a second **authenticated**
endpoint rather than enriching this one.

---

## 10. Routine procedures

### Removing the imported members (one time, item 58)

The owner directed on 16 November 2026 that the members imported from the previous system
be deleted (`QUESTIONS.md` MIG-08). This is a **hard delete and cannot be undone from the
System**, so it is a command, never a screen or a route.

```bash
pnpm --filter api remove:imported-members                     # dry run: counts only
pnpm --filter api remove:imported-members --execute --confirm <N>   # N = the members counted
```

- It prints the database's **host name** first. Check that it is the database you mean:
  the command reads `DATABASE_URL` from `apps/api/.env`, which is Neon.
- An imported member is one with a `legacy_id`. A member registered through the System has
  none and is never touched; the transaction rolls back if one changed.
- It **refuses**, changing nothing, if an imported member holds a card, a dedicated account
  or transfer, a payment, or an application. Those are money or credentials: the owner
  decides them separately.
- Before deleting it writes a **restore point** to `data/restore-points/`: every row
  deleted, as JSON, with the photograph and signature storage keys. It holds real personal
  data and `data/` is ignored by version control. Keep it safe, and delete it when the
  owner says so.
- It deletes the members (their contact, next of kin, guarantor, identity, and text
  messages go with them), clears the driver on their vehicles (the vehicles stay), deletes
  their photograph and signature rows, and records one audit event with counts only.
- The photograph and signature **files** in object storage are not removed. Remove them by
  the keys in the restore point.

### Making the open applications members (one time, item 61)

Registering a member makes them active at once (`QUESTIONS.md` MEM-20). The applications still
open from before, as drafts or submitted, are made active members by a command. It deletes
nothing, and a second run finds nothing open.

```bash
pnpm --filter api activate:open-applications                       # dry run: counts only
pnpm --filter api activate:open-applications --execute --confirm <N>   # N = the total counted
```

- It prints the database's **host name** first. It reads `DATABASE_URL` from `apps/api/.env`,
  which is Neon, and prints counts, never a name.
- Each member gets a membership number, and the application is marked approved. One audit
  event is written for each (`member.register`). Run only on the owner's go-ahead.
- The membership fee is owed from the day it runs, as it is from the day a registration is
  saved.

### Adding an officer, and giving them access

Officers → **Add an officer** (needs `user.manage`). The System shows a temporary password
once: pass it on in person or by a route you trust. The officer signs in, must choose their
own password, and can do nothing else until they have.

The account starts with no role. On the officer's page:

- **Give a role** for a part of the Union. It covers that council, zone, branch, or unit and
  everything beneath it. You can only give a role whose every permission you hold there.
- **Grant a single permission**, such as `vehicle.suspend` (needs `permission.grant`), or
  **revoke** one whatever their roles give (needs `permission.revoke`).

You cannot change your own roles, permissions, or status. Another administrator does it.
Every change needs a reason and is audited (`user.*`, `role.*`).

### A forgotten password, a lost phone, a locked account

- **Forgotten password:** officer's page → **Issue a temporary password**.
- **Lost phone, no recovery code:** officer's page → **Remove second factor**. The officer
  sets an authenticator up again on their account page.
- **Locked account:** ten failed sign-ins lock it for fifteen minutes; it unlocks itself.
  Issuing a temporary password clears the lock at once. Each lock is audited as
  `auth.lockout`.

### Turning on the second-factor requirement

It ships **off** and **must be on at go-live** (PRD Requirement 17.1, `QUESTIONS.md` GOV-18).

1. Set `MFA_ENCRYPTION_KEY` on the API to a long random value, and keep a copy somewhere
   safe. Without it, setting an authenticator up answers `503`. **Do not change it later**:
   every officer would have to set their authenticator up again.
2. Each administrator sets an authenticator up under their name → **Your account**, and
   keeps their recovery codes.
3. Officers → **Security** lists administrators who have not. When it is empty, an
   administrator who has proved their own second factor turns the requirement on.

If every administrator is locked out, clear one account's second factor in the database
(`UPDATE "user" SET mfa_secret = NULL, mfa_enabled_at = NULL, mfa_last_step = NULL WHERE
email = '…'`), record why in the incident log, and have them enrol again.

### Suspending a user's access immediately

Officers → the officer's page → **Deactivate**, with a reason (needs `user.manage`). Every
session they hold ends on its **next** request — the property for which opaque sessions were
chosen over signed tokens. The account and its history are kept, and it can be reactivated.

### Withdrawing a permission from one user

Record a revocation rather than removing the role: the officer's page → **Single
permissions** → **Revoke**. Revocation always beats grant, applies immediately, and leaves
the role assignment intact and legible.

### Establishing who holds a sensitive permission

```bash
GET /api/v1/auth/holders?permission=vehicle.declare
```

Answers across role bundles, per-user grants, and per-user revocations, with revocations
applied. `vehicle.declare` belongs to the super administrator alone and to those the super
administrator expressly grants it to; it is in **no other role bundle**.

### Taking a member's photograph

On the registration form, **Photograph**: **Take a photograph** opens the camera on a
phone, and **Choose a file** takes a picture already on the device. It is made smaller in
the browser and uploaded at once, and it is the photograph printed on the member's card.

It can be taken again, or removed, on the application's page while the application is
still a draft. After that, and for a member brought over from the legacy register, who has
no application, it is added or replaced on the member's own page: **Details** →
**Photograph**, for an officer who may amend members (`member.update`). A card already
printed keeps the photograph it was printed with, and the next card prints the new one. A
photograph on a member's page is replaced, never removed.

### Recording a member's NIN

The API needs `IDENTITY_ENCRYPTION_KEY`, a long random value kept somewhere safe. Without
it, recording a NIN answers `503`, and a registration that gives one is not saved: the form
says to leave the NIN out and add it later. **Never change the key once NINs are
recorded.** Every one would become unreadable, and none could be matched again.

- **At registration**, the NIN field follows the telephone. It is optional while MEM-19 is
  open.
- **On the member's page**, **Details** → **National Identification Number**, an officer
  who may amend members can **Record the NIN** or **Replace the NIN**. A NIN is never shown
  again: only whether one is recorded, and to an officer who may read contact details, its
  last four digits. A wrong one is replaced, or taken off with **Remove** and a reason.
- **"It may already be recorded for another member"** means one NIN is held by one record.
  If it was recorded against the wrong member, remove it there first. The System does not
  say which member holds it.
- **A cancelled membership** keeps its NIN on its record but releases it, so somebody who
  rejoins can be registered with it. A cancelled record is not changed.

### If signing in is slow

**On Render, the cause was the host putting the API to sleep.** On 7 October 2026 the live
API, after a quiet spell, gave no answer in 90 seconds and then one in 37.6; awake, it
answers in about a second. On 19 October 2026 the API moved to DigitalOcean App Platform,
which does not sleep, and the keep-warm job was removed.

**A slow sign-in now** means a deploy in progress, or the hosting or the connection. Look
at the app's deployments and its run log (`doctl apps list-deployments`, `doctl apps
logs <app> member-assets --type run`).

**What an officer sees meanwhile:**

- The sign-in page wakes the API as soon as it opens. If the API has not answered within
  four seconds, the page says **The System is starting up**, and that it can take a minute
  or two. The officer can fill in their details while it starts.
- Pressing **Sign in** once is enough. The button reads **Signing in…**, then
  **Opening…** while the next screen loads, and does not go back to **Sign in** on the way.
- After about twelve seconds of **Opening…** the page says the officer is signed in and
  offers a link that opens the next screen directly.
- If nothing answers within two and a half minutes, the page says the System is taking too
  long. That is the hosting or the connection, never the password.

### Finding a member, and suspending or cancelling one

**Members** lists everybody who is or was a member within your area: search by name or
membership number, or filter by status (needs `member.read`). A member brought over from
the legacy register has no registration, and is found here and nowhere else. Members registered
through the System are also under **Registrations**.

Open the member → **Manage** (needs `member.suspend`):

- **Suspend** stops the membership until it is restored. While it is suspended, a
  membership check does not verify the member.
- **Restore** lifts a suspension.
- **Cancel** is final. The record and its number are kept, and the number is never given
  to anybody else.

Each asks for a reason, which is kept in the audit trail. Contact, next-of-kin, and
guarantor details show only to an officer holding `member_sensitive.read`.

### Adding, renaming, or moving a zone, branch, or unit

**Union → Structure** shows the council, its zones, their branches, and the units beneath
them, as far as you are responsible for them (needs `organisation.read`). The **⋯** menu on
a row holds the acts (needs `organisation.manage` over that part of the structure):

- **Add beneath.** What sits beneath a council is a zone, beneath a zone a branch, and
  beneath a branch a unit, so the level is not chosen. Enter the name as the Union uses it.
- **Rename.** The name changes wherever it is shown. For the council, the state the
  membership card prints is changed here too.
- **Move.** Pick where it goes, and give a reason. Everything beneath it moves with it,
  and so do its members and vehicles. You need the permission where it is and where it
  goes.

Each zone starts with one branch and one unit, named after it. They are the Union's own
(`QUESTIONS.md` ORG-05), and the Union adds to them, renames them, and moves them here.
Nothing more is supplied by the System.

### Dissolving a unit or branch

Deactivate, never delete: **Union → Structure**, the row's **⋯** menu, **Deactivate**, with
a reason. It is refused while anything active sits beneath it, or while it has active
members, so work bottom-up. The screen says which of the two is in the way.

No screen moves one member to another unit. A unit with active members is deactivated
once none of them is active, or the whole unit is moved beneath another branch.

### Correcting master data

**Union → Reference lists** holds what the forms offer: designations, vehicle types, route
types, and local government areas (needs `master_data.read`; the acts need
`master_data.manage`). On a row's **⋯** menu:

- **Change the label.** The label is what officers see and what is printed.
- **Move to the top, up, or down.** A list is offered on its form in the order shown here.
  To put Driver and Conductor first among the designations, move Conductor to the top, then
  Driver.
- **Switch off.** The entry stops being offered for new records. Records that carry it
  keep it, and it can be switched on again.

**Codes are not editable.** A code is typed once, when the entry is added. It is a foreign
key in all but name, referenced by the legacy import mapping and by operational queries.
Nothing is ever deleted.

A route type added here pays the monthly levy's standard amount until it is given its own
under **Fees**.

---

### Requiring a second officer to approve

`system_setting` key **`approval.require_separate_officer`**, shipped `false`.

When `true`, the officer who prepared a card may not approve it. When `false`, one user
holding both permissions may do both — and the super administrator holds both by
definition. **It no longer applies to registration** (item 61, `QUESTIONS.md` MEM-20): a
registration is not approved, so there is no second officer for it.

**It ships off deliberately.** `QUESTIONS.md` **MEM-04** asks the Union whether a
second approval is required, and with a single administrator account on the
System, enforcing it would make a registration impossible to complete. The control
is built so that the answer is a settings change rather than a migration.

```sql
-- Turn it on.
UPDATE system_setting
   SET value = 'true', updated_at = now()
 WHERE key = 'approval.require_separate_officer';
```

It takes effect on the **next request** — the setting is read per decision and
not cached, precisely so that turning it on is immediate.

Two things it deliberately does not do. It does not block *returning a card for
amendment*, which creates nothing and grants nobody anything, so a preparer may
still correct their own draft. And where the recording officer is unknown — an
application predating the column whose audit event has been purged — it allows
the decision, because the System cannot prove one person is acting twice and
refusing on a suspicion would strand the record.

### Setting the go-live date for dues

`system_setting` key **`dues.go_live_date`**, written as `YYYY-MM-DD`. It **ships unset**.

PRD Requirement 27.13: a member migrated from the previous system first owes the
membership fee on the go-live date. Until the date is set, those members read
"Not started" on every screen, rather than being charged from a day nobody chose.
`QUESTIONS.md` **GOV-11** asks the Union for the date.

```sql
-- Once GOV-11 is answered. Read as the start of that day in Lagos.
INSERT INTO system_setting (key, value, description, updated_at)
VALUES ('dues.go_live_date', '2026-11-01',
        'Go-live date (GOV-11): migrated members first owe the membership fee on it.', now())
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
```

Like every setting, it is read per request, so it takes effect at once. A value
that is not a `YYYY-MM-DD` date reads as unset.

**Set on 18 October 2026 to `2026-10-19`**, the day onboarding began (GOV-11, PRD §23.27
revision 1.17).

### Changing a fee amount

Always through the Fees settings page or `/fee-types`, never by editing
`fee_type` or `fee_type_price` directly. Each change appends to
`fee_amount_history` in the same transaction, and that history is what prices
each past month of levy at the amount in force when it fell due (item 22). A
direct edit leaves no history row, so the System would treat the new amount as
having applied all along, and every month already paid would show a shortfall.

**An amount of 0 makes a fee free** (PRD Requirement 27.2, revision 1.17). No payment is
started for it. A free sticker fee means a sticker is assigned with no payment step (below).
Both sticker fees were set to 0 on 18 October 2026, by the owner's direction (`QUESTIONS.md`
VEH-37); type an amount again on the Fees page to start charging.

### Setting or changing the NURTW settlement account

**Payments → Settlement** in the sidebar (item 30), for an officer holding
`payment.manage_settlement`: the super administrator, unless it has been expressly granted.

1. Choose the bank from Paystack's list and type the ten-digit account number.
2. Press **Look up the account name**. Paystack's name for the account appears. Go on
   only if it is the Union's own account.
3. Give a reason and your password, and save.

The first save creates the NURTW subaccount at Paystack; every later save updates that
same subaccount, so nothing already issued needs reissuing (Requirement 27.12). **A change
redirects all of the Union's dues from then on**, including money collected and not yet
paid out. Every attempt is audited as `payment.settlement.update`, and each lookup as
`payment.settlement.resolve` (with the last four digits, never the name). The screen shows
the account by its last four digits only.

### Switching on dedicated accounts

A dedicated account cannot be assigned until both of these exist: the NURTW settlement
account, and the contractor percentage of dedicated-account money (item 23). The
percentage **ships unset**, because `QUESTIONS.md` **PAY-11** says Paystack's
dedicated-account pricing must first be confirmed from the dashboard.

1. Confirm the pricing in the Paystack dashboard, and ask Paystack to enable dedicated
   accounts on the business. The percentage is Paystack's dedicated-account fee rate plus
   0.5 per cent (`QUESTIONS.md` PAY-11, 5 October 2026). Paystack takes its fee out of
   that percentage, not on top of it.
2. Set it on **Payments → Settlement**, with your password and a reason. The screen works
   an example through at the percentage typed: what a member sends to cover a ₦1,000 due,
   and how it splits. (The route behind it is
   `PUT /api/v1/payments/settlement/dedicated-percentage`.)

   This updates the NURTW subaccount's `percentage_charge` at Paystack first, then the
   `payments.dedicated_account.contractor_percentage` setting. **Never edit that setting
   directly**: the two would disagree, and members would be credited at a rate Paystack is
   not applying. Payment links are unaffected, because each one sends its own split.
3. Set `PAYSTACK_DVA_PREFERRED_BANK` (`test-bank` in test mode) and redeploy the API.
4. In test mode, assign an account to a test member from their application page, and pay
   into it from the Paystack dashboard. Then check two things:
   - The transfer's `credit_basis` reads `PAYSTACK_SPLIT`. If it reads `PERCENTAGE_SETTING`,
     Paystack's verified transaction carried no split figure, and the System worked the
     credit out itself.
   - The credit equals the amount sent less the percentage.

   If Paystack refuses to open the account for want of identification, see `QUESTIONS.md`
   **PAY-20** before going further.

**Money nobody was credited for.** A transfer that matches no dedicated account is
audited as `payment.dedicated.unmatched` rather than refused, because Paystack would only
send it again. Look for these after any account is deactivated at Paystack:

```sql
SELECT created_at, after_value FROM audit_event
 WHERE action = 'payment.dedicated.unmatched' ORDER BY created_at DESC;
```

**Held credit.** Money beyond what is owed is held, and a job inside the API, run every six
hours, pays it into dues as they fall, so a member who sends two months' levy at once has
the second month paid within six hours of it falling due. The order dues are paid in is the
`payments.dedicated_account.allocation_order` setting, `OLDEST_FIRST` as PAY-12 answered.

### The docs page

`/docs` on the web application (item 54) tells an outside organisation how to use the
verification API. Since 27 November 2026 it is for organisations signed in to the portal
(it is in the portal's menu), and anyone else is asked to sign in. An organisation applies
first, then reads it with the portal account its application created.

- **Its routes come from the API** (`GET /api/v1/portal/docs/integration.json`, for a
  portal session): the routes that name a scope, and nothing else. A route that is not
  external cannot appear on it.
- **The whole map of routes appears only for a holder of `docs.read_internal`.** The super
  administrator holds it once `db:seed` has run after the release that added it. To show it
  to someone else, grant them the permission on Settings → Officers; take it away the same
  way. Nobody else's browser receives the map.
- If the API cannot be reached, the page says the documentation could not be loaded and
  shows nothing else: who may read it is the API's answer.

### Text messages to members

Item 45 (PRD Requirement 27.14, revision 1.18; `QUESTIONS.md` GOV-22). Each payment
credited to a member is confirmed to their registered number: the amount paid and what is
still owed. **Payments → Messages**, for an officer holding `system_setting.manage`.

**Setting it up, once:**

1. **Termii:** register the sender name "NURTW" (it takes days), and ask Termii support to
   switch on the **DND route** for the account, so messages reach numbers on the
   do-not-disturb list. Until it is on, choose the generic route on the Messages page.
2. **On the API**, set `TERMII_API_KEY`, `TERMII_BASE_URL` (the account's own address,
   shown on Termii's dashboard), and `TERMII_SECRET_KEY`, and redeploy. The Messages page
   shows each as set or not set, never its value.
3. **In Termii's dashboard**, set the delivery-report address to the API's address followed
   by `/api/v1/notifications/sms/delivery`.
4. **Send a test message** to your own phone from the Messages page. It goes whether or
   not messages are on.
5. **Switch messages on**, with a reason. Audited as `sms.settings.update`.

**While messages are off**, each payment is recorded as not messaged and is never sent
later, so switching on sends no backlog. A message not sent within a day expires.

**The words** are on the same page. Each change is a new version, with a reason (audited as
`sms.template.update`). A message may use only `{amount}`, `{member}`, `{date}`, and
`{owed}`, must keep to the SMS alphabet (write naira as `N`), and must fit in two SMS.

**A member says they had no message.** Their page, **Dues** tab, **Text messages** lists
each confirmation, its status in words, and the last four digits of the number it went to.
**Send the latest again** (needs `payment.initiate`) makes it up afresh from what is true
now; audited as `sms.resend`.

```sql
-- Messages not delivered in the last day, by reason.
SELECT status, failure, count(*) FROM sms_message
 WHERE created_at > now() - interval '1 day' AND status NOT IN ('SENT', 'DELIVERED')
 GROUP BY status, failure;
```

### Getting a payer paying: Pay now and pay links

Item 31 (`QUESTIONS.md` PAY-21). An officer holding `payment.initiate` sees a **Pay now**
button beside the dues on a check (Verify), and the same tools in the dues panels on a
vehicle's and a member's page.

| Way to pay | What the officer does | What the payer sees |
|---|---|---|
| Paystack link for the exact amount | Types the payer's email, presses **Create payment link** | Paystack's page, for that one due |
| Personal pay link | Presses **Show the pay link**, then shows the QR code, copies the link, or opens WhatsApp or SMS with it written in | A page offering one month's levy (a vehicle) or the yearly fee (a member) |
| Dedicated account | Reads out the account number and the amount to send | Their own bank app |

**The pay link's page is public and never says what is owed or paid.** It shows the plate,
or the member's first name and membership number, and the published amount with the
processing fee. A payment made there is credited like any other once Paystack confirms
it: oldest due first, and anything beyond what has fallen due is held as credit. The
System sends no message itself; WhatsApp and SMS open on the officer's own device.

**A link sent to the wrong person, or misused.** Press **Replace this link** and give a
reason. The old link stops at once and is kept, with who replaced it and why:

```sql
SELECT subject_type, subject_id, created_at, revoked_at, revoke_reason
  FROM pay_link WHERE revoked_at IS NOT NULL ORDER BY revoked_at DESC;
```

Audited as `pay_link.create` and `pay_link.replace`. A payment started from a link is
audited as `payment.initiate` with no officer and the link's id.

**Limits.** One address may open pay links 30 times a minute and start 10 payments an
hour: the `pay_link.views_per_minute` and `pay_link.payments_per_hour` settings, read on
each request. Beyond them the page answers 429 with `Retry-After`. Many payers behind one
office connection share its address, so raise the second figure if an office reports
being stopped.

**"The payment could not be started just now."** Paystack refused to start the payment,
or could not be reached. Nothing was taken. The record is closed as failed and audited as
`payment.initiate_failed`; the payer or officer simply tries again. If it keeps happening,
check the settlement account still exists at Paystack and that the secret key is the one
for that Paystack business:

```sql
SELECT created_at, after_value FROM audit_event
 WHERE action = 'payment.initiate_failed' ORDER BY created_at DESC LIMIT 20;
```

**The page says "Payments are not open yet"** while the NURTW settlement account is not
set (above). **`CORS_ORIGINS` must include the web application's address**, or starting a
payment is refused: Paystack returns the payer to that address.

### Adding stickers to stock

Item 27 (PRD Requirement 9A.8, `QUESTIONS.md` VEH-29). The Union holds printed stickers that
were never recorded. Each is added to the System by scanning it, and only then can it be
assigned to a vehicle.

1. **Who.** Only an officer holding `sticker.stock_intake`. It is in no role: the super
   administrator holds it, and gives it to a named officer under **Settings → Officers**,
   on that officer's page, as a single permission with a reason. Give it to few. A
   sticker's code proves nothing by itself, so whoever adds stock decides which stickers
   count.
2. **Where.** **Vehicles → Sticker stock**, then **Scan stickers in**. Point the camera at
   each sticker's QR code in turn. Each is added as it is read, and the dialog says so. A
   sticker already on record is not added twice. Where the camera cannot read one, type
   its number.
3. **A mistake, a loss, a damaged sticker.** Press **Withdraw** against it and give the
   reason. Withdrawing is final: the sticker can never be assigned, and its number cannot
   be added again. Nothing is deleted.

The camera needs a secure page (HTTPS) and the officer's permission in the browser. To
see who added what:

```sql
SELECT e.created_at, u.full_name, e.action, e.after_value ->> 'outcome' AS outcome,
       s.legacy_barcode AS sticker_number, e.reason
FROM   audit_event e
LEFT   JOIN "user" u ON u.id = e.actor_user_id
LEFT   JOIN sticker s ON s.id::text = e.subject_id
WHERE  e.action IN ('sticker.stock_add', 'sticker.stock_withdraw')
ORDER  BY e.created_at DESC;
```

### Assigning a sticker to a vehicle

Item 27 (PRD Requirement 9A.7, `QUESTIONS.md` VEH-31). On the vehicle's page, under **Assign
a sticker**, by an officer holding `sticker.attach` over the vehicle. The order is fixed:

1. **Payment.** Type the payer's email and press **Pay now** to pay on this device, or
   **Pay on the payer's phone** to show a QR code of the payment page. A payment already
   confirmed for the vehicle, and not yet used, is found and shown instead. **Already
   paid? Check** asks Paystack at once; nothing is confirmed on anybody's word.
2. **Scan.** Once the payment is confirmed the camera opens. Scan the sticker's QR code.
   The System says if that sticker cannot go on this vehicle, and why.
3. **Confirm.** Put the sticker on the vehicle and press **Assign this sticker**. A sticker
   is assigned once in its life, and the payment is used with it.

**While the sticker's fee is ₦0** (VEH-37), step 1 reads **Free** and the camera opens at
once. Every other check still applies: the plate, once in its life, and stock. The audit
event records that the fee was nothing.

Which fee is taken follows which sticker is given:

| The vehicle is given | Fee type |
|---|---|
| The sticker it already carries, recorded for its plate | `STICKER_REATTACHMENT` |
| A sticker from stock | `STICKER_NEW` |

**Both sticker fees are paid wholly into the contractor's Paystack account**, with no share
to the NURTW settlement account, so they can be taken before that account is set. The
dues (the yearly fee and the monthly levy) are the ones split with NURTW.

A vehicle with no sticker recorded for its plate, while stock is empty, is told so, and no
payment is offered. Add stock first.

### Adding a vehicle, and its chassis number

A vehicle is not recorded or declared without its **chassis number** (the plate number and
the chassis number are the two it cannot be taken on without). It is typed as stamped on
the vehicle; no format is checked.

A vehicle brought over from the legacy register may have none. Its record stands, and its
page says **Not recorded**. When it is declared, the declare panel asks for the chassis
number along with whatever else the record lacks.

The number is restricted. An officer without `vehicle.read_restricted` is told that one is
recorded, and not what it is. It is in no list, no verification, and no log.

### Reviewing verifications

Every check on the Verify screen writes one audit event, named after what the officer
entered: `verification.plate`, `verification.sticker`, `verification.combined`, or
`verification.membership` for a card. The event records the outcome and every reason. Its
request id is the reference the officer sees.

The event always holds the true reasons. The officer's screen says a vehicle is not declared
only to a holder of `vehicle.declare`; anyone else reads that its record is not complete
(`QUESTIONS.md` VEH-28).

A signed code that fails its signature writes `verification.invalid_signature` instead. That
event records the code as entered, and no record was looked up for it.

Codes that failed their signature (forgeries or misreads), by officer, over the last 30 days:

```sql
SELECT actor_user_id, count(*) FROM audit_event
 WHERE action = 'verification.invalid_signature'
   AND created_at > now() - interval '30 days'
 GROUP BY actor_user_id ORDER BY count(*) DESC;
```

How often legacy barcodes are still presented, which PRD §26.4 asks the Union to measure:

```sql
SELECT after_value->>'scheme' AS scheme, count(*) FROM audit_event
 WHERE action IN ('verification.sticker', 'verification.combined')
 GROUP BY 1;
```

**Signed stickers need `STICKER_SIGNING_SECRET`.** Without it, a signed code answers 503 and
is not recorded as a forgery. Plates and legacy barcodes still verify. New NURTW stickers
are paused for now (`QUESTIONS.md` VEH-20), so the secret is not yet needed.

**A sticker's QR code may be sent as a camera reads it.** A legacy sticker's code holds a
web address ending in its number. The System takes the number from it, on the Verify
screen and on the external API alike, so an address is never recorded as a forged code.

### Amending an imported vehicle

A vehicle that came with the legacy register can be corrected from its page, under **Correct
the details**. An administrator (`vehicle.update_imported`) can do it as often as needed. A
field enumerator or a vehicle-record officer has **one** edit of each such vehicle, shared:
once anyone not an administrator has saved it, it is locked to them and an administrator
must change it. One edit cannot change the plate number, the branch or unit, or the driver.
Each save is in the audit trail with the fields it changed.

### Reissuing a vehicle letter

When a vehicle's details change after onboarding, for example a driver is linked or the
vehicle moves unit, an officer holding `sticker.attach` reissues the letter from the
vehicle's page, giving a reason (`QUESTIONS.md` VEH-27). The new letter has a new reference.
The old one is kept exactly as printed and no longer downloads. Letters replaced this way:

```sql
SELECT l.letter_reference, l.superseded_at, n.letter_reference AS replaced_by,
       n.reissue_reason
  FROM vehicle_letter AS l
  JOIN vehicle_letter AS n ON n.replaces_letter_id = l.id
 ORDER BY l.superseded_at DESC;
```

### Admitting an external organisation

From **Partners → Organisations** in the sidebar, or `/api/v1/api-clients`. Three acts, in
this order:

1. **Register** it (`api_client.manage`), with **Register directly**: the organisation, its
   purpose, its technical contact, and any address ranges it will call from. It is pending
   and can do nothing. (Or invite it to enter its own details: see below.)
2. **Approve** it (`api_client.manage`): choose a disclosure profile and only the scopes its
   purpose needs, and record the data-sharing agreement's reference and signing date. No
   agreement, no approval (`QUESTIONS.md` EXT-07). The approving officer is recorded.
3. **Issue a token** (`api_token.manage`). It is shown once. Copy it and pass it to the
   technical contact by a secure route. The System keeps only a hash, so nobody can show it
   again: a lost token is replaced, never recovered.

The organisation sends the token as `Authorization: Bearer <token>` and in no other way. A
token in a URL or a cookie is ignored, and is redacted from the logs.

### An organisation that applies for itself: the portal

Item 29 (`QUESTIONS.md` EXT-20). An outside organisation may apply at **`/portal/apply`** on
the web application, and signs in at **`/portal/login`**. Applying makes a pending
organisation that can do nothing, and a portal account that can see only that.

**Deciding an application** (`api_client.manage`):

1. **Organisations** lists "Applications awaiting a decision". Open one.
2. **Confirm who applied**, by telephoning the number given or by writing to the
   organisation. Nobody at the Union has checked it until you do, and the System sends no
   mail.
3. **Approve** on its **Approve** tab, as for any organisation (above), and say how the
   applicant was confirmed: by telephone or by letter. The approval is refused without it.
   Or refuse the application under **Settings**, with a reason.

An application nobody decides **lapses after 30 days** (`portal.application_expiry_days`).
The organisation's record is kept, marked revoked with that reason, and its portal account
is removed so it may apply again. A job inside the API, run every six hours, does this.

**What the organisation can do in its portal, once approved:** see its status, scopes, what
its answers carry, and its limits; see its own usage by day; and create, replace, and
revoke its own token. The token is shown to the organisation alone, so with the portal no
officer need handle one. It cannot change its scopes, profile, or limits: those stay here.

**What its usage shows.** Counts only, in the terms its own answers used. A forged sticker
code is counted with every other non-match, a refusal carries no reason, and a pause shows
when it ends and never why. The reasons stay in `api_request_log` and the audit trail for
the Union.

**An organisation an officer registered** has no portal account until you give it one:
on its page, **Portal account**, enter the contact's name and email. The System shows a
temporary password once; pass it on. The organisation must choose its own at first
sign-in.

**A forgotten portal password, or a locked account.** On the organisation's page, **Reset
the portal password**, with a reason. It shows a new temporary password once, signs the
account out everywhere, and lifts any lock. Ten failed sign-ins lock a portal account for
fifteen minutes, as for officers.

**The open form's limits.** One address may send 3 applications an hour
(`portal.applications_per_hour`), and the form stops taking applications while 50 await a
decision (`portal.pending_cap`). Beyond either it answers 429. Raise the cap, or decide the
waiting applications, if genuine applicants report being turned away.

Audited as `api_client.apply`, `api_client.application_expired`, `portal_account.create`,
`portal_account.password_reset`, `portal_account.password_change`, and
`portal_account.lockout`. A token an organisation issued, replaced, or revoked itself is
audited as before, with the organisation as the actor in place of an officer:

```sql
SELECT action, subject_id, created_at FROM audit_event
 WHERE actor_api_client_id = '<organisation id>' ORDER BY created_at DESC;
```

### Inviting an organisation to apply

Item 33 (`QUESTIONS.md` EXT-21). For an organisation that should enter its own details.

1. **Organisations → Invite organisation** (`api_client.manage`). Name the organisation.
   A contact's name, phone, and email are optional, and a note is for the Union's own
   record.
2. **Send the link.** The dialog shows the link and its QR code, with buttons that open
   your own WhatsApp, SMS, or mail with a message written in. The System sends nothing
   itself.
3. **The organisation opens the link** and finds the application form addressed to it. It
   still applies, and you still confirm it by telephone or letter and approve it as above.
   **An invitation confirms nobody:** whoever held the link could have applied.

A link **works once** and lasts **14 days** (`portal.invitation_expiry_days`). Its page may
be opened 30 times a minute from one address (`portal.invitation_views_per_minute`).

**Invitations** lists every link with what became of it: open, used, expired, or
withdrawn. An open one can be **sent again** (the same link) or **withdrawn**, with a
reason; a withdrawn link stops working at once and cannot be reopened. A used one leads to
the application it produced. A link that is no longer open tells the organisation so and
lets it apply without one.

To change how long links last:

```sql
INSERT INTO system_setting (key, value, description, updated_at)
VALUES ('portal.invitation_expiry_days', '30',
        'Days an invitation link lasts (EXT-21).', now())
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
```

Audited as `portal_invitation.create`, `portal_invitation.use`, and
`portal_invitation.withdraw`. The link's code is never in the audit trail:

```sql
SELECT action, subject_id, actor_user_id, reason, created_at FROM audit_event
 WHERE action LIKE 'portal_invitation.%' ORDER BY created_at DESC LIMIT 50;
```

### Replacing and revoking API tokens

- A token lasts 90 days (`api_token.expiry_days`). From 14 days before it expires
  (`api_token.reminder_days`), the API access screen flags it. Contact the organisation,
  replace the token, and pass the new one on. The System sends no email yet
  (`QUESTIONS.md` EXT-10).
- **Replace** keeps the old token working for the overlap chosen: none, 1 hour, 24 hours, or
  7 days (EXT-11). Each token shows when it was last used, so you can see when the
  organisation has switched.
- **Revoke** a token that may have leaked. It stops on the next request.
- **Suspend** the organisation to refuse its tokens while something is looked into.
  Reinstating it restores the same tokens. **Revoke access** is final and revokes every
  token it holds.

### Reviewing external verifications

Every external check writes one audit event: `verification.external.plate`, `.sticker`,
`.combined`, or `.membership`. It has no officer; `after_value` names the organisation and
its token by id. It keeps the true reasons, which the organisation is never told, and the
names of the fields disclosed. A forged sticker code writes
`verification.external.invalid_signature`.

Which organisations have checked one vehicle:

```sql
SELECT created_at, action,
       after_value->>'clientId' AS client,
       after_value->>'outcome' AS outcome,
       after_value->'disclosed' AS disclosed
  FROM audit_event
 WHERE action LIKE 'verification.external.%'
   AND subject_id = '<vehicle id>'
 ORDER BY created_at DESC;
```

### Limits, and an organisation the System has paused

Every organisation is held to a **limit profile** (Partners → Limits in the sidebar): its
rates, burst, daily quota, and the thresholds abuse detection uses. Two are seeded:
`STANDARD` (30 checks a minute, 1,000 a day) and `TRUSTED` (120 a minute, 5,000 a day).

- **Changing a profile** needs `rate_limit.manage` and a reason. It applies to the next
  request of every organisation holding it. Audited as `rate_limit_profile.update`.
- **Giving an organisation another profile, or a daily quota of its own**, needs
  `api_client.manage` and a reason, on the organisation's page. Audited as
  `api_client.limits_change`.
- **A paused organisation** is listed at the top of API access and on its page, with the
  pattern that paused it. Its requests answer `429` until the pause ends. If the cause is
  innocent, such as a fault in its software, **lift the pause** with a reason. If not,
  **suspend** it. Audited as `api_client.pause` (no officer) and `api_client.pause_lift`.

Organisations refused by a limit or a pause, today:

```sql
SELECT c.organisation_name, l.result_class, count(*)
  FROM api_request_log l JOIN api_client c ON c.id = l.client_id
 WHERE l.rate_limited AND l.created_at > now() - interval '1 day'
 GROUP BY 1, 2 ORDER BY 3 DESC;
```

Every pause, with what raised it:

```sql
SELECT p.paused_at, c.organisation_name, p.signal, p.evidence,
       p.paused_until, p.lifted_at, p.lift_reason
  FROM api_client_pause p JOIN api_client c ON c.id = p.client_id
 ORDER BY p.paused_at DESC LIMIT 50;
```

The detection thresholds are launch defaults the Union has not yet confirmed (`QUESTIONS.md`
EXT-17).

### Vehicle totals given to outside organisations

Each total an organisation reads writes an audit event, `aggregate.external.total` or
`aggregate.external.vehicles`, with no officer. `after_value` holds the organisation, the
filters, the instant counted at, the **exact** count, and what was answered (a rounded number
or `SUPPRESSED`).

```sql
SELECT created_at, action,
       after_value->>'clientId' AS client,
       after_value->'filters' AS filters,
       after_value->>'count' AS exact,
       after_value->>'answered' AS answered
  FROM audit_event
 WHERE action LIKE 'aggregate.external.%'
 ORDER BY created_at DESC LIMIT 50;
```

Two settings govern filtered totals, and take effect on the next request:
`aggregate.suppression_floor` (25: a total below it reads `SUPPRESSED`) and
`aggregate.rounding_base` (10; 1 turns rounding off, which re-opens subtraction, EXT-18).

### Finding why an external request was refused

The organisation is told only `401`, `403`, `400`, or `429`, with a request id, and its
answer carries the System's own id in `X-Server-Request-ID`. The reason is in
`api_request_log`, which never holds the token:

```sql
SELECT created_at, endpoint, scope, result_class, status_code, ip_address
  FROM api_request_log
 WHERE request_id = '<request id the organisation quotes>'
    OR server_request_id = '<X-Server-Request-ID it quotes>'
    OR client_id = '<client id>'
 ORDER BY created_at DESC
 LIMIT 50;
```

`result_class` is one of `NO_TOKEN`, `MALFORMED_TOKEN`, `UNKNOWN_TOKEN`, `TOKEN_REVOKED`,
`TOKEN_REPLACED`, `TOKEN_EXPIRED`, `CLIENT_NOT_ACTIVE`, `ADDRESS_NOT_ALLOWED`, or
`SCOPE_DENIED`. A request carrying no token the System issued has no `client_id`.

### Changing what a disclosure profile discloses

The four standard profiles of PRD §15 cannot be changed. Compose a new profile under
**Disclosure profiles**, then move organisations onto it, or amend a profile the Union
composed. A change of fields applies to every organisation holding the profile from its next
request, and the audit event records how many that was. A profile can name only fields an
outside organisation may be told, and one still held by an organisation cannot be withdrawn.

### Finding work approved by the officer who recorded it

Useful before turning the setting on, to see how often it happens today.

```sql
SELECT a.application_number, a.status, a.reviewed_at
  FROM membership_application AS a
 WHERE a.created_by_user_id IS NOT NULL
   AND a.created_by_user_id = a.reviewed_by_user_id;

SELECT c.card_number, c.status, c.issue_date
  FROM card AS c
 WHERE c.issued_by_user_id IS NOT NULL
   AND c.issued_by_user_id = c.approved_by_user_id;
```

### Preparing the Union's own card artwork

**Before any card is printed for a member**, `QUESTIONS.md` **CARD-05** must be
answered and a new template version cut. The template shipped at item 06 is
`v1-provisional`: its geometry is correct (ISO/IEC 7810 ID-1) but its colours are
inferred from a daylight photograph, and it prints
`PROVISIONAL TEMPLATE — ARTWORK PENDING` across the foot of every card to say so.

The procedure when the artwork arrives:

1. Add a **new** template module under `apps/api/src/card/templates/`, registered
   in `registry.ts`, and point `CURRENT_TEMPLATE_VERSION` at it.
2. **Do not edit or delete `v1-provisional`.** Any card issued against it renders
   through it, and a reprint of a damaged card must match the original.
   `registry.spec.ts` names every version ever issued and fails if one disappears.
3. Set `validityMonths` from the Union's answer to **CARD-04**. It is `null`
   today, which means cards do not expire.
4. Register the officer signature assets (**CARD-07**) before issuing under the
   new template — see below.

### Registering an officer signature

PRD §23.7. Requires `card_template.manage`, and every change is audited: a forged
signature asset would forge every card issued after it.

```bash
# 1. Upload the image. The bytes decide the type; JPEG or PNG only, because a
#    card cannot embed WebP.
curl -X POST "$API/media?kind=OFFICER_SIGNATURE" -b cookies.txt -F file=@president.png

# 2. Register it against the position, which supersedes whatever held it.
curl -X POST "$API/officer-signatures" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"position":"PRESIDENT","officerName":"...","officerTitle":"President","mediaAssetId":"..."}'
```

Superseding is not deleting. The previous record stays, inactive, so that cards
issued under a president who has since left office remain explicable.

**A position may legitimately be vacant.** Cards issued while it is carry a blank
signature line, and the audit event for each issuance records
`officerSignaturesPresent: false` — which is how to find them afterwards.

### Finding cards issued without officer signatures

```sql
SELECT subject_id, created_at
  FROM audit_event
 WHERE action = 'card.issue'
   AND after_value ->> 'officerSignaturesPresent' = 'false'
 ORDER BY created_at;
```

Every card in that list was issued before **CARD-07** was answered and will need
replacing once the signatures are registered.

### Running the legacy import

The script reads `data/` (never committed). It writes three things:

- members;
- on-record vehicles with their owner details (PRD §25, Requirement 25.4);
- the closed legacy register: 2,408 legacy barcodes as unattached stickers, each bound to
  the plate the export records for it (Requirement 9A.3).

It runs **against a local database first**
(`QUESTIONS.md` MIG-07). Override `DATABASE_URL` on the command line rather than editing
`apps/api/.env`; `--env-file` never overrides a variable already set:

```bash
docker compose up -d
export LOCAL=postgresql://nurtw:nurtw_local_dev@localhost:5433/nurtw
DATABASE_URL=$LOCAL pnpm --filter api db:deploy
DATABASE_URL=$LOCAL pnpm --filter api db:seed
DATABASE_URL=$LOCAL pnpm --filter api migrate:legacy
```

The reconciliation report lands in `.migration-reports/` (gitignored). It lists rows by
legacy id and plate only, with no names, phones, or addresses. A rerun writes nothing.

**`--repair`** corrects rows written by the pre-revision-1.2 script, which marked legacy
vehicles as declared and recorded no owner. It moves them to on record, clears the
declaration date, and adds owner details from the export. Each row gets one
`vehicle.migrate_repair` audit event. Rows an officer has since declared or re-statused
are left as they are, and driver links are never touched. A second run writes nothing.

```bash
pnpm --filter api migrate:legacy -- --repair
```

The shared Neon database was imported by the pre-1.2 script on 18 September 2026 and needed
this repair. The owner approved it on 26 September 2026. The repair is safe to interrupt:

- rows already corrected are skipped, from one query at the start;
- each remaining row is re-read and decided inside its own transaction, so a retry after a
  dropped connection never writes twice;
- repairs run five at a time, and a dropped connection is retried.

**Any run of the current script also loads the legacy register,** unless it is given
`--no-register`:

```bash
pnpm --filter api migrate:legacy -- --repair --no-register
```

Loading the register onto Neon is a separate go-ahead (MIG-07). The local report shows
2,408 barcodes placed and none failed.
The register is the only place a legacy barcode is ever written, and nothing in the API can
add to it. The security code is stored as a record only and appears in no response
(Requirement 9A.5).

---

## 11. Regenerating the API reference

After any change to routes, permissions, or request schemas:

```bash
pnpm --filter api docs:openapi   # rewrites docs/reference/openapi.json
```

Commit the result. The end-to-end suite fails if a route carries no documentation, so this
cannot be forgotten silently.
