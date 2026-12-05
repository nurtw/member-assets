# Product Requirements Document

## NURTW Membership and Vehicle Verification System

**Owner:** National Union of Road Transport Workers — Anambra State Council
**Status:** Approved for implementation. All determinations are recorded at §23. Revisions
1.2 to 1.24 (§2.3) are approved by the project owner (`QUESTIONS.md` PAY-09).
**Document version:** 1.24
**Last revised:** 3 December 2026

---

## 0. Purpose and standing of this document

This document is the authoritative requirements specification for the NURTW Membership
and Vehicle Verification System. It is derived from two source documents supplied by the
Union, which remain the record of original intent:

| Source | Location |
|---|---|
| Development and implementation proposal | `docs/Proposal_for_the_Development_and_Implementation_of.md` |
| Membership / registration / guarantorship form specification | `docs/National_Union_of_Road_Transport_Workers_(NURTW).md` |

Section numbering in this document is aligned with the proposal so that cross-references
remain stable. Where this document and an implementation plan disagree, this document
prevails; the discrepancy is to be recorded in `HANDOFF.md` and referred to the Union for
determination rather than resolved unilaterally.

---

## 1. Executive summary

The System is a Union-owned platform for the administration of members, registered
transport units, declared vehicles, membership cards, vehicle stickers, and controlled
verification services.

It establishes a dependable relationship between a member of the Union, that member's
organisational assignment, and any vehicle declared under that member or transport unit.
It supports verification by vehicle plate number, sticker QR code identifier, membership
number, and such further identifiers as the Union may approve.

The Union retains control of master data, user accounts, organisational structure,
verification rules, card and sticker issuance, access permissions, and audit records.
External organisations may query selected endpoints only after the Union has approved
them, issued API credentials, and assigned explicit permissions.

## 2. Scope

### 2.1 In scope

- Member registration. A member is active at once (revision 1.20).
- Organisational hierarchy: council, zone, branch, and unit.
- Vehicle declaration and association with a member or transport unit.
- Membership card design, issuance, replacement, and status management.
- Vehicle sticker inventory, QR identifier generation, issuance, and replacement.
- Vehicle onboarding: reattaching legacy stickers and issuing new ones, gated on payment,
  and a printable vehicle letter (§9A). *Revision 1.2.*
- Collection of the onboarding fee, the yearly membership fee, the monthly levy, and further
  fee types, through Paystack (§27). *Revision 1.2.*
- Plate-number and sticker-QR verification across four channels.
- Controlled API access for approved external organisations.
- Aggregate reporting, including the external vehicle total (§13).
- Audit trails, access monitoring, and abuse prevention.

### 2.2 Out of scope — determined and confirmed

The following are excluded by the proposal and are confirmed as excluded for this
engagement. They are recorded here because the legacy data export contains records of
each, and their exclusion is a deliberate decision rather than an oversight.

| Excluded | Rationale |
|---|---|
| Legacy revenue records | Collecting payments is **in scope from revision 1.2** (§27), reversing proposal §2. The legacy `vehicle_wallets`, `vehicle_transactions`, and `company_charges` are still not migrated (`QUESTIONS.md` MIG-01). The System starts its own ledger at onboarding; whether legacy balances are honoured is PAY-04. |
| Vehicle-registration authority functions | The System records declarations; it does not register vehicles. |
| Public searchable directory | Verification is permitted; browsing is not. |
| Statutory or legal certification | The System asserts only the existence of a Union record. |

### 2.3 Scope changes

Any addition to §2.1 — in particular any reintroduction of billing — requires a revision
of this document approved by the Union, not a plan-level decision.

| Revision | Date | Change | Authority |
|---|---|---|---|
| 1.2 | 22 September 2026 | Paid onboarding, with legacy stickers unattached until reattached (§9A). Payments through Paystack (§27). An external vehicle total that counts only vehicles both onboarded and declared (§13). | Direction relayed by the project owner from NURTW (`QUESTIONS.md` VEH-13, PAY-01), approved by the project owner on 22 September 2026. No Union official is named (PAY-09). |
| 1.3 | 26 September 2026 | Recording a vehicle on record, separate from declaring it, and a Field enumerator role (Requirement 9.7, §16). Vehicle owner details and route type (Requirements 9.8, 9.9). Registration flows from member to vehicle (Requirement 9.10). The levy rises to ₦7,000 and is priced by route type (§27). | The project owner's answers following a call with Mr Timothy (`QUESTIONS.md` VEH-23 to VEH-26, MIG-04, MIG-07, PAY-14 to PAY-17), approved by the project owner on 26 September 2026. |
| 1.4 | 3 October 2026 | A vehicle's declaration status is shown only to holders of `vehicle.declare` (Requirement 9A.1). A vehicle letter may be reissued (Requirement 9A.6). A membership fee paid early extends cover; the levy stops after retirement and follows the route type held each month (Requirement 27.13). See §23.22. | The project owner (`QUESTIONS.md` VEH-27, VEH-28, PAY-18 to PAY-20), 3 October 2026. |
| 1.5 | 3 October 2026 | An external organisation is approved only with a data-sharing agreement on record, by a holder of `api_client.manage`, who is recorded (Requirements 12.8, 12.9). Token reminders appear on the dashboard until a mail service exists (Requirement 12.6). A replaced token keeps working for an overlap the officer chooses (Requirement 12.10). See §23.23. | The project owner (`QUESTIONS.md` EXT-06, EXT-07, EXT-10, EXT-11), 3 October 2026. |
| 1.6 | 4 October 2026 | Abuse detection pauses an organisation for a time (Requirement 14.4). An external request carries its own request id (Requirement 14.5). Rate-limit counters are kept in Postgres, and daily quotas start at 1,000 and 5,000. See §23.24. | The project owner (`QUESTIONS.md` EXT-14, EXT-15, EXT-16), 3 October 2026. |
| 1.7 | 4 October 2026 | Filtered totals by zone or branch only, rounded to the nearest 10 (Requirement 13.6). Reporting periods are a month, quarter, or year (13.7). The grand total moves to its own route, and an organisation reads the names it filters by from a metadata route (13.8). See §23.25. | The project owner (`QUESTIONS.md` EXT-18, EXT-19), 4 October 2026. |
| 1.8 | 4 October 2026 | Requirement 17.1 is defined by permission, not role. A new officer gets a temporary password (17.3). Failed sign-ins lock the account for a time (17.4). The Union may compose roles, never holding `vehicle.declare` or the settlement account. See §23.26. | The project owner (`QUESTIONS.md` GOV-16, GOV-17, GOV-19, GOV-20), 4 October 2026. |
| 1.9 | 5 October 2026 | Outside organisations may apply for themselves through a portal, and see their usage and manage their own tokens; approval is unchanged. Withdrawal for cause is immediate, otherwise on 30 days' notice. Production only; no holder's name outside; one pilot after go-live. The second factor is a go-live gate; no parallel running; the go-live date waits on named gates (§23.27). The dedicated-account percentage is Paystack's fee plus 0.5 per cent. Payment is offered wherever a vehicle is checked, and through a personal pay link that never says what is owed. See §23.10, §23.22–§23.27, Requirements 12.11, 27.7 and 27.8. | The project owner (`QUESTIONS.md` EXT-05, EXT-08, EXT-12, EXT-13, EXT-17, EXT-20, GOV-11, GOV-18, PAY-11, PAY-20, PAY-21), 5 October 2026. |
| 1.10 | 5 October 2026 | The API administrator may invite a named organisation by a personal link that opens the application form addressed to it. A link is used once, expires, and may be withdrawn; the application it produces is confirmed and decided as any other. See §23.23 and Requirement 12.11. | The project owner (`QUESTIONS.md` EXT-21), 5 October 2026. |
| 1.11 | 5 October 2026 | A vehicle without a sticker says so on its page each time it is opened, and adding a vehicle ends on a prompt to buy and attach its sticker, which may be closed. While new NURTW stickers are not issued, a vehicle the register holds no barcode for is told so, and nothing is charged. See Requirement 9A.7. | The project owner (`QUESTIONS.md` VEH-30), 5 October 2026. |
| 1.24 | 3 December 2026 | **Every other vehicle is declared as it is onboarded**: one count for the whole System, the first declared, taken when a vehicle not yet declared has its first sticker attached; the super administrator declares from the rest by hand, which takes no turn (Requirement 9.16, amending 9.5 and 9.7). **An approved outside organisation may add vehicles and their drivers** through the API under its own scope, `vehicle:onboard`: it searches the register by plate first, picks the unit from a list the API gives, and sends the driver's details as an officer would; the driver is registered as a member or linked by telephone, and the vehicle is declared at once and counts as onboarded once a sticker is attached. Its search may disclose the linked driver's name to a profile that names `driver_name` (Requirement 12.12). | The project owner's voice note of 2 December 2026, answered question by question (`QUESTIONS.md` VEH-49, EXT-23). |
| 1.23 | 28 November 2026 | Recording a vehicle checks the plate first, as registration does; an **imported vehicle is reached by any holder of `vehicle.record` wherever it sits**, by its plate, filled in with every recorded detail (the chassis number included), completed as the officer's one edit, given a unit of its own branch if it has none, linked to a driver, and given its sticker; it is never listed outside the officer's area, and each reach outside it is audited (Requirements 9.10, 9.11). The field enumerator's own work adds the stickers they assigned, imported register and new stock, replacements included; each officer's work can be read for any range since the start, with each officer's share and the records behind the counts (Requirement 9.14). | The project owner's voice note of 28 November 2026, answered question by question (`QUESTIONS.md` VEH-48, GOV-28, GOV-29). |
| 1.22 | 26 November 2026 | Registration's vehicle step checks the plate first, and offers to link the member to a vehicle already on record in the officer's area with no driver (Requirement 9.10). An officer who records vehicles may link a member as driver to a vehicle in their area that has none, imported or not, as an act apart from the one edit; the Field enumerator role reads members (Requirement 9.11). The super administrator has a list of every onboarded vehicle, with each sticker's origin (Requirement 9.15; amends GOV-21 for that list). An executive dashboard shows the Union's Chairman exactly the vehicle figures given to the Ministry of Transport (§13). | The project owner's voice notes of 26 November 2026 (`QUESTIONS.md` VEH-45 to VEH-47, GOV-27). |
| 1.21 | 21 November 2026 | The dashboards count **vehicles onboarded**, and a vehicle is onboarded once a sticker is attached, whether it is a legacy vehicle or a new one; the officer who attached its first sticker onboarded it. Every count leads with the total and gives the legacy and new split beneath. The field enumerator sees their own vehicles onboarded and members registered since their account was made, and for a day they choose; nothing about declaring. Administrators see the area's vehicles onboarded, those with no driver linked, the members registered, and each officer's work for the day. The onboarding report no longer counts declaring. Requirement 9.14 amended (GOV-26). | The project owner's voice notes of 18 November 2026 (`QUESTIONS.md` GOV-26). |
| 1.20 | 16 November 2026 | After the first working day of onboarding (14 November), the owner directs the following. The imported members that were not added through the System are removed, by hard delete (`QUESTIONS.md` MIG-08). A vehicle is declared on its plate alone: route type, owner, and chassis number become optional, and no edit, assignment, or update of a vehicle needs it declared (VEH-38; supersedes VEH-34 and the route and owner requirements of revision 1.3). A declared vehicle can also be undeclared (VEH-39). A registration is saved as an active member with a membership number at once, with no draft and no application to review (MEM-20; supersedes the approval flow and MEM-04). An enumerator may edit an imported vehicle once, and senior roles at any time (VEH-40). An administrator may declare many vehicles in one act, chosen from the list (VEH-38). The dashboard and sticker lists tell the imported register's stickers from new ones (VEH-41; amends GOV-21). A detailed list of the vehicles added through the System (VEH-42), a report of members onboarded each day and by whom, and a dashboard for each role (GOV-25). Whether a vehicle is declared is visible to the super administrator alone, and only the super administrator declares or undeclares (VEH-43, supersedes VEH-28). The text of each Requirement is amended as its roadmap item (58 to 67) is built. | The project owner's direction of 16 November 2026 (`QUESTIONS.md` MIG-08, VEH-38 to VEH-42, MEM-20, GOV-25). |
| 1.19 | 21 October 2026 | A vehicle with an active sticker verifies on every channel, declared or not: declaring counts a vehicle in the external total and changes nothing else. A suspended, retired, disputed, or archived vehicle does not verify, and a vehicle need not be declared to be suspended or retired. A vehicle may therefore verify before it is counted. Reverses VEH-22. See Requirement 9A.1 and §23.19. | The project owner (`QUESTIONS.md` VEH-22), 21 October 2026. |
| 1.18 | 18 October 2026 | Each payment credited to a member is confirmed to them by SMS, through Termii under the sender name "NURTW", once messages are switched on: the amount paid and what is still owed. The words are the Union's, versioned, and changed in settings. No message carries a NIN, an address, a whole telephone number, or a link. See Requirements 27.8 and 27.14. | The project owner's direction of 18 October 2026 (`QUESTIONS.md` PAY-22, GOV-22), for roadmap item 45. |
| 1.17 | 18 October 2026 | A sticker whose fee is set to nothing is attached without a payment, since none can be taken; every other attachment control still holds. A fee amount may be nothing, and is changed back in settings. Both sticker fees are set to nothing for now. The eight placeholder designations are the Union's list, Driver and Conductor first. The go-live date is 19 October 2026. See Requirements 9A.4 and 27.2, §23.4, and §23.27. | The project owner's directions of 18 October 2026, for onboarding on 19 October (`QUESTIONS.md` VEH-37, ORG-06, GOV-11). |
| 1.16 | 18 October 2026 | A member's National Identification Number may be recorded, at registration or on the member's record. It is optional until the Union says otherwise, kept sealed, never shown whole, printed, or disclosed, and held by one member's record at a time. A member's photograph may be added or replaced on their record after approval, a migrated member included. See Requirements 7.1, 7.3, and 7.4. | The project owner's direction of 18 October 2026 on collecting dues at the parks (`QUESTIONS.md` PAY-22), for roadmap item 44. |
| 1.15 | 7 October 2026 | A vehicle cannot be added, or declared, without its chassis number. A legacy vehicle that has none keeps its record and is asked for one when it is declared. The number stays restricted. See Requirement 9.4. | The Union's Head of Operations, 6 October 2026, and the project owner (`QUESTIONS.md` VEH-34), 7 October 2026. |
| 1.14 | 7 October 2026 | The registration form asks for less than the paper form: the member's name, address, and telephone come first; Area is not asked for; a next of kin is a full name and a telephone number, with an address if there is one; a guarantor, where there is one, is a full name, a telephone number, and an address. What an earlier registration recorded is kept. The member's photograph is taken on the form. See Requirement 7.3. | The Union's Head of Operations, 6 October 2026, and the project owner (`QUESTIONS.md` MEM-06, MEM-15 to MEM-18), 7 October 2026. |
| 1.13 | 7 October 2026 | The one branch and one unit beneath each zone, named after it, are the Union's own and are seeded with the zones. They had been placeholders, marked as such. See §23.1. | The project owner (`QUESTIONS.md` ORG-05), 7 October 2026, at the request of the Union's Head of Operations. |
| 1.12 | 6 October 2026 | Printed legacy stickers the register never recorded are taken into stock by scanning them, by holders of a permission that is in no role, and may then be attached to any vehicle on the new-sticker fee (Requirements 9A.4 and 9A.8). Assigning a sticker is pay first, then scan: the camera opens once the payment is confirmed (Requirement 9A.7). The previous operator is no longer named anywhere, and officer-facing wording says only "sticker" (Requirement 11.2). A front page shows the ways in. | The project owner (`QUESTIONS.md` VEH-29, VEH-31, GOV-21), 5 October 2026. |

