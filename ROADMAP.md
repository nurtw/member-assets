# Delivery Roadmap

## NURTW Membership and Vehicle Verification System

**Document version:** 1.26
**Last revised:** 26 November 2026

---

## Source

Derived from `PRD.md`, which is itself derived from
`docs/Proposal_for_the_Development_and_Implementation_of.md` and
`docs/National_Union_of_Road_Transport_Workers_(NURTW).md`. Ordering and scoping respect
the decisions recorded in `ARCHITECTURE.md`.

## Goal

Deliver a Union-owned platform that administers members, declared vehicles, membership
cards, and vehicle stickers, and that answers verification enquiries from Union officers
and approved external organisations under strict disclosure, rate-limiting, and audit
controls.

## Items

Each item is independently completable and independently testable. Status values are
`not-started`, `planned`, `in-progress`, `done`.

| # | Item | PRD ref | Status | Plan |
|---|---|---|---|---|
| 01 | monorepo-scaffold | §20 | **done** | `plans/01-monorepo-scaffold.md` |
| 02 | core-data-model | §24, §7–10 | **done** | `plans/02-core-data-model.md` |
| 03 | auth-and-permissions | §16, §17 | **done** | `plans/03-auth-and-permissions.md` |
| 04 | org-hierarchy | §6 | **done** | `plans/04-org-hierarchy.md` |
| 05 | membership-application | §7 | **done** | `plans/05-membership-application.md` |
| 06 | membership-card-issuance | §8 | complete | `plans/06-membership-card-issuance.md` |
| 07 | vehicle-declaration | §9 | complete | `plans/07-vehicle-declaration.md` |
| 08 | sticker-inventory-qr | §10 | complete | `plans/08-sticker-inventory-qr.md` |
| 09 | legacy-data-migration | §25, §9A | **done** (Neon repaired 26 Sep; legacy register loaded 27 Sep) | `plans/09-legacy-data-migration.md` |
| 10 | internal-verification | §11 | done (browser check pending) | [plan](plans/10-internal-verification.md) |
| 11 | api-clients-and-scopes | §12.1, §16 | done | [plan](plans/11-api-clients-and-scopes.md) |
| 12 | external-verification-api | §12, §15 | done | [plan](plans/12-external-verification-api.md) |
| 13 | rate-limiting-and-abuse | §14 | done | [plan](plans/13-rate-limiting-and-abuse.md) |
| 14 | aggregate-reporting | §13 | done | [plan](plans/14-aggregate-reporting.md) |
| 15 | go-live-hardening | §17, §21 | planned | [plan](plans/15-go-live-hardening.md) |
| 16 | payments | §27 | done (link payments, settlement account) | `plans/16-payments.md` |
| 17 | vehicle-onboarding | §9A | done (register on Neon 27 Sep; browser check pending) | `plans/17-vehicle-onboarding.md` |
| 18 | vehicle-letter | §9A.6 | done (not yet viewed by eye) | `plans/18-vehicle-letter.md` |
| 19 | vehicle-recording | §9.7–9.9 | done | `plans/19-vehicle-recording.md` |
| 20 | registration-flow | §9.10 | done (browser check pending) | `plans/20-registration-flow.md` |
| 21 | fee-type-settings | §27.1–27.2 | done (browser check pending) | `plans/21-fee-type-settings.md` |
| 22 | dues-schedule | §27.8, §27.13 | done (browser check pending) | `plans/22-dues-schedule.md` |
| 23 | dedicated-accounts | §27.7 | done (not yet tried in Paystack test mode) | [plan](plans/23-dedicated-accounts.md) |
| 24 | membership-verification | §11, §15 | done | [plan](plans/24-membership-verification.md) |
| 25 | dues-answers | §27.13 | done | [plan](plans/25-dues-answers.md) |
| 26 | letter-reissue | §9A.6 | done | [plan](plans/26-letter-reissue.md) |
| 27 | sticker-stock-and-scan | §9A.4, §9A.7, §9A.8 (rev. 1.12) | done (clicked through 6 Oct, with a stand-in for Paystack and a simulated camera) | [plan](plans/27-sticker-stock-intake.md) |
| 28 | officer-accounts-and-mfa | §16, §17.1 | done (requirement off until GOV-18; clicked through 5 Oct, second-factor enrolment not) | [plan](plans/28-officer-accounts-and-mfa.md) |
| 29 | organisation-portal | §12, §23.23 | done (clicked through 5 Oct) | [plan](plans/29-organisation-portal.md) |
| 30 | settlement-screen | §27.7, §27.12 | done (clicked through 5 Oct; no account saved at Paystack) | [plan](plans/30-settlement-screen.md) |
| 31 | pay-now | §27.8 (rev. 1.9) | done (clicked through 5 Oct; not through to a Paystack payment) | [plan](plans/31-pay-now.md) |
| 32 | app-shell-and-themes | `DESIGN.md` §3–§6 | done (clicked through 5 Oct) | [plan](plans/32-app-shell-and-themes.md) |
| 33 | organisations-and-invitations | §12, Req. 12.11 (rev. 1.10) | done (clicked through 5 Oct) | [plan](plans/33-organisations-and-invitations.md) |
| 34 | screen-restructure | `DESIGN.md` §5, §10–§12 | done (every screen swept 6 Oct) | [plan](plans/34-screen-restructure.md) |
| 35 | sticker-prompt | §9A.7 (VEH-30) | done (clicked through 5 Oct) | [plan](plans/35-sticker-prompt.md) |
| 36 | previous-operator-unnamed | §23.19, Req. 11.2 (rev. 1.12) | done | [plan](plans/36-previous-operator-unnamed.md) |
| 37 | member-register | §7, §16, §25 | done (clicked through 7 Oct) | [plan](plans/37-member-register.md) |
| 38 | union-structure | §6, §23.1 (ORG-05) | done (clicked through 7 Oct) | [plan](plans/38-union-structure.md) |
| 39 | reference-lists | §23.4 (ORG-06) | done (clicked through 7 Oct) | [plan](plans/39-reference-lists.md) |
| 40 | officer-signatures | §8, §23.7 (CARD-07) | planned | [plan](plans/40-officer-signatures.md) |
| 41 | field-feedback-fixes | §7, §9, §23.16 (MEM-15, MEM-18, VEH-33) | done (clicked through 7 Oct, with a slowed connection and a drawn photograph) | [plan](plans/41-field-feedback-fixes.md) |
| 42 | registration-form-reduction | §7, Req. 7.3 (rev. 1.14) | done (clicked through 7 Oct) | [plan](plans/42-registration-form-reduction.md) |
| 43 | chassis-and-route | §9, Req. 9.4 (rev. 1.15); VEH-35 | stage 1 done (the chassis number; clicked through 7 Oct). Stage 2 (the route) waits on VEH-35 | [plan](plans/43-chassis-and-route.md) |
| 44 | member-identity | §7, Req. 7.4 (rev. 1.16); PAY-22, MEM-19 | done (clicked through 18 Oct) | [plan](plans/44-member-identity.md) |
| 45 | sms-notices | Req. 27.8, 27.14 (PAY-22, GOV-22; rev. 1.18) | done (clicked through 18 Oct against a Termii stand-in; off until the sender name is approved) | [plan](plans/45-sms-notices.md) |
| 46 | collectors-and-float | §2.1, §27 (PAY-22, PAY-23, ORG-08) | planned | [plan](plans/46-collectors-and-float.md) |
| 47 | park-collection | §27 (PAY-22, PAY-25, PAY-26) | planned | [plan](plans/47-park-collection.md) |
| 48 | collector-commission | §27 (PAY-22, PAY-24) | planned | [plan](plans/48-collector-commission.md) |
| 49 | dues-reminders-and-park-list | Req. 27.13 (PAY-22, GOV-22) | planned | [plan](plans/49-dues-reminders-and-park-list.md) |
| 50 | dedicated-accounts-for-all | Req. 27.7 (PAY-22, PAY-27) | planned | [plan](plans/50-dedicated-accounts-for-all.md) |
| 51 | card-with-account-number | §8 (PAY-22, CARD-09) | planned | [plan](plans/51-card-with-account-number.md) |
| 52 | year-colour-renewal | §8, §23.5 (PAY-22, CARD-10) | planned | [plan](plans/52-year-colour-renewal.md) |
| 53 | onboarding-day | Req. 9A.4, 27.2, §23.4, §23.27 (rev. 1.17); VEH-37, ORG-06, GOV-11 | done (18 Oct, for onboarding on 19 Oct) | [plan](plans/53-onboarding-day.md) |
| 54 | public-api-docs | §12, §13, Req. 14.3; the owner's direction of 19 Oct | done (19 Oct; needs `db:seed` on Neon after the deploy) | [plan](plans/54-public-api-docs.md) |
| 55 | caller-address | Req. 14, 12.8; GOV-02; the owner's direction of 19 Oct | done (19 Oct; live, checked in the live log) | [plan](plans/55-caller-address.md) |
| 56 | officer-access-forms | §16, Req. 17; Decisions 9.4, 9.6; the owner's direction of 20 Oct | done (21 Oct; live) | [plan](plans/56-officer-access-forms.md) |
| 57 | sticker-verifies | §4, Req. 9A.1, §23.19; reverses VEH-22; the owner's direction of 21 Oct | done (21 Oct; live) | [plan](plans/57-sticker-verifies.md) |
| 58 | remove-imported-members | §7, §9A (rev. 1.20); MIG-08; the owner's direction of 16 Nov | done (16 Nov; 81 members deleted on Neon, 13 kept) | [plan](plans/58-remove-imported-members.md) |
| 59 | declare-by-plate | §9, Req. 9.4, 9A.1 (rev. 1.20); VEH-38; supersedes VEH-34 and the route and owner requirements of rev. 1.3 | done (16 Nov; not yet deployed) | [plan](plans/59-declare-by-plate.md) |
| 60 | undeclare | §9, §23.19 (rev. 1.20); VEH-39; the owner's direction of 16 Nov | done (16 Nov; not yet deployed) | [plan](plans/60-undeclare.md) |
| 61 | immediate-registration | §7 (rev. 1.20); MEM-20; supersedes MEM-04 and the approval flow of item 05 | done (16 Nov; not pushed; the command runs on Neon on the owner's go-ahead) | [plan](plans/61-immediate-registration.md) |
| 62 | imported-vehicle-edit | §9, §16 (rev. 1.20); VEH-40 | done (16 Nov; not pushed; `db:deploy` then `db:seed` on Neon on a go-ahead) | [plan](plans/62-imported-vehicle-edit.md) |
| 63 | bulk-declaration | §9, §16 (rev. 1.20); VEH-38 | done (16 Nov; not pushed) | [plan](plans/63-bulk-declaration.md) |
| 64 | sticker-origin | §9A (rev. 1.20); VEH-41; amends GOV-21 | done (16 Nov; not pushed; GOV-21 amended for the dashboard) | [plan](plans/64-sticker-origin.md) |
| 65 | new-vehicles-list | §9, §22 (rev. 1.20); VEH-42 | done (16 Nov; not pushed) | [plan](plans/65-new-vehicles-list.md) |
| 66 | onboarding-report | §18, §22 (rev. 1.20); GOV-25 | done (16 Nov; not pushed; GOV-25 answered 17 Nov) | [plan](plans/66-onboarding-report.md) |
| 67 | role-dashboards | §16, §22 (rev. 1.20); GOV-25 | done (17 Nov; not pushed; per-role table accepted, GOV-25 answered) | [plan](plans/67-role-dashboards.md) |
| 68 | onboarded-dashboards | §9 Requirement 9.14 (rev. 1.21); GOV-26; amends items 66 and 67 | done (21 Nov) | [plan](plans/68-onboarded-dashboards.md) |
| 69 | plate-check-first | §9 Requirement 9.10 (rev. 1.22); VEH-45 | done (26 Nov; pushed) | [plan](plans/69-plate-check-first.md) |
| 70 | enumerator-links-driver | §9 Requirement 9.11 (rev. 1.22), §16; VEH-46; amends VEH-40 | done (26 Nov; pushed; Neon seeded) | [plan](plans/70-enumerator-links-driver.md) |
| 71 | onboarded-vehicles-list | §9 Requirement 9.15 (rev. 1.22); VEH-47; amends GOV-21 for the list | done (26 Nov; pushed) | [plan](plans/71-onboarded-vehicles-list.md) |
| 72 | executive-dashboard | §13 Requirement 13.9 (rev. 1.22); GOV-27; member count waits on EXT-22 | done (26 Nov, vehicle figures; pushed; Neon seeded) | [plan](plans/72-executive-dashboard.md) |
| 73 | add-vehicle-plate-first | §9 Requirements 9.10, 9.11 (rev. 1.23); VEH-48; amends VEH-40, VEH-45, VEH-46 for imported vehicles | done (28 Nov) | [plan](plans/73-add-vehicle-plate-first.md) |
| 74 | enumerator-stickers-assigned | §9 Requirement 9.14 (rev. 1.23); GOV-28 | done (28 Nov) | [plan](plans/74-enumerator-stickers-assigned.md) |
| 75 | officer-history | §9 Requirement 9.14 (rev. 1.23); GOV-29; amends item 66 | done (28 Nov) | [plan](plans/75-officer-history.md) |
| 76 | alternate-declaration | §9 Requirement 9.16 (rev. 1.24); VEH-49; amends Requirements 9.5, 9.7 | built (5 Dec), not released | [plan](plans/76-alternate-declaration.md) |
| 77 | external-onboarding | §12 Requirement 12.12 (rev. 1.24); EXT-23 | built (5 Dec), not released | [plan](plans/77-external-onboarding.md) |

### Item summaries

**01 — monorepo-scaffold.** Repository, package manager, workspace configuration, NestJS
and Next.js applications, the `contracts` and `domain` packages, linting, formatting,
testing harness, continuous integration. Replaces the placeholder Commands section of
`CLAUDE.md` with real commands.

**02 — core-data-model.** The Prisma schema for organisation, member, application,
vehicle, sticker, card, API client, and audit entities, following the canonical field
names of PRD §24. Establishes the separation of sensitive from card-display data required
by Decision 10.1, and the initial migration.

**03 — auth-and-permissions.** Internal authentication and the permission model of
`ARCHITECTURE.md` Decisions 9.2–9.9: a seeded permission catalogue, the eleven roles of
PRD §16 as immutable system bundles, per-user grants and revocations with revocation
prevailing, organisational scoping of every assignment, custom role composition, and
multi-factor authentication for privileged roles. Step-up re-authentication is built but
left disabled. `vehicle.declare` is seeded into the super administrator bundle only and
into no other role; the interface must be able to enumerate who currently holds it and
within what scope (Decision 9.7.1). External client authentication is deliberately
excluded and belongs to item 11.

*Corrected 4 October 2026.* Item 03 delivered the tables, the permission check, and the
guard. It did **not** deliver any route or screen to create an officer, assign a role, grant
or revoke a permission, or compose a role, and no multi-factor sign-in or step-up existed
beyond unused columns. Those are item 28.

**04 — org-hierarchy.** Council, zone, branch, and unit, together with the master-data
administration interface. Hierarchy and master-data determinations at PRD §23.1, §23.3,
§23.4. Delivered with record-scoped authorisation on every route, a move authorised at both
origin and destination, deactivation in place of deletion, and the generated API reference
at `docs/reference/`.

The legacy export was found to carry **no** zones, branches, units, or designations —
`pit_name` is blank on all 2,841 rows, and `owner_account_role` holds the previous
software's account roles rather than member designations. Local government areas are the
only master data the export supplies, and they are seeded. The Union's structure is
therefore built through the interface, and the placeholder nodes remain as the Requirement
6.1 default until it is.

**05 — membership-application.** The registration form of
`docs/National_Union_of_Road_Transport_Workers_(NURTW).md` in full, the review and approval
workflow, member status management, and upload handling for photographs and signatures.
Numbering and signature determinations at PRD §23.6, §23.16, §26.

Delivered with the System's first officer-facing screens: sign-in, the application list, the
registration form, and the review screen. A membership number is allocated on approval and
not before, and `member.create` does not confer `application.decide` — the officer who
records an application cannot decide it. The print-ready wet-signature form is deferred to
item 06, which needs the same PDF pipeline for cards.

**06 — membership-card-issuance.** Card templates carrying a version, card-number
generation, the issuance and replacement workflow, and the nine-state card lifecycle.
Validity and numbering determinations at PRD §23.5, §23.6, §23.7.

Delivered with the print pipeline item 05 deferred here, so the wet-signature registration
form lands in the same item. A card number is allocated on issuance and not before; an
unissued card renders overprinted `PROOF — NOT ISSUED`; the printed values are snapshotted
on the card row so a card re-renders exactly as it was printed. Print rendering is `pdf-lib`
with no browser in the container (Decision 14.1). The launch template is marked provisional
until the Union supplies its artwork (CARD-05).

**07 — vehicle-declaration.** Declaration records, plate normalisation, duplicate and
conflict detection, the six-state declaration lifecycle, and preservation of historical
association on transfer or retirement.

**08 — sticker-inventory-qr.** *PRD 1.2:* the sticker schema must allow a sticker to exist
**unattached**, with attachment as a recorded event (Requirement 10.3), and hold the legacy
register (barcode bound to its recorded plate) that item 09 fills.
Sticker stock, opaque QR identifier generation, issuance,
replacement, and the nine-state sticker lifecycle. Depends upon item 07.

**09 — legacy-data-migration.** *PRD 1.2 — re-plan before executing:* legacy vehicles
import **on record only**, neither onboarded nor declared, and the 2,408 legacy barcodes
import **unattached** onto the legacy register (Requirement 9A.3). The register is closed
once imported: the previous operator has stopped issuing, so no refresh path is to be built (VEH-21).
Import of members, vehicles, drivers, and sticker requests
from `data/`. Wallets, transactions, and charges are excluded per PRD §2.2. Produces a
reconciliation report enumerating records that could not be imported and the reason,
including the approximately 67 per cent of vehicles carrying no local government area.

**10 — internal-verification.** The verification dashboard and officer portal; plate
lookup, QR lookup, and combined lookup with mismatch detection. First use of the shared
projection function of Decision 5.3.

Delivered as one route, `POST /verifications`, and a `/verify` page built for a phone. The
verdict follows VEH-22's rule, the one item 12 will share. Behind it, the internal result
shows every reason, and dues appear beside it within the officer's scope. A signed code is
checked before any lookup. Every check is audited, and nothing else is written.

**11 — api-clients-and-scopes.** External organisation registration and approval, token
issuance, hashing, rotation and revocation, the scope catalogue of PRD §12.2, and the
disclosure-profile records of Decision 5.2.

Delivered with an API access screen. An organisation is registered pending and approved
with a disclosure profile, its scopes, and a data-sharing agreement (PRD 1.5, Requirements
12.8–12.10). Its token is shown once and stored as a hash; a rotation keeps the old token
working for the overlap the officer chooses. A route that names a scope is reached by API
token only, and every other route by session only. Four profiles are seeded from PRD §15.
Item 12 adds the routes that use all this.

**12 — external-verification-api.** The four verification endpoints of PRD §12.3 under
scope enforcement and profile projection. Depends upon items 10 and 11.

Delivered as four `POST` routes under `/api/v1/verification`, reached by token only. They
read the same records and apply the same rule as the internal checks. A match carries the
fields its check may carry that the organisation's profile permits; every non-match is the
same answer, and the audit trail keeps the reason. Every request is logged once. No real
organisation should hold a token until item 13 adds rate limits.

**13 — rate-limiting-and-abuse.** Quota enforcement and abuse detection as the two distinct
layers of Decision 8.1, on shared external state per Decision 8.2, with runtime-configurable
limits. Limit determinations at PRD §23.12. Unblocked.

Delivered with limit profiles the Union changes on the API access screen, counters in
Postgres (PRD 1.6, §23.24), and daily quotas of 1,000 and 5,000. Over a limit, an
organisation is told `429` with `Retry-After`. Forged codes, plates or barcodes in sequence,
and a run of non-matches pause it for an hour, which an API administrator can lift with a
reason. External requests must send `X-Request-ID`. Organisations can now be given tokens.

**14 — aggregate-reporting.** *PRD 1.2:* the total counts only vehicles both onboarded and
declared, at `GET /api/v1/aggregates/vehicles` with a `vehicle_count` field and no
declaration-status filter (Requirements 12.7, 13.5). The vehicle totals endpoint at both tiers of
PRD §13.2: `aggregate:vehicles:total`, which returns the unfiltered grand total and rejects
any filter parameter outright, and `aggregate:vehicles:read`, which accepts the approved
filter dimensions subject to the below-25 suppression floor. Suppression is applied to the
computed result, so a suppressed total is indistinguishable from an available one by
timing or error class.

Delivered as two routes, one per scope (PRD 1.7, Requirement 13.8), and a metadata route
naming the zones, branches, and categories. Filtered totals are by zone or branch only,
rounded to the nearest 10, and suppressed below 25; periods are a month, quarter, or year.
Only vehicles declared and onboarded count.

**15 — go-live-hardening.** Security testing, API abuse testing, backup and restoration
procedures, monitoring and alerting, the incident-response document, production
provisioning subject to Decision 10.4, and verification of the twelve acceptance criteria
of PRD §21.

**16 — payments.** *PRD 1.2, §27.* Fee types as data, with amounts and processing-fee
parameters as settings. Placeholder amounts are refused in live mode. The processing-fee rule
must reproduce the six worked figures at `QUESTIONS.md` PAY-10. Paystack payment links carry a
per-payment split to the NURTW subaccount. Confirmation needs a signed webhook plus
server-side verification. The ledger is append-only, with a loss-detection report and dues
status for internal scan and search. NURTW dues can be paid by link or by dedicated
account; sticker fees by link only. A settings page lets the NURTW settlement account be
added and later changed, updating the one Paystack subaccount in place, behind its own
permission and a password re-entry (Requirement 27.12).

**17 — vehicle-onboarding.** *PRD 1.2, §9A.* Separates on record, onboarded, and declared.
Reattaches legacy barcodes under the four controls of Requirement 9A.4, and onboards
vehicles with no legacy sticker by issuing a new signed one. Internal scans show
"Recognised sticker — not attached". Depends on items 08, 09, and 16.

**18 — vehicle-letter.** *PRD 1.2, Requirement 9A.6.* A printable, downloadable letter on
onboarding, through a versioned `pdf-lib` template (`v1`) like the card. Its content is settled
at `QUESTIONS.md` VEH-19. It carries no QR code, and its signature lines stay blank until CARD-07.

**19 — vehicle-recording.** *PRD 1.3, Requirements 9.7–9.9.* `vehicle.record` and the Field
enumerator role; route type as master data; owner details in a separate sensitive table;
declaring an on-record vehicle updates the same row (Decisions 6.5–6.6). Also closes item
07's outstanding promotion fix.

**20 — registration-flow.** *PRD 1.3, Requirement 9.10.* The web flow from saving a member
straight to recording that member's vehicle, or skipping it. Depends on item 19.

**21 — fee-type-settings.** *PRD 1.3, Requirements 27.1–27.2.* Audited editing of fee-type
amounts, a levy amount per route type, the levy at ₦7,000, and payment initiation charging
the vehicle's route-type amount. Depends on item 19.

**22 — dues-schedule.** *Requirements 27.8, 27.13.* Which levy months and membership years
are owed, derived from the ledger, and dues status on internal screens only. Depends on
items 17 and 21.

**23 — dedicated-accounts.** *Requirement 27.7, PAY-11, PAY-12, PAY-17.* A Paystack dedicated
account per member, split to the NURTW subaccount, crediting oldest dues first. Dedicated
accounts are enabled on the Paystack business. Depends on item 22.

**24 — membership-verification.** *PRD 1.4, §11.* An officer checks a membership card by its
card number or membership number, on the Verify screen. Internal only; the external
membership endpoint (item 12) reuses its rule. Depends on item 10.

**25 — dues-answers.** *PRD 1.4, PAY-18 and PAY-19.* A membership fee paid early extends
cover from its end. The levy stops after the month a vehicle is retired in, and each month
is priced at the route type the vehicle had on its 1st. Amends item 22.

**26 — letter-reissue.** *PRD 1.4, VEH-27.* An officer holding `sticker.attach` reissues a
vehicle's letter with a reason. The old letter is kept, marked superseded. Amends item 18.

**27 — sticker-stock-and-scan.** *PRD 1.12; VEH-29 and VEH-31, taken up by the owner on
5 October 2026.* Printed stickers the register never recorded are scanned into stock by
holders of `sticker.stock_intake`, a permission in no role. Assigning a sticker becomes pay
first, then scan with the camera, then confirm; a stock sticker goes on any vehicle at the
new-sticker fee. Amends items 08, 17, and 35.

**28 — officer-accounts-and-mfa.** *PRD §16, §17.1; found missing on 4 October 2026.*
Creating and deactivating officers with a temporary password, assigning roles by scope,
granting and revoking single permissions, composing roles, and multi-factor sign-in for
privileged permissions. Blocked go-live: without it nobody but the seeded administrator
could sign in. Delivered on 4 October 2026 (PRD 1.8). The second-factor requirement ships
off (`auth.mfa_enforced`) and must be turned on before go-live (GOV-18).

**29 — organisation-portal.** *PRD §12, §23.23; the owner's direction of 5 October 2026.*
An outside organisation applies for access itself, through a portal of its own, and sees its
own usage and manages its own tokens there. Approval stays with the API administrator,
who first confirms the applicant by telephone or letter (EXT-20, Requirement 12.11).
Delivered on 5 October 2026.

**30 — settlement-screen.** *PRD Requirements 27.7, 27.12; approved 5 October 2026.* A
Settings page for the NURTW settlement account and the dedicated-account percentage
(PAY-11), over the two routes item 16 and item 23 built. Today both are reachable only by
calling the API directly.

**31 — pay-now.** *PRD Requirement 27.8 (revision 1.9), PAY-21; approved 5 October 2026.*
A Pay now button beside what is owed on an officer's check (a QR code and link, and the
member's dedicated account), and a personal pay link for each vehicle and member that opens
a public payment page never saying what is owed. The public sticker page (§23.13) is not
built and waits on GOV-08; it gets the same button when it is. Comes after item 30, before
item 15.

**Click-through of 5 October 2026.** The officers' screens, the settlement screen, Pay now
and the public pay page, and the organisation portal were driven in a browser against the
local stack. It led to four fixes: an officer with no role is told so instead of being
shown a refusal; a payment Paystack will not start is closed as failed and answers 503;
and two phone layouts in the portal. Not reached: second-factor enrolment, a card or
sticker issued, a registration completed, and a payment taken through to Paystack.

**32 — app-shell-and-themes.** *The owner's direction of 5 October 2026; `DESIGN.md` 1.1.*
One frame for every officer screen: a sidebar grouped by task, breadcrumbs, a command
menu, and Light, Dark, and System themes applied before the first paint. Every colour
becomes a token, so every screen works in both themes and every verdict still passes
`DESIGN.md` §3. Comes before items 33 and 34.

**33 — organisations-and-invitations.** *PRD Requirement 12.11 (revision 1.10), EXT-21;
the owner's direction of 5 October 2026.* A page for outside organisations in place of
Settings → API access, and a personal link the administrator shares to invite one, which
opens the application form addressed to it. Confirmation and approval are unchanged.

**34 — screen-restructure.** *The owner's direction of 5 October 2026.* Every screen moved
onto the same patterns; a Home of one screen with each officer's quick actions and what
waits for them; and a public front page showing the ways in. Screens for what
the API can do but no screen offers (the Union's structure, master data, officer
signatures, a member list) are separate items, not this one.

**35 — sticker-prompt.** *PRD §9A, VEH-30; the owner's direction of 5 October 2026.* A
banner on every vehicle without a sticker, and a prompt to buy and attach one when a
vehicle has just been added, which can be closed. While new NURTW stickers are paused, a
vehicle the legacy register holds no barcode for is told so, and nothing is charged.
Built after item 32, before item 33.

**36 — previous-operator-unnamed.** *GOV-21; the owner's direction of 5 October 2026.* The
previous operator's name is taken out of every file, a test fails if it returns, and no
screen says which scheme a sticker belongs to.

**Also on 3 October 2026 (PRD 1.4, VEH-28).** A vehicle's declaration status is shown only
to holders of `vehicle.declare`, on every screen and route. This amended items 07 and 10.
New signed NURTW stickers are paused. Onboarding was by reattachment only until item 27
added stickers from stock.

## Dependencies

```
01 -> 02 -> 03 -> 04 -> 05 -> 06
                   |
                   +-> 07 -> 08 -> 09
                                    |
                              06 ---+-> 10 -> 12 -> 14
                                          |     |
                                    11 ---+     +-> 13
                                                      |
                                                      +-> 15
```

Items 06 and 07 may proceed in parallel once item 04 is complete.

*PRD 1.2 additions:*

```
08 -> 09 --+
           +-> 17 -> 18
     16 ---+    |
                +-> 14   (the external total counts onboarded AND declared)
```

Item 16 (payments) depends only on item 03 and can start at once in Paystack test mode.
Real amounts (PAY-02) and the NURTW subaccount (PAY-07) gate going live, not building.
All item 16-18 questions are
answered (`QUESTIONS.md` PAY-01-13, VEH-18-22).

*PRD 1.3 additions:*

```text
19 --+-> 09 (owner details, local run)
     +-> 20
     +-> 21 --+
         17 --+-> 22 -> 23
```

Order of work: 19, then item 09's local run (so the report can be reviewed while the rest
proceeds), then 20, 21, 17, 22, 23. Every 1.3 question is answered (`QUESTIONS.md` VEH-23 to
VEH-26, MIG-04, MIG-07, PAY-14 to PAY-17).

