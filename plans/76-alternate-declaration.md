# 76 — alternate-declaration

## Item
Every other vehicle is declared as it is onboarded: one count for the whole System, the first
declared.

## Source
The owner's voice note of 2 December 2026, `QUESTIONS.md` **VEH-49** (accepted as
recommended). PRD Requirement 9.16, revision 1.24. Amends Requirements 9.5 and 9.7, and
VEH-43 to the extent that the System now declares by this rule.

## Goal
When a vehicle that is not declared has its first sticker attached, it takes the next turn:
odd turns declare it, even turns keep it on record. The super administrator declares from the
rest by hand at their own pace. Nobody else can tell which way a turn went.

## Approach
1. Domain (`packages/domain/src/vehicle/alternate-declaration.ts`): `takesTurn({ declared,
   status, firstAttachment })` and `turnDeclares(turn)` (turn 1 declares). Tests.
2. Schema: a one-row table `declaration_turn` (`id` fixed, `taken` bigint, 0 to start),
   created with its row by the migration. A turn is one atomic `UPDATE … SET taken = taken + 1
   RETURNING taken`, inside the attachment's transaction, so two attachments never share one.
3. API, in `StickerService.attach`'s transaction, after the sticker is written: if this is the
   vehicle's first attachment and it takes a turn, take it; on a declaring turn set
   `declaredAt` and the status `statusOnDeclaring` gives, and audit `vehicle.declare` with no
   actor and `after.by: 'TURN'` and the turn number. If another vehicle holds the plate
   `ACTIVE`, the vehicle takes no turn (the partial unique index would refuse it).
   The attach response is unchanged: it never mentions declaring.
4. Tests (e2e, `sticker.e2e-spec.ts`): turns alternate across officers; the first is declared;
   a declared vehicle and a replacement take none; the attach response and the attacher's
   reads carry no declaration; the audit event names no officer. The suite pins the counter
   to a known value first, since other suites attach stickers.

## Files likely touched
`packages/domain/src/vehicle/`, `apps/api/prisma/schema.prisma` and a migration,
`apps/api/src/sticker/sticker.service.ts`, `apps/api/test/sticker.e2e-spec.ts`, `PRD.md`,
`CLAUDE.md`.

## Out of scope
A setting to turn it off or change the ratio (not asked). Declaring through the Ministry's
route (item 77, always declared, no turn).

## Definition of done
- [x] First attachments alternate, the first declared, across all officers.
- [x] Declared vehicles and replacements take no turn; declaring by hand is unchanged.
- [x] Nothing but the super administrator's screens shows the outcome.
- [x] e2e, domain, typecheck, lint pass; PRD 1.24 and `CLAUDE.md`.