---

## 3. Problems to be addressed

The Union's paper-based membership cards, registration forms, vehicle records, and
stickers are difficult to search, update, verify, and audit. The System is required to
address the following operational problems:

1. Difficulty in confirming whether a person is an active member.
2. Difficulty in identifying the Union record associated with a plate number.
3. Counterfeit or duplicated membership cards and stickers.
4. Lost or replaced cards and stickers without a clear history.
5. Inconsistent branch, unit, designation, and vehicle records.
6. Uncontrolled sharing of member and vehicle information.
7. Absence of a dependable means for approved external organisations to verify limited facts.
8. Excessive load or abuse arising from repeated queries against verification services.
9. Absence of a consistent distinction between a declared vehicle, an active sticker, and
   a verified current record.

These are to be addressed without converting the Union's internal records into a public
directory.

---

## 4. Operating principles

These principles are binding on the implementation. They are restated in `CLAUDE.md` in
operational form.

1. **The Union owns the record.** External parties consume approved services; they do not
   control source data.
2. **Declare first, verify second.** A vehicle must hold a declaration or sticker record
   before the System may return a positive result. A migrated legacy record is neither a
   declaration nor an attached sticker, so it never yields a positive result on its own
   (§9A).
3. **Minimum necessary disclosure.** A response contains only the fields required for the
   requesting organisation's approved purpose.
4. **Permission before access.** Every external credential carries an organisation, an
   owner, scopes, an expiry policy, and an audit trail.
5. **No implied legal conclusion.** A positive result indicates only that a matching
   record exists under the stated criteria.
6. **Every sensitive action is auditable.**
7. **Verification must remain available but protected.** Rate limiting, quotas, caching,
   and abuse detection are requirements, not optimisations.
8. **History is preserved.** Records are superseded, never silently overwritten.

---

## 5. Terminology

The controlled vocabulary is defined in the proposal at §5 and is adopted here without
amendment. Implementations must use these terms in code, interface copy, and
documentation. Of particular note:

- **Declared vehicle** — a vehicle a holder of `vehicle.declare` has marked declared
  (§9.5). Declaration does not establish legal ownership. *Revision 1.2 narrows this:* a
  vehicle that is merely recorded in the System is **on record**, not declared.
- **Onboarded vehicle** — a vehicle with a sticker attached following a confirmed payment
  (§9A). *Revision 1.2.*
- **Attached sticker** — a sticker bound to one vehicle by a recorded attachment event. A
  legacy sticker is imported **unattached**. *Revision 1.2.*
- **Fee type** — a kind of payment the System collects, defined as data (§27).
  *Revision 1.2.*
- **Recorded vehicle** — a vehicle added on record by a holder of `vehicle.record`,
  neither declared nor onboarded (Requirement 9.7). *Revision 1.3.*
- **Vehicle owner** — the person recorded as owning a vehicle. Not necessarily a member:
  the driver is the member (Requirement 9.8). *Revision 1.3.*
- **Route type** — how a vehicle operates: interstate, intercity, or town service. Distinct
  from the vehicle category, which is the kind of vehicle (Requirement 9.9).
  *Revision 1.3.*
- **Unit / Unity Body** — the local organisational unit shown on the registration form and
  card. Determined at §23.3 to be a single entity: *Unit* in code and administration,
  *Unity Body* on the printed form and card. It sits beneath a Branch.
- **Sticker QR code ID** — a unique opaque identifier. It contains no personal data.
- **Verification** — a response indicating whether a submitted identifier matches a Union
  record under the requested rule.

---

## 6. Organisational hierarchy

Determined at §23.1. The hierarchy has four levels beneath the council:

```
NURTW
  |- Council                      (e.g. Anambra State Council)
  |    |- Zone
  |    |    |- Branch
  |    |    |    |- Unit / Unity Body
  |    |    |    \- Members
  |    \- Authorised officers
  |- Membership records
  |- Vehicle declarations
  |- Membership cards
  |- Vehicle stickers
  \- External API clients
```

**Requirement 6.1.** Every level is present in the model. Where the Union does not
presently operate a level, a single default node is seeded rather than the level being
omitted, so that the structure remains uniform and an administrator's scope remains
expressible at any depth.

**Requirement 6.2.** Every permission assignment is scoped to a node of this hierarchy, or
to the root for Union-wide authority. See `ARCHITECTURE.md` Decision 9.4.

The terms *state*, *council*, *zone*, *branch*, and *unit* are Union organisational
attributes. They must not be presented in any interface as evidence that the platform is
owned or administered by an external authority.

---

## 7. Membership registration

The registration module digitises the Union's membership, registration, and guarantorship
form. The complete field specification, including recommended controls and validation, is
set out in `docs/National_Union_of_Road_Transport_Workers_(NURTW).md` and is incorporated
here by reference.

Four data groups are captured: **applicant**, **organisational assignment**, **next of
kin**, and **guarantor**, together with a **registration** record: who registered the member,
and when. *Revision 1.20 (MEM-20):* **registering makes the member active at once**, with a
membership number, in one act. There is no draft, no review, and no approval, so no
`application.decide` permission and no second officer; the audit trail and the registration
record show who registered a member. **A wrong detail is corrected afterwards: an
administrator (`member.update`) at any time, and the officer who registered the member once.**
A member registered by mistake is cancelled with a reason. The open applications of the
earlier flow were made active members by a one-off command.

**Requirement 7.1.** Sensitive registration data — next-of-kin details, guarantor details,
signatures, collateral responses, telephone numbers, residential addresses, and *(revision
1.16)* national identification numbers — must be stored separately from card-display data
and must not be reachable through any verification path.

**Requirement 7.2.** Where the state and the local government area are both captured as
structured values, the System must validate that the local government area belongs to the
selected state.

**Requirement 7.3** *(revision 1.14)*. The System's form asks for less than the field
specification sets out, by the Union's direction of 6 October 2026:

- **The applicant:** name, residential address, and telephone number first, then the rest.
  **Area is not asked for.** Town or city is.
- **The next of kin:** a **full name**, in one field, and a **telephone number**. An
  **address** may be given and is not required. Nothing else is asked for.
- **The guarantor**, who is not compulsory: where there is one, a **full name**, a
  **telephone number**, and an **address**. Nothing else is asked for, the collateral
  question included.
- **The photograph** of the applicant is taken or uploaded on the form, and is the one
  printed on the membership card (§23.16). *Revision 1.16:* it may also be added or
  replaced afterwards on the member's record, after approval and for a migrated member. A
  card keeps the photograph it was printed with.

Nothing recorded under a field that is no longer asked for is removed. A registration made
before this revision shows, and prints, everything it was given. The applicant's own name
stays in three parts, because the card prints it.

**Requirement 7.4** *(revision 1.16)*. A member's **National Identification Number** may be
recorded, at registration or afterwards on the member's record, by the project owner's
direction of 18 October 2026 (`QUESTIONS.md` PAY-22). Whether it is required is not decided
(MEM-19), so it is optional.

- It is eleven digits, the national format.
- It is stored sealed, apart from every other member field, and no route returns it whole.
  An officer who may read the member is told whether one is recorded; one who may read
  contact details is also told its last four digits.
- It appears on no card, and in no list, verification, aggregate, export, log, audit event,
  or message. The audit trail records that it changed, never what to.
- One member's record holds a NIN at a time. A cancelled membership releases its own, so
  that somebody who rejoins can be registered with it, and the cancelled record keeps it.
- Recording, replacing, or removing it on a member's record needs the permission to amend
  members, within the officer's scope. A cancelled membership is not changed.
- It is not checked with NIMC (MEM-19 asks whether it should be), and is sent to nobody.
  Sending it to the payment provider, if the provider needs it, is a later revision (roadmap
  item 50, `QUESTIONS.md` PAY-27).

---

## 8. Membership card

Card fields, their system treatment, and the issuance record are specified in the proposal
at §8 and adopted here.

**Card statuses:** Draft, Pending Approval, Issued, Active, Suspended, Lost, Replaced,
Expired, Cancelled.

**Requirement 8.1.** A card issuance record must retain the card number, template version,
status, issue date, renewal date where applicable, issuing user, approving officer,
replacement relationship, and audit events.