*The interface, 5 October 2026:*

```text
29 --+
32 --+-> 35 -> 33 -> 34
```

Order of work, as the owner chose: 32, 35, and 33 (done), then 34. Items 36 and 27 were
asked for on 5 October 2026 while 34 was under way, and done first; 34 was then finished,
with the two landing pages the owner asked for the same day. Item 15 is independent
of them.

*The missing admin screens, 7 October 2026:*

Items 37 to 40 are screens over routes that already exist, chosen by the owner on
6 October 2026. They do not depend on one another, and each waits for the owner's
approval. The recommended order is 37, 38, 39, 40:

- **37 first** (done 7 October), because a migrated member could not be opened from any
  screen.
- **38** and **39** (both done 7 October) let the Union keep its branches and units
  (ORG-05) and its designations (ORG-06) itself.
- **40** closes a gap in who may upload a signature, and is not needed until CARD-07.

*Field feedback, 7 October 2026:*

Mr Timothy went through the live System on 6 October, and the owner passed on the
recordings (`QUESTIONS.md`, change log). Three items came of it:

- **41** (done 7 October) is what changes no rule and no stored data: signing in, the
  order of the two forms, and the member's photograph.
- **42** (done 7 October) and **43** change what the forms require, and with it the PRD.
  43's first stage, the chassis number, is done. Its second, the route, adds new data and
  waits on the four points VEH-35 leaves open.

Two of his points were records on the live database and not code. The word "demo" came
off the branches and units by the owner's determination of ORG-05 the same day (a
migration, applied). The order of the designations (ORG-06) is changed on item 39's
screen, once it is deployed.

*Collecting at the park, 18 October 2026:*

The owner set out how dues are to be collected at the parks (`QUESTIONS.md` PAY-22), with
SMS in place of voice calls for now. Nine items came of it:

```text
44 identity --+
45 SMS -------+--> 47 collecting --> 48 commission
46 float -----+
45 + 46 ---------> 49 reminders and the park's list
44 + 45 ---------> 50 accounts for all --> 51 the card --> 52 the year's colour
```

- **44** is done (18 October), with the NIN optional while MEM-19 is open. **45** is
  needed by most of the rest. GOV-22 is answered: Termii, the sender name "NURTW", paid
  for by the Union.
- **46 to 48** are the park itself: the float, collecting, and the commission. PAY-23 to
  PAY-26 are answered (18 October), and ORG-08: a park is a unit, with several collectors.
- **49** is the reminder before a due, and the list of who owes at a park.
- **50 to 52** are the setup the direction puts first: an account for every member, the card
  that carries its number, and the year's colour on that card. They wait on a Paystack
  test (PAY-27, after PAY-11), the Union's domain (GOV-08), and the Union (CARD-09,
  CARD-10).