**Requirement 8.2.** The card's **State** field is an organisational attribute and must
remain distinct from the member's **state of origin**.

---

## 9. Vehicle declaration

Vehicle fields and declaration rules are specified in the proposal at §9 and adopted here.

**Declaration statuses:** Pending, Active, Suspended, Retired, Disputed, Archived.

**Requirement 9.1.** Plate numbers are stored in both a normalised form
(`plate_number_normalized`) and a display form (`plate_number_display`). All lookup,
matching, and uniqueness constraints operate exclusively on the normalised form.

**Requirement 9.2.** The System must prevent duplicate active declarations for the same
normalised plate number unless the Union has expressly permitted multiple records bearing
a conflict status.

**Requirement 9.3.** A plate-number match must not automatically disclose the member
record. The System determines the requester's permission scope first and returns the
smallest permitted response.

**Requirement 9.4.** Chassis and VIN data, where captured, is restricted and is never
exposed through an external API by default.

*Revision 1.15, superseded by revision 1.20.* The chassis number was required whenever a
vehicle was added, and before a migrated vehicle could be declared. **From revision 1.20
(VEH-38) it is optional**: only the plate number is required to take a vehicle on, record
it, or declare it. It is still restricted, in no list, no verification, no aggregate, no
log, and no audit event; an amendment sets a chassis number and never blanks one; no format
is prescribed.

**Requirement 9.5 — declaration is a manual, permissioned act.** A vehicle declaration is
created only by a user holding the `vehicle.declare` permission — which belongs to the
super administrator alone (*revision 1.20, VEH-43: it can no longer be granted to anyone*;
formerly also to those the super administrator expressly granted it to, per
`ARCHITECTURE.md` Decision 9.7) — acting deliberately
through the declaration interface. No other route may create a declaration. In particular:

- A verification enquiry must never create, complete, or reactivate a declaration, whether
  the identifier is matched or unmatched. Verification is a read-only path without
  exception.
- A successful verification against an external identifier, a scan, or any third-party
  source does not entitle a vehicle to a declaration record.
- The legacy migration (item 09) writes vehicle records under an identified system actor.
  Every record it creates is marked with its provenance and is distinguishable in the audit
  trail. *Revision 1.2:* those records are **on record only**. The migration creates no
  declaration and attaches no sticker (Requirement 9A.3).
- *Revision 1.3:* recording a vehicle under `vehicle.record` (Requirement 9.7) is not a
  declaration and creates none.

**Requirement 9.6.** Verification endpoints and services must hold no write capability to
declaration, sticker, card, member, or payment tables. This is to be enforced structurally —
by the module boundary and by the database role the verification path executes under — and
not by convention alone.

**Requirement 9.7 — recording a vehicle** *(revision 1.3, `QUESTIONS.md` VEH-23)*. A holder
of `vehicle.record` may add a vehicle **on record**. It is neither declared nor onboarded,
and counts for nothing externally until both have happened (Requirement 9A.1).

- `vehicle.record` is scoped like any other permission: the enumerator records against a
  branch or unit within their scope.
- A plate that already has a record in any live state (on record, pending, active,
  suspended, or disputed) is refused. The officer is told that a record exists, and is not
  told where. Recording is for adding vehicles, not for claiming them, so a competing
  claim goes through declaration and the dispute rule of §23.9.
- Declaring a vehicle already on record updates that same record (`ARCHITECTURE.md`
  Decision 6.5), whether the declaration starts from the vehicle's page or from a new
  declaration on a matching plate.

**Requirement 9.8 — vehicle owner details** *(revision 1.3, VEH-25)*. Every vehicle records
its owner, who need not be a member. The driver is the member (MIG-04).

- *Revision 1.20 (VEH-38):* **every part of the owner is optional**: name, phone, and
  address. Revision 1.3 required the name and phone. What is given is stored, and an
  amendment never blanks a detail that was not sent.
- Owner details are sensitive data under Requirement 7.1. They are stored apart from the
  vehicle record, never appear in a list, and are never reachable through any verification
  path or disclosure profile.
- Legacy vehicles carry the owner details the export holds, exactly as recorded, gaps
  included (Requirement 25.4).

**Requirement 9.9 — route type** *(revision 1.3, VEH-26)*. A vehicle's route type is
**interstate, intercity, or town service**. The list is master data the Union administers
(§23.4), because the levy is priced by it (Requirement 27.1). *Revision 1.20 (VEH-38):* a
route type is **optional**; a vehicle with none owes the levy's default amount, and is
repriced from the 1st of the month after one is set (PAY-19). Legacy vehicles carry none,
and none is inferred from their legacy category. The vehicle category (bus, keke, truck, and so on) remains a separate,
administrable list.

**Requirement 9.10 — registration flows from member to vehicle** *(revision 1.3, VEH-24)*.
After a member's application is saved, the officer goes straight to adding that member's
vehicle, or skips the step for a member with no vehicle. The vehicle may be linked to an
applicant whose application is still pending. If the application is refused, the vehicle
stays on record and the link still names the applicant. *Revision 1.22 (VEH-45, roadmap item
69):* the step checks the plate before the rest of the form. A plate already on record in the
officer's area with no driver offers to link the member to that vehicle (Requirement 9.11);
any other plate on record is reported as on record, and the driver is never named.
*Revision 1.23 (VEH-48, roadmap item 73):* recording a vehicle outside registration also
starts with the plate. A plate that is an **imported vehicle opens it filled in** with every
recorded detail, for the officer to complete (Requirement 9.11), wherever in the Union it sits;
a new plate goes on to the form with the plate filled in. A vehicle added through the System
keeps this requirement's 1.22 answer.

**Requirement 9.11 — amending an imported vehicle** *(revision 1.20, VEH-40, roadmap item
62)*. A vehicle that came with the legacy register is amended by an **administrator at any
time**, and by **anyone else who may amend vehicles once**. An administrator is a holder of
`vehicle.update_imported` (the branch and unit administrators and the super administrator);
the permission, never a role, decides. Anyone else is a holder of `vehicle.update` (the
vehicle-record officer) or of `vehicle.record` (the field enumerator, through
`PATCH /vehicles/:id/imported`). The one edit belongs to the **vehicle**, not the officer:
whoever saves first locks it to the rest, and the audit event records the save. One edit may
change the route type, vehicle type, make, model, colour, chassis number, notes, and the
owner's details, and never blanks one; it **may not change the plate number, the branch or
unit, or the linked member**. An administrator may change all of them. The limit applies to
imported vehicles only: a vehicle recorded through the System is amended as before.
*Revision 1.22 (VEH-46, roadmap item 70):* a holder of `vehicle.record` over a vehicle that
has **no driver linked** may link a member as its driver, whether the vehicle is imported or
not. That is an act of its own: it uses none of the one edit, and is audited apart. It never
replaces or removes a driver already linked; that stays with those who may amend the vehicle.
The member must be active and within the officer's scope. The Field enumerator role reads
members (`member.read`), so that the officer can find the one to link.
*Revision 1.23 (VEH-48, roadmap item 73; the owner departed from the recommendation, knowing
its reach):* **an imported vehicle is reached by any holder of `vehicle.record`, wherever it
sits**, for these acts only: reading it, its chassis number included; the one edit; linking a
driver; and, for a holder of `sticker.attach`, attaching its sticker, the onboarding being
credited to them. It stays in its own branch, is reached by its plate alone and never listed
outside the officer's area, and every reach outside that area is audited
(`vehicle.read_imported`). The one edit may also give it a unit, only while it has none and
only one of the branch it is already in. Declaring, changing a status, and amending at any time
are not widened, and a vehicle added through the System is reached only within the area.

**Requirement 9.12 — declaring several vehicles at once** *(revision 1.20, VEH-38, roadmap
item 63)*. A holder of `vehicle.declare` (the super administrator alone, VEH-43) ticks
vehicles in the vehicle list and declares them in one act. Each is declared as it is, on its
plate alone, and **each has its own audit event**, as if declared singly. A vehicle that
cannot be declared (already declared, retired or archived, its plate already actively
declared, or not found) is skipped, and the officer is told which and why; the rest are
declared. A vehicle that does not exist and one outside the officer's scope are told alike.
At most 50 vehicles go in one request, and the screen sends a larger selection in several.
Only the ticked vehicles are declared: a filter alone declares nothing.

**Requirement 9.13 — the vehicles added through the System** *(revision 1.20, VEH-42, roadmap
item 65)*. A list of the vehicles that did not come with the imported register, newest first,
for anyone who may read vehicles, within their own scope: plate, vehicle type, branch or unit,
who recorded it and when, and whether it has a sticker. Whether it is declared appears only to
a holder of `vehicle.declare`. The owner's name and the chassis number appear only to a holder
of `vehicle.read_restricted`. **A telephone number and an address appear in no list.**

**Requirement 9.14 — counts for officers** *(revision 1.20, VEH-41, GOV-25, roadmap items 64,
66, and 67)*. Home carries counts, and the Onboarding report gives them by day and officer.
Every figure is taken inside the organisations where the officer holds the permission that
opens the matching list (`member.read`, `vehicle.read`, `sticker.read`, `report.read`), so a
count never shows more than a list does. The sticker counts say "imported register" and
"added through the System", never a name and never a scheme's code, and amend `GOV-21` for
the dashboard alone. *Revision 1.21 (GOV-26):* **a vehicle is onboarded once a sticker is
attached to it**, legacy or new, and the officer who attached its first sticker onboarded it;
a replacement sticker is not a second onboarding. Every count of vehicles onboarded gives the
total first and the legacy and new split beneath. The onboarding report counts, per Lagos day
and officer, vehicles onboarded, members registered through the System (so not the imported
ones), and vehicles added, by the officer's name, over at most 92 days. It does not count
declaring. What each role sees is
settled (`QUESTIONS.md` GOV-25, accepted 17 November 2026): administrators, the auditor, and the
super administrator see the area's members, vehicles, and stickers and the onboarding report
with each officer's name, and the super administrator also sees the vehicles not yet declared;
the vehicle-record officer sees the area's vehicles and those with no sticker yet; the field
enumerator sees **only their own work** and no other officer's numbers; the card administrator
sees the cards waiting. An officer does not read another's count. *Revision 1.21 (GOV-26):*
the field enumerator's own work is their vehicles onboarded and members registered, in all
since their account was made, and on a day they choose (today by default), with the vehicles
they added that still have no sticker; never a declaration. An administrator's vehicles are
led by those onboarded, in all and today, with those that have no driver (member) linked and
those with no sticker yet; members by those registered, in all and today; and today's work by
each officer's name. The declared figures remain the super administrator's alone (VEH-43).
*Revision 1.23 (GOV-28, GOV-29, roadmap items 74 and 75):* the field enumerator's own work adds
**stickers assigned**: every sticker they attached, a replacement included, as imported
register and new stock, in all and on the chosen day. A holder of `report.read` reads **each
officer's work for any range, since the start by default**, within their own area: vehicles
onboarded (legacy and new) and that officer's share of all, vehicles added, members
registered, and stickers assigned; and, for one officer, the vehicles they onboarded (with the
origin of the sticker they attached) and the members they registered, with no telephone,
address, owner, or chassis number, and nothing of declaring.

**Requirement 9.15 — the onboarded vehicles** *(revision 1.22, VEH-47, roadmap item 71)*. The
super administrator (a holder of `vehicle.declare`) has a list of every vehicle with a sticker
attached, imported or added, filtered by either, by declared or not, and by no driver linked.
Each row says whether its sticker is from the "Imported register" or "New stock", never a
name; this amends GOV-21 for that list alone. Ticked rows are declared by Requirement 9.12;
a driver is linked or changed on the vehicle's own page.