Each adds to PRD §2.1, so each waits for the owner's approval, and the PRD is revised as it
is built. The recommended order is the numbers' order. Two parts of the direction are set
aside by the owner for now: voice calls (GOV-23) and a sticker in each year's colour
(VEH-36).

## Onboarding feedback, 16 November 2026

Onboarding began on 19 October 2026, and its first working day was Saturday 14 November.
The owner then gave the directions below (`PRD.md` revision 1.20). They come from the
owner and not from the proposal, so each cites the question that records it
(`QUESTIONS.md`), and the PRD text of each is revised as the item is built. No plan files
exist yet: each item is planned when it is reached.

**58 — remove-imported-members.** *MIG-08, answered 16 November: delete all.* The
imported members that were not added through the System are removed. This is a **hard
delete**, the owner's explicit choice, and it departs from the rule that history is never
hard-deleted (`CLAUDE.md`, domain rule 5), so it is a one-off: a script that does a dry run
by default, writes a restore-point export outside version control first, and records one
audit event. It is never a route in the API. Vehicles linked to a removed member lose the
driver link and keep everything else.

**59 — declare-by-plate.** *VEH-38, answered 16 November: the plate only; VEH-43: the
super administrator alone declares, and alone sees whether a vehicle is declared.* A vehicle
is declared on its plate alone. Route type, owner, and chassis number become optional
everywhere, and no screen or route that edits, assigns, or updates a vehicle needs the
vehicle to be declared. Extends item 57, and supersedes VEH-34 (the chassis number
required) and the requirement for a route type and an owner (revision 1.3).

**60 — undeclare.** *VEH-39, answered 16 November.* A declared vehicle can be undeclared as well as
declared, by the super administrator alone (VEH-43). It uncounts the vehicle and changes
nothing else: it returns to being on record, still verifies on its sticker, keeps its
history, and may be declared again. A reason is asked, and it is never a delete.

**61 — immediate-registration.** *MEM-20, answered 16 November: the member is active at
once.* There is no draft and no application to review. Saving the registration form
creates an active member with a membership number at once, by the officer who holds
`member.create`. Supersedes the approval flow of item 05 and the question of a second
officer (MEM-04). The applications already open are made active by a one-off command on
the owner's go-ahead, administrators amend a registration at any time and the registering
officer once, and `application.decide` is removed (MEM-20, answered 16 November).

**62 — imported-vehicle-edit.** *VEH-40, answered 16 November.* Administrators edit an
imported vehicle at any time; an enumerator or a vehicle-record officer gets one edit per
vehicle. Planned: senior is the new permission `vehicle.update_imported`; one edit may not
change the plate, branch or unit, or linked member. See the plan.

**63 — bulk-declaration.** *VEH-38, answered 16 November: tick vehicles in the list.* The
super administrator filters the vehicle list, selects some or all, and declares them in one act,
with one audit event for each vehicle. Needs item 59. Planned: ticked ids only, partial
success with a reason for each skip, and chunks of 50 (VEH-44 open: undeclare, and more than 200).