**Requirement 9.16 — every other vehicle declared** *(revision 1.24, VEH-49, roadmap item
76)*. When a vehicle that is not declared has its **first** sticker attached, it takes a turn
in one count kept for the whole System: the first turn declares it, the second keeps it on
record, and so on. A vehicle already declared takes no turn, and nor does a replacement
sticker or a vehicle that is retired or archived. Declaring by hand (Requirement 9.12) takes
no turn and is unchanged. A declaration by turn is made by the System, audited as a
declaration with no officer, and shown only where any declaration is (VEH-43). This amends
Requirements 9.5 and 9.7, under which only an officer declared.

---

## 9A. Vehicle onboarding *(revision 1.2)*

Determined 22 September 2026; see §23.19 and `QUESTIONS.md` VEH-13 to VEH-22.

**Requirement 9A.1 — three separate facts.** Whether a vehicle is **on record**,
**onboarded**, and **declared** are recorded independently, each with its actor and time.
None implies another. The external vehicle total counts only vehicles that are both
onboarded and declared (Requirement 13.5). *Revision 1.19* (`QUESTIONS.md` VEH-22, reversed): **a vehicle
with an active sticker verifies on every channel, declared or not.** Declaring counts it in the
external total and changes nothing else. A vehicle suspended, retired, disputed, or archived
does not verify, whatever its sticker, and a vehicle need not be declared to be suspended or
retired.
The internal channels show every state, with one exception (*revision 1.4*, VEH-28):
**a vehicle's declaration status is shown only to holders of `vehicle.declare`**. Anyone
else is told, at most, that the vehicle's record is not complete. *Revision 1.20
(VEH-43):* **only the super administrator holds `vehicle.declare`; it can no longer be
granted.** Only the super administrator therefore sees, makes, or undoes a declaration.
*Revision 1.20 (VEH-38):* **declaring needs nothing but the vehicle**, from any status but
retired or archived. A vehicle on record becomes active; a suspended or disputed one keeps
its status. A disputed claim carries no declared date until it is declared. Assigning a
driver and attaching a sticker need no declaration. *Revision 1.20 (VEH-39, item 60):* **a
declared vehicle can be undeclared**, by the super administrator, with a reason. It stops
counting in the external total and changes nothing else: an active vehicle returns to on
record, a suspended or disputed one keeps its status, its sticker still verifies, and its
history is kept. Declaring it again counts it from the new date only.

**Requirement 9A.2 — onboarding.** A vehicle is onboarded when a sticker is attached to it
following a payment of the onboarding fee that Paystack has confirmed (§27). For a vehicle
carrying the sticker the register records for its plate, that means reattaching it. For one
without, it means a sticker from stock (Requirement 9A.8, *revision 1.12*) or, once they are
printed, a new signed sticker (VEH-20). Both cost the same at launch but are separate fee
types: the reattachment fee for the vehicle's own sticker, the new-sticker fee for any other.
Onboarding
and declaration may happen in either order, and by different users. Attaching a sticker
requires `sticker.attach`, a permission field officers can hold. `vehicle.declare` keeps the
restrictions of Requirement 9.5 (VEH-18). *Revision 1.20 (VEH-38):* a vehicle needs
neither a route type nor a declaration to be onboarded. Until it has a route type it
owes the default amount (Requirement 9.9).

**Requirement 9A.3 — legacy records.** Migrated vehicles are on record only: neither
onboarded nor declared. Every legacy barcode is imported **unattached**, onto a register that
binds it to the normalised plate the export records for it.

**Requirement 9A.4 — attachment controls** *(revised by 1.12, VEH-29)*. Attaching a legacy
barcode is refused unless **all** of the following hold. Each refusal is audited with its
reason.

1. **The barcode is held.** It is on the imported legacy register (the 2,408 in the export),
   or it has been taken into stock under Requirement 9A.8. No import adds to the register
   after the migration (VEH-21). Any other barcode is recorded as unknown rather than as a
   forgery.
2. **A register barcode is presented against the normalised plate the register records for
   it. There is no override** (VEH-16). A stock barcode has no plate until it is attached:
   the attachment binds it.
3. **It has never been attached before**, and has not been withdrawn. A barcode attaches
   once in its life.
4. **A Paystack-confirmed payment accompanies it**, made for this vehicle, not used before,
   and of the right fee: the reattachment fee for a register barcode, the new-sticker fee
   for one from stock. *Revision 1.17 (VEH-37):* while that fee is set to nothing, no
   payment is needed, because none can be taken. A payment presented anyway is checked in
   full, and conditions 1 to 3 still hold.

**Requirement 9A.5 — the legacy security code.** The export's `security_code` is imported
as a record only. It is not printed on the sticker (VEH-14), so it plays no part in
reattachment or verification.

**Requirement 9A.6 — the vehicle letter** (VEH-19). A printable, downloadable letter is
produced when a vehicle is onboarded, and is available from the vehicle's page thereafter.
It is rendered through a template carrying `template_version` (launch: `v1`), so that later
wording does not invalidate letters already issued.

- **Content.** The Union's name and emblem, a letter reference number, the date, the plate,
  the category, make, model and colour, the sticker number, the member's name and
  membership number, and the unit. The wording confirms that the vehicle is recorded with
  the Union, and carries the Requirement 11.1 statement that this is not evidence of
  ownership, roadworthiness, licensing, or insurance.
- **Signatories.** The State Chairman and the Secretary, from the card's signature assets.
  The lines stay blank until CARD-07 supplies them.
- **No QR code.** A QR carrying the sticker's payload on paper could be photocopied onto a
  counterfeit sticker, defeating the substrate control of §26.4.
- **Reissue** (*revision 1.4*, VEH-27). An officer holding `sticker.attach` may reissue the
  letter, giving a reason, after a driver is linked or the vehicle moves unit. The new letter
  is a fresh snapshot under a new reference. The one it replaces is kept as printed, marked
  superseded, and no longer downloads.

**Requirement 9A.7 — assigning a sticker** *(revision 1.11, VEH-30; revised by 1.12,
VEH-31)*. Assigning a sticker must not be hidden, and it is done in one order: **pay, then
scan.**

- **A banner on the vehicle's page**, each time it is opened, while no sticker is attached:
  what the vehicle can be given, in words, with the way to pay for and assign it.
- **A prompt after adding a vehicle**, to assign its sticker. It may be closed; the banner
  carries on asking.
- **Payment first.** The officer takes the sticker fee, or the System finds a confirmed
  payment already made for the vehicle and not yet used. On returning from Paystack, the
  System asks Paystack about the payment itself, so the officer does not wait on the
  webhook. Requirement 27.5 is unchanged: nothing is confirmed on anybody's word.
- **Then the scan, and only then.** Once the payment is confirmed the camera opens, and the
  sticker's number is read from its own QR code. A legacy sticker's QR code holds a web
  address ending in its barcode; the System takes the barcode from it. The number may be
  typed where no camera can be used.
- **Then the officer confirms.** Before attaching, the System says what the scanned sticker
  can be for this vehicle: assignable, not held, recorded for another vehicle (which is not
  named), already on a vehicle, or withdrawn. An attachment is still decided by
  Requirement 9A.4, and a refusal still answers generically.
- **Nothing charged without a sticker to give.** A vehicle with no sticker recorded for its
  plate, while stock holds none and signed stickers are not printed (VEH-20), is told so,
  and no payment is offered.

**Requirement 9A.8 — sticker stock** *(revision 1.12, VEH-29)*. The Union holds printed
legacy stickers that the register never recorded.

- **Added by scanning.** Each is taken into stock by scanning its QR code, or typing its
  number. A sticker in stock is bound to no plate. A barcode already on the register or in
  stock is not added twice.