**64 — sticker-origin.** *VEH-41.* The dashboard and the sticker lists tell a sticker from
the imported register from one that is new, and say which stickers were taken into stock
from each. This **amends GOV-21**, which says a screen says only "sticker" and never which
scheme a code belongs to, so it waits for the owner to confirm that (VEH-41).

**65 — new-vehicles-list.** *VEH-42.* A well-detailed list of the vehicles added through
the System, apart from the imported ones. Which fields it shows is open, because a list
never carries an owner's phone or address (VEH-42). Needs item 59.

**66 — onboarding-report.** *GOV-25.* How many people were onboarded in a day, and by which
officer. Built from what the System already records, with no new data collected. Needs
items 58 and 61, so the count starts from a clean register.

**67 — role-dashboards.** *GOV-25.* A dashboard for each role, of counts and what waits,
in place of Home's quick-action tiles alone. Each role sees only counts from lists it may
already read. Built last, from items 64 to 66.

```text
58 remove imported members
59 declare by plate --+--> 60 undeclare
                      +--> 62 imported-vehicle edit
                      +--> 63 bulk declaration
                      +--> 65 new-vehicles list
61 immediate registration
58 + 61 -------------------> 66 onboarding report
64 + 65 + 66 --------------> 67 role dashboards
```

Items 58, 59, and 61 are independent and may be built in any order. The recommended order
is the numbers' order: 58 first, because the other counts are wrong until the register is
clean, and 59 before the vehicle items that follow it.

### Items 69 to 72 (the owner's voice notes of 26 November 2026)

**69 — plate-check-first.** *VEH-45.* Registration's vehicle step checks the plate first.
If the plate is already on record, the officer is told before entering the details, and is
offered to link the member when the vehicle is in their area with no driver.

**70 — enumerator-links-driver.** *VEH-46.* An officer holding `vehicle.record` links a
member to a vehicle with no driver, including an imported one. It is a separate act from
item 62's one edit and never replaces a driver.

**71 — onboarded-vehicles-list.** *VEH-47.* The super administrator's list of every vehicle
with a sticker attached. It shows each sticker's origin, filters by declared and by no
driver, and declares ticked rows in bulk.

**72 — executive-dashboard.** *GOV-27, EXT-22.* A dashboard for the Chairman showing exactly
the Ministry of Transport's figures, from the same rule and rounding, under
`report.executive`. The member count waits on the Ministry's letter.

```text
70 enumerator links driver --> 69 plate check first
63 + 64 + 68 --------------> 71 onboarded-vehicles list
14 ------------------------> 72 executive dashboard
```

Build 70 before 69. Every item waits on its question being answered, or on the owner
accepting the recommendation written there.

### Items 73 to 75 (the owner's voice note of 28 November 2026)

**73 — add-vehicle-plate-first.** *VEH-48.* "Record a vehicle" starts with the plate, as
registration does (item 69). An imported vehicle, wherever it sits, opens filled in with
everything recorded; any holder of `vehicle.record` may complete it as their one edit, set its
unit within its own branch, link its driver, and attach its sticker.

**74 — enumerator-stickers-assigned.** *GOV-28.* The enumerator's Home adds their own stickers
assigned, imported register and new stock, in all and on the chosen day.

**75 — officer-history.** *GOV-29.* Each officer's totals for any range, "since the start"
included, with their share of all vehicles onboarded and the records behind the counts, under
`report.read` within the reader's area.

```text
69 + 70 + 62 --> 73 add vehicle, plate first
68 ----------> 74 stickers on the enumerator's Home --> 75 officer history
66 ----------------------------------------------------^
```

Build 73, then 74, then 75: 75 reuses 74's sticker count.