- **By whom.** Only a holder of `sticker.stock_intake`. That permission is in no role: the
  super administrator holds it, and gives it to named officers by express grant
  (Requirement 9.5's rule for `vehicle.declare`, applied here). Every addition is audited
  with the officer who made it.
- **Why that is the control.** A legacy barcode carries no proof of authenticity (§26.4), so
  a scan cannot tell a printed sticker from an invented number. What it can do is record
  who vouched for it. The owner accepted this on 5 October 2026.
- **Withdrawing.** A sticker lost, damaged, or added by mistake is withdrawn, with a reason,
  before it is attached. Withdrawing is final and deletes nothing: the sticker can never be
  attached, and its barcode cannot be added again.
- **Outside the Union nothing changes.** A sticker in stock answers the generic not-found
  to the external API, as every unattached sticker does.

---

## 10. Vehicle sticker

Sticker fields, statuses, and the permitted QR verification result are specified in the
proposal at §10 and adopted here.

**Sticker statuses:** Draft, Issued, Active, Suspended, Lost, Replaced, Damaged, Expired,
Cancelled.

**Requirement 10.1.** The QR code encodes an opaque identifier or a signed verification
reference. It must not encode a member's name, telephone number, address, guarantor
details, or vehicle chassis number.

**Requirement 10.2.** Sticker QR identifiers must be non-sequential and must not be
derivable from the plate number, the member record, or the issuance order.

**Requirement 10.3** *(revision 1.2)*. A sticker may exist unattached, and an unattached
sticker never yields a positive verification result. Attachment is a recorded event. A
sticker is attached to at most one vehicle in its life (§9A).

---

## 11. Verification channels

| # | Channel | Disclosure level |
|---|---|---|
| 1 | Internal dashboard | Full access according to the staff user's role |
| 2 | Officer verification portal | Rapid plate and QR checks for authorised officers |
| 3 | Controlled external API | Machine-to-machine, scoped tokens |
| 4 | Optional public verification page | Highly limited; subject to §23 confirmation |
| 5 | Internal issuance interface | Authorised operators and approvers |

**Requirement 11.1.** A successful verification must be expressed as: *"A matching NURTW
vehicle/sticker record was found under the requested verification criteria."* Interface
and API copy must not assert certification of legal ownership, roadworthiness, licensing,
or any external statutory status.

**Requirement 11.2** *(revision 1.2; wording revised by 1.12, GOV-21)*. On the internal
channels, a legacy barcode that is on the legacy register but unattached reads *"Recognised
sticker — not attached"*, followed by the plate the register records for it (VEH-17). One
in stock reads *"Recognised sticker — in stock, not attached"*, with no plate. Officer-facing
wording says "sticker" and never which scheme a sticker belongs to. It does not say *genuine*: the
System can confirm that a barcode is on the register, not that the physical article is
authentic, because a copy scans identically. The recorded plate lets the officer catch a copy
on the wrong vehicle. The external API and the public page return the generic not-found,
because telling an outside party that a barcode is on the register would let it enumerate
the register.

**Requirement 11.3** *(revision 1.2)*. The internal channels show dues status beside the
result of a scan or search (§27, Requirement 27.8).

---

## 12. External API

The API client registration requirements, the scope catalogue, the endpoint list, and
worked request and response examples are specified in the proposal at §12 and adopted here
without amendment.

**Requirement 12.1.** API tokens are stored as hashes. Secret values are displayed once,
at creation or rotation only.

**Requirement 12.2.** Tokens must never appear in URLs, browser-delivered code, QR
payloads, logs, or error messages.

**Requirement 12.3.** Verification requests use request bodies. Sensitive or trackable
identifiers must not be placed in query strings.

**Requirement 12.4.** Broad scopes such as `database:read` or `member:read:all` must not
be defined, and must not be grantable to an external organisation.

**Requirement 12.5.** The scope catalogue of proposal §12.2 is adopted, amended by the
substitution of two aggregate scopes for the single `aggregate:vehicles:read` originally
proposed. See §13.2.

**Requirement 12.6.** External API tokens expire after **90 days**. Advance rotation
reminders are issued to the client's registered technical contact. Determined at §23.12.

*Revision 1.5:* until the System has a mail service and its domains (GOV-08), the reminder is
a flag on the API access screen from 14 days before expiry, a setting the Union can change,
and the API administrator contacts the organisation (`QUESTIONS.md` EXT-10).

**Requirement 12.7** *(revision 1.2)*. No external response carries anything relating to
declaration: no declaration status, no field or record type naming it, and no filter on it.
This amends the example at proposal §12.5: the verification `record_type` becomes `NURTW_VEHICLE` rather
than `NURTW_DECLARED_VEHICLE`. No external response carries payment or dues status either
(Requirement 27.8).

**Requirement 12.8** *(revision 1.5)*. An external organisation is approved only with a
data-sharing agreement on record: its reference and the date it was signed. No credential is
issued to an organisation without one (`QUESTIONS.md` EXT-07).

**Requirement 12.9** *(revision 1.5)*. An organisation is approved by a holder of
`api_client.manage`: the API administrator and the super administrator. One officer may both
register and approve it. The approving officer and the time are recorded, as proposal
§12.1's named approving officer (EXT-06).

**Requirement 12.10** *(revision 1.5)*. A token is replaced by rotation. The officer chooses
how long the replaced token keeps working: not at all, one hour, 24 hours, or seven days, and
never beyond its own expiry. A token that may have leaked is revoked instead, which takes
effect at once (EXT-11).

**Requirement 12.11** *(revision 1.9)*. An external organisation may apply for access
itself, through a portal of its own, and sign in there (EXT-20).

- An application creates a pending organisation that can do nothing. Approval remains the
  act of a holder of `api_client.manage` (Requirement 12.9), who first confirms the
  applicant by telephone or letter and records which.
- A portal account is not an officer account. It holds no role or permission, and its
  session reaches the portal and nothing else.
- An approved organisation sees its own usage, in the terms its own answers used and no
  more (Requirement 14.3), and creates, replaces, and revokes its own token, which is shown
  to it alone. Its scopes, disclosure profile, and limits remain the Union's to set.
- The application form is limited per address, stops while too many applications await a
  decision, and an application left undecided lapses after 30 days.
- The API administrator may invite a named organisation by a personal link that opens the
  form addressed to it *(revision 1.10, EXT-21)*. The link is used once, expires, and may
  be withdrawn. The application it produces is confirmed and decided as any other.

**Requirement 12.12 — adding vehicles from outside** *(revision 1.24, EXT-23, roadmap item
77)*. An approved organisation holding the scope `vehicle:onboard` (the Ministry of Transport)
may add a vehicle and its driver to the Union's register.

- It reads the active units, each with its branch, and the vehicle categories, and **searches
  by plate first**. The search answers whether the plate is on the register at all, by the
  same rule that refuses a duplicate, and on a match carries the fields its profile permits of
  `plate_number`, `vehicle_category`, `sticker_status`, `organizational_unit`, `attached_at`,
  and `driver_name` (the linked member's name, the one external field naming a person). It
  never says whether a vehicle is declared.
- To add, it names a unit and sends the plate (the vehicle's other details optional) and the
  driver's details as an officer's registration requires them. A plate already on the
  register is refused as a duplicate, and nothing is written.
- The driver is linked to an active member holding the same telephone number, if exactly one
  does; otherwise registered as a new member of that unit. The organisation is not told which.
- The vehicle is **declared at once** and placed in the unit. It verifies and counts in a total
  only once an officer attaches its sticker, as every vehicle (Requirement 9.14, GOV-26).
- Each addition is audited with the organisation as the actor, and the vehicle and the
  registration record which organisation added them.

---

## 13. Aggregate reporting

Specified in the proposal at §13 and adopted here.

**Requirement 13.1.** Filters are restricted to the predefined dimensions listed at §13.2
of the proposal. Arbitrary filters, free-form field selection, and pagination over
underlying vehicle records are prohibited.

**Requirement 13.2.** Aggregate access is granted at **two distinct tiers**, determined
9 September 2026. The tiers are separate scopes and a client may hold either or both.

| Tier | Scope | Behaviour |
|---|---|---|
| Grand total | `aggregate:vehicles:total` | Returns the unfiltered total only. Any filter parameter is rejected as a request error, not silently ignored. |
| Filtered | `aggregate:vehicles:read` | Accepts the approved filter dimensions, subject to suppression per Requirement 13.3. |

The grand-total tier exists because an unfiltered count cannot be differenced: there is no
second query to subtract from it. It is therefore the appropriate grant for a client
requiring only a headline figure, and carries no disclosure risk.

**Requirement 13.3.** Under the filtered tier, a total below **25** is suppressed and a
suppression indicator returned in place of the count. The threshold is Union-configurable
at runtime.

**Requirement 13.4.** Suppression must be applied to the computed result, never by
declining to run the query. A caller must not be able to distinguish a suppressed total
from an unavailable one by response timing or error class.

**Requirement 13.5** *(revision 1.2)*. The external vehicle total, at both tiers, counts
only vehicles that are **both onboarded and declared**. Legacy records never count until they
are onboarded and declared. Per Requirement 12.7, this amends proposal §13:

- the endpoint is `GET /api/v1/aggregates/vehicles`, not `.../vehicles/declared`
- the count field is `vehicle_count`, not `declared_vehicle_count`
- `declaration_status` is removed from the filter dimensions

Internal reporting may break the three counts of Requirement 9A.1 out separately.

**Requirement 13.6** *(revision 1.7)*. A filtered total is by zone or by branch, never by
unit, and is rounded to the nearest multiple of a Union-configurable base (10), after the
suppression of Requirement 13.3 is decided on the exact count. The grand total is exact. The
purpose is that no total can be subtracted from another to uncover a suppressed one.

**Requirement 13.7** *(revision 1.7)*. The reporting periods are a calendar month
(`2026-09`), quarter (`2026-Q3`), or year (`2026`) in Lagos, counted as at the period's end,
or at the moment of the request if it has not ended. A period not yet begun is refused.

**Requirement 13.8** *(revision 1.7)*. A route names exactly one scope (`ARCHITECTURE.md`
Decision 9.10), so the two tiers of Requirement 13.2 are two routes: the grand total at
`GET /api/v1/aggregates/vehicles/total` and the filtered total at
`GET /api/v1/aggregates/vehicles`. This amends the single endpoint of Requirement 13.5. The
zones, branches, and vehicle categories a filter names are read from
`GET /api/v1/metadata/organisation`, under `organization:metadata:read`.

**Requirement 13.9 — the executive dashboard** *(revision 1.22, GOV-27, roadmap item 72)*.
The Union's Chairman sees exactly the vehicle figures the Ministry of Transport is given: the
same counting rule, rounding, and suppression as Requirements 13.1 to 13.8, so a presentation
and the Ministry's screen agree. It is opened by a permission of its own
(`report.executive`), shows counts only, and has a full-screen and a printable view. Whether
it, and the Ministry, also show a member count waits on the Ministry's letter (`QUESTIONS.md`
EXT-22); if so, it is one Union-wide total of active members.

---

## 14. Rate limiting and abuse prevention

Specified in the proposal at §14 and adopted here.

**Requirement 14.1.** The limit profile at §14.2 of the proposal is an initial testing
configuration, not final policy. All limits, quotas, and thresholds must be adjustable by
a Union administrator at runtime, without a code deployment.

**Requirement 14.2.** The System must detect and respond to sequential plate enumeration
and QR brute-force patterns, independently of whether the client remains within its
overall quota.

**Requirement 14.3.** Not-found responses must be generic and must not indicate that a
submitted identifier was close to a valid value.

**Requirement 14.4** *(revision 1.6)*. When detection finds a pattern, the System pauses the
organisation for the minutes its limit profile sets, refusing its requests with `429` and a
`Retry-After`. The pause is audited and shown on the API access screen. A holder of
`api_client.manage` may lift it early, with a reason, or suspend the organisation.

**Requirement 14.5** *(revision 1.6)*. An external request carries its own request id in
`X-Request-ID`, and is refused without one. Every answer carries the System's own id in
`X-Server-Request-ID` (proposal §14.3).

---

## 15. Disclosure profiles

The five profiles — Minimal verification, Operational verification, Membership
verification, Aggregate reporting, and Internal — are specified in the proposal at §15 and
adopted here.

**Requirement 15.1.** Disclosure profiles must be stored as configuration data. Defining a
new profile or amending an existing one must not require a code deployment.

**Requirement 15.2.** Responses must be constructed by projecting a record through the
caller's profile. Retrieving a complete record and subsequently removing fields is not an
acceptable implementation, as it fails unsafely when the schema is extended.

---

## 16. Roles and permissions

The eleven internal roles and the treatment of external organisations are specified in the
proposal at §16 and adopted here.

*Revision 1.3* adds a twelfth system role, **Field enumerator** (`QUESTIONS.md` VEH-23). It
registers members and records vehicles within its assigned scope, and holds neither
`vehicle.declare` nor `sticker.attach`, nor any right to decide an application. It exists
because enumerators work in the field and no route yet exists to compose a custom role.

**Requirement 16.1.** No external organisation may receive administrator privileges,
record-editing privileges, issuance privileges, or unrestricted database access.

---

## 17–18. Security, privacy, and audit

Specified in the proposal at §17 and §18 and adopted here in full.

**Requirement 17.1.** Multi-factor authentication is required for privileged roles.

*Revision 1.8:* "privileged" is defined by permission, not by role (`ARCHITECTURE.md`
Decision 9.2). A session may use a privileged permission only after proving a second factor:
a code from an authenticator app, or a one-use recovery code. The privileged permissions are
those that manage officers, roles, grants, settings, limits, outside organisations and their
tokens, security monitoring, and the settlement account, and `vehicle.declare`. The
requirement is a setting that ships off and must be on at go-live (`QUESTIONS.md` GOV-18).

**Requirement 17.3** *(revision 1.8)*. An officer's first password, and any reset, is a
temporary one the System generates and shows once to the administrator. The officer must
choose their own at next sign-in and can use nothing else until they have. No administrator
chooses or learns a lasting password.

**Requirement 17.4** *(revision 1.8)*. Ten failed sign-ins in a row, by password or by code,
lock the account for fifteen minutes. Both numbers are settings. A locked account answers as
any failed sign-in does.

**Requirement 17.2.** Application logs must not contain full API tokens, passport images,
signatures, guarantor details, or unnecessary personal data.

**Requirement 18.1.** Audit events must record before-and-after status values for material
changes, and the stated reason for any manual override, correction, replacement, or
suspension.

**Requirement 18.2.** Historical records are corrected by versioned change or correction
event, never by silent overwrite.

---

## 19. System modules

The fifteen modules listed in the proposal at §19 are adopted as the module boundary for
implementation. Each is realised as a discrete NestJS module. See `ARCHITECTURE.md`.

*Revision 1.2* adds a **payments** module (§27). It is the only module that talks to
Paystack, and it exposes payment confirmation to onboarding through an injected interface.
Onboarding itself belongs to the existing vehicle and sticker modules.

---

## 20. Delivery phases

| Phase | Content | Roadmap items |
|---|---|---|
| Foundation | Repository, schema, authentication and access control | 01–03 |
| One | Organisational hierarchy, registration, approval, member status | 04–05 |
| Two | Cards, vehicle declarations, sticker inventory and issuance | 06–08 |
| Interlude | Legacy data migration | 09 |
| Three | Internal verification | 10 |
| Four | Controlled external API, rate limiting, aggregate reporting | 11–14 |
| Five | Operational hardening and go-live | 15 |

The foundation phase and the migration interlude are additions to the proposal's five
phases. They are implementation necessities rather than scope extensions.

*Revision 1.2* adds payments, onboarding, and the vehicle letter (roadmap items 16–18),
which **are** a scope extension (§2.3). Onboarding must land before the external total
(item 14) can count anything.

---

## 21. Acceptance criteria

The System is accepted when the following hold. Each is testable.

1. A membership application may be captured, reviewed, approved or rejected, and the full
   decision history is retrievable.
2. An approved member may be issued a membership card bearing a unique card number, and a
   replacement card preserves its relationship to the card it supersedes.
3. A vehicle may be declared, and a second active declaration bearing the same normalised
   plate number is refused.
4. A sticker may be issued against a declared vehicle, and its QR identifier is opaque and
   non-sequential.
5. An authorised officer may verify by plate, by QR, and by both together, with a mismatch
   between plate and QR correctly reported.
6. An external client holding only `vehicle:verify:plate` receives a response containing no
   field outside the Minimal verification profile.
7. A client exceeding its configured rate limit receives `429` with a `Retry-After` value.
8. Sequential plate enumeration is detected and blocked while the client remains within its
   nominal quota.
9. An aggregate query returns totals only, and a filtered total below the configured
   threshold returns a suppression indicator.
10. Every create, update, approve, issue, suspend, replace, export, and override action
    appears in the audit trail with actor, timestamp, and before-and-after values.
11. Revoking a token takes effect without a redeployment.
12. No verification response, at any disclosure level, contains a telephone number,
    residential address, next-of-kin detail, guarantor detail, chassis or VIN value,
    signature, or internal note.

*Added by revision 1.2:*

13. Reattachment is refused for a legacy barcode that is not on the register, is presented
    against a plate other than its recorded plate, has already been attached, or comes
    without an unused, Paystack-confirmed payment reference.
14. A migrated vehicle appears in no external total until it is both onboarded and declared.
15. No external response carries a declaration status, a payment status, or a dues status.
16. A payment is marked confirmed only after a webhook with a valid signature, followed by
    server-side verification of the transaction's amount and currency.
17. The total charged for any due matches the rule of Requirement 27.3, including the six
    worked figures at `QUESTIONS.md` PAY-10.
18. A new fee type can be created, priced, and charged without a deployment.

---

## 22. Limitations

A Union record does not certify legal ownership of a vehicle, the validity of an external
registration document, roadworthiness, driver licensing, insurance status, chassis or VIN
ownership, criminal-record status, a person's legal identity beyond information the Union
has collected and approved, or authorisation to operate in any location outside the
Union's own rules.

Verification responses must state the exact matter verified and include a timestamp or
data-as-of value.

---

## 23. Determinations

The proposal at §23 posed sixteen questions requiring decision before implementation.
These were put to the project owner and determined on **9 September 2026**. Two further
matters, arising from the legacy export rather than the proposal, were determined at the
same time. §23.19 and §23.20 were added by revision 1.2 on **22 September 2026**.

Each determination below is binding. Where an implementation plan appears to require a
different answer, the discrepancy is to be recorded in `HANDOFF.md` and referred back
rather than resolved in the plan.

### 23.1 Organisational hierarchy

**Council → Zone → Branch → Unit → Member.** Four levels beneath the council. Where the
Union does not presently use a level, a single default node is seeded so that the
structure remains uniform and scope-limited administrators remain expressible.

*Revision 1.13.* The zones are the 21 local government areas of Anambra State
(`QUESTIONS.md` ORG-05, 14 September 2026). **Each zone has one branch and one unit, named
after it, and these are the Union's own**, by the project owner's determination of
7 October 2026 at the request of the Union's Head of Operations. They are seeded with the
zones. The Union adds to them, renames them, and moves them through the interface; nothing
further is supplied by the System.

### 23.2 The card's *State* field

Denotes **the issuing council's state**, which is `ANAMBRA` for this deployment. It is
stored as a field rather than a constant so that further state councils may be onboarded
without schema change. It remains distinct from `member.state_of_origin`.

### 23.3 Unit and Unity Body

**One entity.** A single table. Code and administrative interfaces use *Unit*; the printed
form and membership card display *Unity Body*.

### 23.4 Master data

Held in an administrable table, **seeded from the legacy export** and thereafter corrected
and extended by the Union through the interface. Designations, branches, units, vehicle
categories, and statuses are therefore data, not code, and item 04 is not gated on the
Union supplying lists in advance.

*Revision 1.17* (`QUESTIONS.md` ORG-06, 18 October 2026): the member designations are
Driver, Conductor, Chairman, Secretary, Treasurer, Financial Secretary, Public Relations
Officer, and Auditor, in that order. They were seeded as placeholders, and the project owner
adopted them as the Union's list.

### 23.5 Expiry and renewal

**Configurable validity per template.** Each card and sticker template carries a validity
period, which may be *none*. The Union may introduce renewal later without a migration.

### 23.6 Number formats

**Opaque but memorable, with an authenticity signature.** See §26 for the full
specification. Human-readable identifiers use a grouped, unambiguous alphabet suitable for
dictation; QR payloads additionally carry a cryptographic signature.

### 23.7 Officer signatures

**Stored signature assets, composited at print.** Approved signature images are held
against the officer record. Uploading or replacing a signature asset is a sensitive
permission subject to audit.

### 23.8 Multiple vehicles per member

**Permitted, without limit.** The legacy data confirms operators commonly run several
vehicles.

### 23.9 Vehicle-to-member conflicts

**One active declaration per normalised plate.** A competing declaration is refused and
recorded as **Disputed** for administrative resolution. Both claims and the full history
are preserved; neither is discarded.

### 23.10 Eligible external organisations

All four classes are eligible, subject to individual approval: law enforcement and road
agencies; insurance companies; financial institutions and asset financiers; and other
NURTW councils and state chapters.

*Revision 1.9:* none is onboarded before go-live. The first is a single pilot, and others
follow once it has run cleanly for a while. Which organisation is the pilot is still open
(`QUESTIONS.md` EXT-05).

### 23.11 Disclosure-profile assignment

**Assigned per organisation at the point of approval**, and amendable thereafter without a
deployment. Profiles are not fixed by organisation class.

### 23.12 Limits, quotas, thresholds, and token expiry

- **Rate limits:** the profile at proposal §14.2 is adopted as launch configuration,
  adjustable at runtime.
- **Token expiry:** 90 days, with advance rotation reminders to the technical contact.
- **Suppression threshold:** aggregate totals below **25** are suppressed. See §13.

### 23.13 Public verification page

**Provided, by QR scan only.** Scanning a physical sticker opens a result page. There is
no form to type into and no query parameter that can be enumerated; possession of the
physical sticker is a precondition of any result.

### 23.14 Permitted verification response fields

Beyond the match result itself, the following may be disclosed subject to the caller's
profile: **vehicle category**, **sticker status**, **branch or unit label**, and **issue or
validity date**.

### 23.15 Retention

- **Member records:** retained for the duration of the membership relationship.
- **Audit events:** 7 years.
- **API request logs:** 12 months.

Retention periods are configuration, and purging is performed by an administrative process
outside the application write path.

### 23.16 Digital signatures and photographs

**Hybrid.** Signatures and passport photographs are captured digitally, and the System also
produces a print-ready form for wet signature where the Union's process requires it. This
permits a later move to fully digital records without rebuilding.

### 23.17 Completeness of the legacy export *(additional)*

**Confirmed complete.** Determined by the owner that the export represents the whole of the
Union's existing electronic vehicle register. The distribution of vehicle categories,
including 7 tricycles among 2,841 vehicles, reflects what the previous system actually
held and is not evidence of a partial extract.

Tricycles and any further vehicle classes are registered through the System from go-live
onwards. The migration therefore establishes an opening position rather than a complete
picture of the Union's fleet, and growth in the tricycle category after launch is expected
behaviour, not a data defect.

**Requirement 23.17.1.** The migration's reconciliation report states the imported category
distribution as an opening baseline. It must not present the tricycle count as an anomaly
requiring investigation.

### 23.18 Vehicles lacking a local government area *(additional)*

**Imported with the field blank and flagged for operational cleanup.** All 2,841 vehicles
migrate. The approximately 1,908 records lacking an LGA are marked incomplete and appear in
a staff worklist. **The migration must not infer an LGA** from address text: an inferred
value would be indistinguishable from a recorded one.

### 23.19 Onboarding and legacy stickers *(revision 1.2)*

Determined 22 September 2026 (`QUESTIONS.md` VEH-13 to VEH-17).

- **Legacy vehicles are not declared.** They migrate on record only, count in no external
  total until they are onboarded and declared, and verify once a sticker is attached to
  them (revision 1.19).
- **Legacy stickers are unattached.** They are reattached through the System, after payment,
  subject to Requirement 9A.4.
- **The previous operator has stopped issuing.** The register stays at the export's 2,408
  barcodes: no import adds to it (VEH-15, VEH-21).
- ***Revision 1.12:* printed stickers with no digital record are taken into stock** by
  scanning them, by holders of `sticker.stock_intake`, and may then be attached to any
  vehicle (Requirement 9A.8, VEH-29). This replaces the earlier determination that such
  stickers could never be attached.
- ***Revision 1.12:* the previous operator is not named**, in the System or in this
  repository, and no screen says which scheme a sticker belongs to (GOV-21).
- **A barcode presented against another plate is refused**, with no override.
- **No grace period** at go-live. Internally, an unattached registered barcode reads as
  recognised but not attached (Requirement 11.2).
- **A match needs an active sticker, not a declaration** (VEH-22, reversed by the owner
  on 21 October 2026, revision 1.19). A suspended, retired, disputed, or archived vehicle
  does not match. Onboarding and declaration may happen in either order; attaching needs
  `sticker.attach` (VEH-18).
- **The vehicle letter** is produced on onboarding and carries no QR code (VEH-19).

### 23.20 Payments *(revision 1.2)*

Determined 22 September 2026 (`QUESTIONS.md` PAY-01 to PAY-13).

- **Launch fee types:** the sticker fees (reattachment and new sticker), the yearly
  membership fee, and the monthly levy. Further types are added as data.
- **Settlement:** sticker fees go to the contractor's Paystack account. The membership fee
  and the levy settle to an NURTW subaccount. The NURTW bank account is entered, and can
  later be changed, from settings by the super administrator, with a password re-entry and
  a full audit trail but no second approver (Requirement 27.12).
- **The payer bears the cost.** On top of the due, the payer pays Paystack's fee and the
  contractor's fee of 0.5 per cent, capped at ₦200.
- **Launch amounts:** stickers ₦2,000 (both kinds), levy ₦7,000 per vehicle per month
  (revised from ₦5,000 by revision 1.3), and membership ₦30,000 a year (PAY-02). Every
  amount is an audited setting, and the levy is set per **route type** (PAY-14), not per
  vehicle category.
- **Provider:** Paystack. A comparison with Interswitch and Flutterwave is under way; the
  provider changes only by a PRD revision, if it shows a material saving for drivers
  (PAY-16). The processing-fee rule is unchanged (PAY-15).
- **Dues schedule:** the levy runs by calendar month, from the month after onboarding. The
  membership fee covers 12 months from payment. Nothing is owed before those dates, and
  legacy balances are not honoured (PAY-03, PAY-04).
- **Refunds and receipts:** refunds only for a failed service, a duplicate, or a
  wrong-subject payment, excluding the processing fee. A PDF receipt accompanies every
  payment (PAY-08).
- **Channels:** NURTW dues are paid by payment link or dedicated virtual account. A sticker
  fee is **always** paid by payment link. Dedicated-account money splits at Paystack straight
  to the NURTW subaccount, so the contractor never holds Union funds. Dedicated accounts are
  enabled on the Paystack business. USSD follows launch (PAY-17).
- **Dedicated-account money** pays the oldest outstanding due first; any remainder is held
  as credit.
- **Dues status** is visible internally on scan and search, and never externally.

### 23.21 Recording, owners, route type, and the registration flow *(revision 1.3)*

Determined 26 September 2026 (`QUESTIONS.md` VEH-23 to VEH-26, MIG-04, MIG-07).

- **Enumerators record; they do not declare.** `vehicle.record` adds a vehicle on record
  only. Declaring stays with the super administrator and named grantees (Requirement 9.7).
  A Field enumerator system role bundles recording with member registration (§16).
- **Owner details** are recorded on every vehicle: name and phone required, address
  optional, held as sensitive data. The driver is the member; the owner need not be
  (Requirement 9.8).
- **Route type** is required on every new vehicle: interstate, intercity, or town service.
  It is administrable master data and prices the levy (Requirement 9.9).
- **Registration flows from member to vehicle**, and a vehicle may be linked to a pending
  applicant (Requirement 9.10).
- **The legacy import** carries owner details as recorded, runs locally first, and reaches
  the shared database only after the project owner has read its reconciliation report
  (Requirement 25.4, MIG-07).

### 23.22 Declaration visibility, the letter, and the dues *(revision 1.4)*

Determined 3 October 2026 (`QUESTIONS.md` VEH-27, VEH-28, PAY-18 to PAY-20).

- **Declaration status is for declarers.** Only holders of `vehicle.declare` see whether a
  vehicle is declared, on any screen or route. Others are told, at most, that a record is not
  complete. Changing a declaration status needs `vehicle.declare` too, since the result would
  reveal it (Requirement 9A.1, VEH-28).
- **The vehicle letter may be reissued** by an officer holding `sticker.attach`, with a reason
  (Requirement 9A.6, VEH-27).
- **An early membership fee extends cover** from its end; a lapse owes one fee (PAY-18).
- **The levy stops after the month of retirement**, and **each month keeps the route type of
  its 1st** (PAY-19).
- **A member's BVN** is asked for only if a Paystack test shows Paystack requires it for a
  dedicated account. It is then passed straight to Paystack and never stored (PAY-20). The
  same holds for the member's own bank account number *(revision 1.9)*.

### 23.23 External organisations and tokens *(revision 1.5)*

Determined 3 October 2026 (`QUESTIONS.md` EXT-06, EXT-07, EXT-10, EXT-11).

- **No agreement, no approval.** An organisation is approved only with its data-sharing
  agreement's reference and signing date recorded, and no token is issued without one
  (Requirement 12.8).
- **The API administrator approves.** Holders of `api_client.manage`, the API administrator
  and the super administrator, register and approve. One officer may do both, and the
  approver is recorded (Requirement 12.9). From revision 1.9 an organisation may also apply
  for itself (below); approval is unchanged.
- **Reminders on the dashboard for now.** A token is flagged on the API access screen from 14
  days before it expires, and the administrator contacts the organisation. Emailed reminders
  follow once a mail service and the domains (GOV-08) are chosen (Requirement 12.6).
- **Rotation with a chosen overlap.** The replaced token keeps working for none, one hour, 24
  hours, or seven days, as the officer chooses at each rotation (Requirement 12.10).
- **Withdrawal** *(revision 1.9, EXT-08)*. For cause (misuse, a token suspected of leaking,
  or a breach of the agreement) the API administrator suspends at once, without notice, and
  records the reason. Access ended for no fault takes 30 days' written notice under the
  data-sharing agreement. Revocation is final: a revoked organisation returns only by being
  registered and approved again.
- **Production only** *(revision 1.9, EXT-12)*. Proposal §12.1's "approved environments, such
  as test and production" is met by production alone. No test environment is run.
- **No holder's name outside** *(revision 1.9, EXT-13)*. No disclosure profile, seeded or
  composed, may carry a member's name or photograph to an outside party.
- **Organisations apply for themselves** *(revision 1.9, EXT-20)*. An organisation may apply
  through a portal of its own; approval stays with the API administrator (Requirement 12.9),
  who first confirms the applicant by telephone or letter while the System sends no mail.
  - Portal accounts are kept apart from officers' and never hold an officer permission.
  - An approved organisation sees its own usage, and creates, rotates, and revokes its own
    tokens, shown once to it alone. Scopes, profile, and limits stay with the administrator.
  - The open form is limited per address, pending applications are capped, and an
    unapproved application expires after 30 days.

  Requirement 12.11; roadmap item 29.
- **Invitations** *(revision 1.10, EXT-21)*. The API administrator may invite a named
  organisation by a personal link, shared however the administrator chooses, that opens
  the application form addressed to it. A link is used once, expires after a period set
  in settings, and may be withdrawn with a reason. An invitation is not a confirmation:
  the application it produces is confirmed by telephone or letter and decided as any
  other, and it lifts no limit on the form. Requirement 12.11; roadmap item 33.

### 23.24 Rate limits and abuse detection *(revision 1.6)*

Determined 3 October 2026 (`QUESTIONS.md` EXT-14, EXT-15, EXT-16).

- **Counters in Postgres.** The shared store of `ARCHITECTURE.md` Decision 8.2 is the existing
  database. No new service is run.
- **Daily quotas of 1,000 and 5,000** for the approved and trusted profiles of proposal §14.2,
  whose rates and bursts are adopted at §23.12. An organisation may be given a daily quota of
  its own.
- **Detection pauses.** A pattern pauses the organisation for an hour, a number on its limit
  profile (Requirement 14.4). The detection thresholds are the launch defaults, kept for
  launch and reviewed after the pilot organisation's first month *(revision 1.9, EXT-17)*.

### 23.25 Vehicle totals *(revision 1.7)*

Determined 4 October 2026 (`QUESTIONS.md` EXT-18, EXT-19).

- **Zone or branch, rounded.** No total below a branch. Filtered totals are rounded to the
  nearest 10 (`aggregate.rounding_base`); the grand total is exact (Requirement 13.6).
- **Month, quarter, or year**, counted as at the period's end (Requirement 13.7).
- **A vehicle counts with today's status.** The System keeps no history of suspension or
  dispute that a past period could read, so a vehicle suspended now is left out of past
  periods too. Leaving it out is the disclosure-safe error.

### 23.26 Officer accounts and the second factor *(revision 1.8)*

Determined 4 October 2026 (`QUESTIONS.md` GOV-16, GOV-17, GOV-19, GOV-20).

- **Temporary passwords.** Shown once to the administrator, changed at first sign-in
  (Requirement 17.3).
- **A second factor for privileged permissions** (Requirement 17.1). Turned on at go-live,
  as a gate: once the production API holds its key and every administrator has enrolled,
  and before officers begin real work. Go-live is not signed off while it is off (GOV-18,
  answered 5 October 2026).
- **Nobody gives what they do not hold, and nobody changes their own access.** A role or a
  permission is given only within a scope where the giver holds all of it.
- **Composed roles at launch.** A role the Union composes may never hold `vehicle.declare`
  or `payment.manage_settlement`. The roles of §16 cannot be changed.
- **No database lock on audit events yet.** The application never changes or deletes one.

### 23.27 Go-live *(revision 1.9)*

Determined 5 October 2026 (`QUESTIONS.md` GOV-11, partly answered; GOV-18).

- **No parallel running.** The System is authoritative from the day of go-live. The previous
  system is kept read-only for reference for a while, and nothing new is entered there.
- **The date is fixed once these gates are met:** roadmap item 15 done; the real branches
  (ORG-05); the card artwork and the signing officers' signatures (CARD-05, CARD-07); the
  second-factor requirement on (GOV-18, §23.26); and the domains (GOV-08). The date then
  becomes the `dues.go_live_date` setting (Requirement 27.13).
- *Revision 1.17* (GOV-11, 18 October 2026): **the go-live date is 19 October 2026**, set
  by the project owner for onboarding to begin. Item 15, CARD-05, CARD-07, GOV-18, and
  GOV-08 were still open on that day; the owner set the date regardless.

---

## 24. Canonical field names

The field-name catalogue in the proposal at §24 is adopted verbatim as the System's shared
vocabulary. Implementations must not introduce parallel names for the same concept.

*Revision 1.3* adds the following. The proposal's catalogue has no names for these
concepts, so they extend it rather than run parallel to it:

```text
vehicle.route_type_id
route_type.code
route_type.label
vehicle_owner.vehicle_id
vehicle_owner.owner_name
vehicle_owner.owner_phone
vehicle_owner.owner_address
fee_type_price.fee_type_id
fee_type_price.route_type_id
fee_type_price.amount_kobo
```

---

## 25. Legacy data

A production export of the Union's existing system is held in `data/`, outside version
control. Its contents, volumes, enumerations, and known quality defects are catalogued in
`CLAUDE.md`.

**Requirement 25.1.** Members, vehicles, drivers, and sticker requests are migrated.
Wallets, transactions, and company charges are not, per §2.2.

**Requirement 25.2.** The export contains member personal data and password hashes. It
must not enter version control, nor be reproduced in documentation, plans, commit
messages, or test fixtures.

**Requirement 25.3.** Approximately 67 per cent of vehicle records carry no local
government area. The migration must record this deficiency explicitly rather than infer a
value.

**Requirement 25.4 — legacy owners** *(revision 1.3, `QUESTIONS.md` MIG-04, VEH-25)*. Each
driver becomes a member. Each vehicle's owner, from `owner_jsonb`, becomes that vehicle's
owner details, copied exactly as recorded. No member record is created for an owner, and
no owner is matched to a member by name. A missing owner name or phone is left blank and
listed in the reconciliation report; the required-field rule of Requirement 9.8 applies to
vehicles recorded through the System, not to the historical record.

---

## 26. Identifier and anti-forgery specification

Determined 9 September 2026, pursuant to §23.6.

### 26.1 Human-readable identifier

Membership numbers, card numbers, and sticker identifiers are opaque and non-sequential,
rendered in a grouped, unambiguous alphabet excluding characters liable to be confused in
handwriting or speech. They convey no branch, no sequence, and no issuance date, so that a
member transferring between branches retains their identifier and no observer may infer the
size of the register.

### 26.2 QR payload and signature

A sticker QR encodes the identifier together with a truncated HMAC over that identifier,
computed with a server-held secret. The payload carries a key identifier so that the secret
may be rotated without invalidating stickers already issued.

**Requirement 26.1.** A verifier must reject a payload whose signature does not validate
**before** any database access occurs. An invalid signature is not a database miss; it is a
forgery attempt and is recorded as such.

**Requirement 26.2.** The signing secret is held only by the issuing and verification
services. It is never present in the web application, in a QR payload, in client-delivered
code, or in any log.

### 26.3 What signing does and does not achieve

This distinction must be understood by anyone working on this area, and must be reflected
in how the Union describes the System.

| Attack | Mitigated by |
|---|---|
| Fabricating a new, never-issued sticker code | **Signature.** The secret is required to mint a valid payload. |
| Copying a genuine sticker onto another vehicle | **Not the signature.** A copied payload is a valid payload. Defeated by plate-to-QR binding and combined verification (§12.3), and by a destructible physical substrate. |
| Continuing to use a sticker reported lost or cancelled | **Status lifecycle.** Verification consults sticker status; a signature alone is never sufficient for a positive result. |

**Requirement 26.3.** A valid signature is necessary but never sufficient. Every positive
verification additionally requires an active record of good status.

**Requirement 26.4 — satisfied.** Stickers are produced on a destructible or tamper-evident
substrate, so that removal from one vehicle destroys the article. The owner confirmed on
9 September 2026 that this is already in place.

This control is load-bearing and must not be relaxed without a corresponding revision here.
No software control can prevent the physical transfer of an intact sticker; the substrate
is the only defence against a genuine, validly signed sticker being moved between vehicles,
and it operates alongside plate-to-QR binding rather than in place of it.

### 26.4 Legacy identifiers — determined, with recorded risk

> **Superseded in part by revision 1.2 (§9A, §23.19).** A legacy barcode no longer resolves
> merely because it exists. It is imported unattached and resolves only once it has been
> reattached, under the controls of Requirement 9A.4. The paragraph below now describes an
> **attached** legacy sticker. The statement that "nothing presently in the field ceases to
> work" no longer holds: an unattached legacy sticker produces no positive result from
> go-live.
>
> **Revised again by revision 1.12 (Requirement 9A.8).** Printed stickers the register never
> recorded may be taken into stock by scanning them. Mitigation 4 below is restated for it.

**Determination (§23, additional).** The 2,408 barcodes already issued under the previous
system **resolve as fully equivalent** to signed identifiers. Nothing presently in the field
ceases to work, and officers encounter no difference in behaviour.

**Recorded risk.** The legacy barcode is a millisecond epoch timestamp. Issuance clusters
into seven months between July 2024 and September 2026, and the scheme is therefore
deducible from inspection of a single genuine sticker. It carries no authenticity proof and
cannot be distinguished from a fabricated value of the same shape.

The owner was advised of this and determined that continuity in the field outweighs the
residual risk. The determination stands. The following mitigations apply to legacy
identifiers notwithstanding, as they arise from controls required elsewhere:

1. Plate-to-QR binding and combined verification detect a legacy sticker presented against
   a vehicle other than the one it was issued for.
2. The sticker status lifecycle allows a legacy sticker reported lost or cancelled to be
   failed.
3. Verifications against legacy identifiers are distinguishable in the audit trail, so that
   the Union may quantify exposure and revisit this determination on evidence.
4. *(Revision 1.2.)* A legacy barcode can be attached only if it is on the imported
   register, only to the plate the register records for it, only once, and only against an
   unused, confirmed payment. A fabricated timestamp is not on the register. A barcode
   copied from another vehicle fails the plate check, or is already attached. No import
   adds a barcode to the register (VEH-21).
5. *(Revision 1.12.)* A barcode may also be held by being taken into stock (Requirement
   9A.8). A scan proves nothing about the article, so for stock the mitigation is who may
   add it: a permission in no role, held by the super administrator and by officers named
   by express grant, with every addition audited. A fabricated timestamp still fails unless
   one of those officers adds it.

**Requirement 26.5.** Newly issued stickers use signed identifiers exclusively. The legacy
scheme is a read path for existing articles and must never be used to mint a new one.
Taking a printed sticker into stock (Requirement 9A.8) records an article that already
exists. It mints nothing: the System never produces a legacy barcode.

---

## 27. Payments *(revision 1.2)*

Determined 22 September 2026; see §23.20 and `QUESTIONS.md` PAY-01 to PAY-13. This section
exists because §2.3 was invoked. The System collects payments; it is still not a
vehicle-registration authority, and a payment certifies nothing beyond itself.

**Requirement 27.1 — fee types are data.** A fee type carries:

- an immutable code and an editable label
- an amount, which may vary by **route type** (revision 1.3, PAY-14; previously "by vehicle
  category"). A route type with no amount of its own is charged the fee type's default
  amount.
- a recurrence: one-off, monthly, or yearly
- what it is charged against: a member or a vehicle
- its settlement: to the contractor alone, or split with the NURTW subaccount
- whether it is active

Creating, pricing, or retiring a fee type needs no deployment. The launch types are:

| Code | Recurrence | Charged against | Settlement | Channels |
|---|---|---|---|---|
| `STICKER_REATTACHMENT` | one-off | vehicle | contractor | payment link only |
| `STICKER_NEW` | one-off | vehicle | contractor | payment link only |
| `MEMBERSHIP` | yearly | member | split | link or dedicated account |
| `LEVY` | monthly | vehicle (PAY-03) | split, amount per route type | link or dedicated account |

The two sticker fees are separate types that start at the same placeholder amount. Whether a
vehicle receiving a new sticker pays the same as one having its sticker reattached
(VEH-20) is therefore a settings change, not a development task. A sticker from stock is
paid for as a new sticker (Requirement 9A.4, *revision 1.12*).

**Requirement 27.2 — amounts are settings.** Every amount, and every parameter of
Requirement 27.3, is runtime configuration, and every change is audited with a mandatory
reason. The launch amounts are set by the owner (PAY-02) and are not placeholders:

| Fee type | Launch amount |
|---|---|
| `STICKER_REATTACHMENT` | ₦2,000 |
| `STICKER_NEW` | ₦2,000 |
| `LEVY` | ₦7,000 per vehicle per month for each route type (interstate, intercity, town service), until different amounts are set. Revised from ₦5,000 by revision 1.3. |
| `MEMBERSHIP` | ₦30,000 per year |

*Revision 1.17* (VEH-37): an amount may be **nothing**, which makes the fee free: no
payment is started for it, and a sticker it pays for is attached without one. Both sticker
fees are set to nothing from 18 October 2026, until the Union sets an amount again.

A fee type created later may be marked as a **placeholder**, and in live mode the System
refuses to charge against a placeholder amount. Test mode is unaffected. Money is held as
integer kobo, never as a float.

**Requirement 27.3 — the processing fee.** The payer pays the due plus a processing fee,
shown as its own line, and the due is credited in full. For a due *d*:

- contractor fee *c* = min(0.5% of *d*, ₦200)
- total *T* = the smallest whole naira for which *T* − *P(T)* ≥ *d* + *c*
- *P(T)* is Paystack's fee for the channel. For local checkout it is 1.5% of *T* plus ₦100,
  with the ₦100 waived where *T* is below ₦2,500, capped at ₦2,000.

Rounding *T* up is deliberate: it never leaves the contractor short. The rule must reproduce
the owner's six worked figures at `QUESTIONS.md` PAY-10 exactly. It is an acceptance test,
not an illustration.

**Requirement 27.4 — splitting.** A split fee type is initialised with the NURTW subaccount,
a `transaction_charge` of *T* − *d*, and the main account bearing Paystack's fee. NURTW
therefore settles exactly *d*, and the contractor receives *c* plus the rounding. A
contractor-only fee type is initialised without a subaccount.

**Requirement 27.5 — confirmation.** A payment is confirmed only when both of the following
hold. It is never confirmed on a redirect, a client callback, or anyone's word. Processing is
idempotent by reference, so a replayed webhook changes nothing.

- a Paystack webhook arrives whose HMAC-SHA512 signature validates against the raw body
- server-side verification of the transaction matches the reference, the amount, and the
  currency the System asked for

**Requirement 27.6 — loss detection.** For each payment, Paystack's actual fee from the
verified transaction is recorded against the expected fee. Any payment where the contractor
netted less than *c* is flagged in a report. Paystack charges international cards at a higher
rate, so the Paystack business either has international payments disabled, or carries a
channel rate that covers them.

**Requirement 27.7 — channels** (PAY-06, PAY-11). A sticker fee is **always** paid by
payment link. NURTW dues may be paid by payment link or by dedicated virtual account.

A member's dedicated account is assigned with the NURTW subaccount, so its money splits at
Paystack and settles straight to NURTW. The contractor never holds Union funds. Because the
payer chooses the amount, Paystack applies the subaccount's **fixed percentage** to
dedicated-account payments rather than Requirements 27.3–27.4. That percentage is a setting,
chosen as Paystack's dedicated-account fee rate plus 0.5 per cent *(revision 1.9, PAY-11)*.
The ₦200 cap and the fee-on-top cannot apply to a transfer the payer initiates. The System
therefore:

- shows the member the exact amount to send to cover a due
- credits whatever arrives, net of Paystack's fee and the contractor's percentage
- allocates it to the **oldest outstanding due first**, holding any remainder as credit
  against the next due to fall (PAY-12). The order is a setting.

Creating the Paystack customer behind a dedicated account sends Paystack only the fields it
requires.

**Requirement 27.8 — dues status is internal.** Whether a member's or vehicle's dues are
paid, owed, or in arrears is shown on internal scan and search results, beside the
verification result rather than in place of it. It appears in no external API response, on
no public page, and in no disclosure profile. Dues do not block card renewal; the officer
issuing a card sees the member's dues status instead (PAY-05).

*Revision 1.9 (PAY-21):* payment is offered wherever a vehicle is checked, and the status
rule above is unchanged.

- **On an internal check**, beside what is owed, an officer can create the Paystack link
  (shown as a QR code to scan and as a link) and see the member's dedicated account and the
  amount to send.
- **For the public, a personal pay link** for each vehicle and each member: unguessable,
  with a QR code, sent by an officer and replaceable. It opens a payment page that offers
  published amounts only and never says what is owed or paid.
- **On the public sticker page (§23.13)**, once it is built, every result that names a
  vehicle carries the same "Pay NURTW dues" button, whether or not anything is owed.

*Revision 1.18 (PAY-22):* a member is told, by SMS to their own registered number, what
they still owe when a payment of theirs is credited (Requirement 27.14). That is the member
learning their own dues, not a disclosure: it reaches no external response, public page, or
disclosure profile.

The payment route is a separate public route in the payments module. The verification path
stays read-only. Roadmap item 31.

**Requirement 27.9 — the ledger is append-only.** Payments and dues are never edited or
deleted. A correction or refund is a reversing entry (§4.8). Whether a due is paid derives
from the ledger, not from a flag that could be overwritten.

**Requirement 27.10 — secrets and card data.** The Paystack secret key is held only by the
API, from its environment. It never appears in the web application, a log, an error message,
or a URL. Card details never reach the System; only Paystack references are stored.

**Requirement 27.11 — audit.** Creating, confirming, failing, or refunding a payment, and
every change to a fee type, an amount, or the settlement account, emits an audit event with
before and after values.

**Requirement 27.12 — the NURTW settlement account** (PAY-07). The NURTW bank account is
entered from settings, not from configuration files, and can be changed at any time after
it is first set.

- The bank is chosen from Paystack's bank list. The account number is resolved through
  Paystack, and the account name is shown for confirmation before anything is saved.
- The first save creates the Paystack subaccount. Every later save **updates that same
  subaccount in place**, so existing dedicated accounts and outstanding payment links keep
  settling to NURTW without being reissued. Paystack pays out on its own schedule, so money
  collected but not yet paid out may settle to the new account.
- **Changing this account redirects all of the Union's dues.** It is the most valuable
  single action in the System to an attacker. It therefore requires its own permission,
  held by the super administrator alone unless expressly granted, and the user must re-enter
  their password. **No second approver is required** (PAY-13). The control is the audit
  trail, which must be complete:
  - every change is audited with its actor, time, IP address, request id, and a **mandatory
    reason**
  - before and after values give the bank, the account number, the resolved account name,
    and the subaccount code
  - failed attempts are audited too: a wrong password, a refused permission, or an account
    Paystack rejects
  - every previous account is kept in an append-only history, shown on the settings page
    itself, so a change cannot happen unseen

**Requirement 27.13 — the dues schedule** (PAY-03, PAY-04).

- **The levy** falls due per vehicle on the 1st of each calendar month, starting with the
  month after the vehicle is onboarded, with no proration.
- **The membership fee** covers the member for 12 months from the date it is paid. It first
  falls due on registration (revision 1.20; formerly approval), or on the go-live date for a
  member migrated before it.
- Nothing is owed for any earlier period. Legacy balances are neither honoured nor
  migrated. Unpaid dues accumulate from the start dates onwards.
- *Revision 1.4* (PAY-18). **A membership fee paid while cover is running adds 12 months to
  the end of it.** After a lapse, one fee is owed, and its year starts on the day it is paid.
- *Revision 1.4* (PAY-19). **The levy stops after the month a vehicle is retired in**, and
  **each month is priced at the route type the vehicle had on its 1st**.

**Requirement 27.14 — refunds and receipts** (PAY-08).

- **Refunds** cover only a failed service, a duplicate payment, or a payment against the
  wrong member or vehicle.
  - They require a `payment.refund` permission, held by the super administrator alone
    unless granted, and a mandatory reason.
  - They are made through Paystack's refund API and recorded as a reversing ledger entry.
  - The due is refunded; the processing fee is not.
- **Receipts** are issued for every confirmed payment as a downloadable PDF. Each shows:
  - a receipt number, the payer, and what was paid (the due and its period)
  - the due, the processing fee, and the total
  - the Paystack reference and the date

  Paystack's email receipt goes to the payer where an email address is held.
- **SMS confirmations** *(revision 1.18, PAY-22, GOV-22)*. Each payment credited to a member
  (a membership fee or a levy paid by link, or money into their dedicated account) is
  confirmed to the member's registered number: the amount paid and what is still owed.
  "No message, not paid."
  - Sent through Termii, under the sender name "NURTW", paid for by the Union. English
    first; another language only in words the Union writes.
  - Off until an administrator switches messages on. While off, a confirmation is recorded
    as not sent, and is never sent later.
  - Queued in the same transaction as the credit, retried while the provider is
    unavailable, and its delivery recorded. An officer sees what was sent to a member and
    can send a confirmation again.
  - The words are settings, versioned, changed with a reason. A message carries only the
    amount, the membership number, the date, and what is owed: never a NIN, an address, a
    whole telephone number, a next of kin or guarantor, a chassis number, or a link.

Nothing in §27 remains open.