### Items 76 and 77 (the owner's voice note of 2 December 2026)

**76 — alternate-declaration.** *VEH-49.* When a vehicle not yet declared has its first
sticker attached, it takes a turn in one count for the whole System: the first declared, the
next kept on record, and so on. Declaring by hand takes no turn.

**77 — external-onboarding.** *EXT-23.* An organisation holding `vehicle:onboard` (the
Ministry of Transport) reads the units, searches the register by plate, and adds a vehicle
with its driver: the driver is linked by telephone or registered as a member, and the vehicle
is declared at once. Its search may show the driver's name (`driver_name`).

```text
17 + 68 --> 76 every other vehicle declared at its first sticker
11 + 12 + 61 --> 77 the Ministry adds vehicles and drivers (declared, so no turn in 76)
```

Build 76, then 77.

## Open questions

**Items 69 to 72 (26 November 2026)** wait on **VEH-45**, **VEH-46**, **VEH-47**,
**GOV-27**, and **EXT-22** in `QUESTIONS.md`. Each has a recommendation the owner may
accept. Item 72's member count waits on the Ministry's letter.

**Items 58 to 67 (16 November 2026)** rest on the owner's directions and not on the
proposal. Their open questions are in `QUESTIONS.md`: **MEM-20** (the applications already open) and **GOV-25** (what each role's dashboard
holds) are still open. **MIG-08**, **VEH-38** to **VEH-43**, **GOV-06**, and the immediate
registration of **MEM-20** are answered.

The full register, answered and unanswered, is [QUESTIONS.md](QUESTIONS.md). Two questions
now gate delivery: **ORG-05** (the Union's zones, branches, and units) and **ORG-06** (the
approved member designations). Both are required before item 05 can register a member into a
real unit, and neither can be derived from the legacy export.

**The eighteen proposal determinations are closed.** The sixteen questions at proposal §23
and two arising from the legacy export were all determined on 9 September 2026 and are
recorded at PRD §23. None of those is outstanding.

ORG-05 and ORG-06 above are **not** among them. They arose during item 04, when inspection
of `data/` established that the export carries no zones, branches, units, or designations to
seed — `pit_name` is blank on all 2,841 vehicle rows, and `owner_account_role` holds the
previous software's account roles rather than member designations. PRD §23.4 correctly
determined that item 04 was not gated on these lists arriving; item 05 is.

Of the three matters previously listed as outstanding, two are now closed and one is
deferred by the owner:

1. **Item 09 — completeness of the legacy export. CLOSED, 9 September 2026.** Confirmed
   complete at PRD §23.17. The category distribution reflects what the previous system
   held; the migration establishes an opening baseline, and new vehicles — tricycles
   included — are registered through the System from go-live. The reconciliation report
   must not present the tricycle count as an anomaly.
2. **Item 15 — lawful basis for cross-border transfer. DEFERRED by the owner.** Data
   residency is determined (EU region, `ARCHITECTURE.md` Decision 10.4). Recording the
   lawful basis for the transfer under the Nigeria Data Protection Act 2023 remains
   outstanding and is to be addressed before go-live. This is a Union governance action,
   not an engineering task, and gates no implementation work.
3. **Item 08 — sticker substrate. CLOSED, 9 September 2026.** Destructible or
   tamper-evident stock is already in place. Recorded as satisfied at PRD §26,
   Requirement 26.4, where it is also marked load-bearing: it is the only defence against
   a genuine, validly signed sticker being physically moved between vehicles.

## Recorded risks

| Risk | Determination | Recorded at |
|---|---|---|
| Item 58 hard-deletes members, against the rule that history is never hard-deleted, and a delete in production cannot be undone | The owner's explicit choice, 16 November 2026 (`QUESTIONS.md` MIG-08), after being offered archiving and a delete of only the unlinked. Contained by a script that dry-runs by default, a restore-point export taken first, and one audit event. No route in the API deletes a member. | `QUESTIONS.md` MIG-08, `plans/58-remove-imported-members.md` |
| Legacy barcodes are millisecond timestamps, deducible from one genuine sticker and carrying no authenticity proof | **Revised 22 September 2026 (PRD 1.2).** Legacy barcodes import unattached and resolve only once reattached. Reattachment requires the barcode to be on the imported register, bound to its recorded plate (no override), attached only once, and paid for. The previous operator has stopped issuing, so the register is closed and cannot be added to (`QUESTIONS.md` VEH-21). | PRD §9A, §26.4, `ARCHITECTURE.md` 6.4 |
| A hijacked session holding `vehicle.declare` may create declarations, as step-up is not enabled | Accepted, and materially reduced on 9 September 2026 by restricting the permission to the super administrator plus express per-user grants. Bounded further by organisational scope, complete audit trail, and the absence of any other route to create a declaration. Step-up is built and may be enabled by configuration. | `ARCHITECTURE.md` 9.7 |
| The shared database holds a pre-1.2 legacy import: 2,838 legacy vehicles marked declared, no owner details | Found 26 September 2026. Nothing depends on those rows yet. `migrate:legacy -- --repair` corrects them in place, audited, and was verified locally. **Closed 26 September 2026:** approved by the owner and completed. All 2,841 are on record with owner details, with one audit event each. | `plans/09-legacy-data-migration.md` |
| Item 08's sticker attachment accepted any confirmed payment, whatever its fee type or vehicle | Found and closed 26 September 2026 (item 17). No attachment existed on the shared database, so nothing was funded wrongly. | `plans/17-vehicle-onboarding.md` |
| Approximately 67 per cent of migrated vehicles will carry no local government area | Accepted. Imported blank and flagged for operational cleanup. Inference from address text is prohibited: an inferred value would be indistinguishable from a recorded one. | PRD §23.18 |
