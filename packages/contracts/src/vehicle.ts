/**
 * Vehicle declaration (PRD §9).
 *
 * `plateNumberDisplay` is the only plate field ever accepted from a caller —
 * `plateNumberNormalized` is derived server-side by `@nurtw/domain`'s
 * `normalizePlateNumber`, never supplied directly, so there is exactly one
 * place that can produce it and admitting a second would defeat the
 * uniqueness constraint it exists to enforce (PRD Requirement 9.1).
 *
 * `chassisVinRestricted` is present on the detail response type but is
 * projected out server-side for a caller without `vehicle.read_restricted`
 * (PRD Requirement 9.4) — the type says "may be absent", the service decides
 * when.
 */

import { isNigerianPhone, normalizeNigerianPhone } from '@nurtw/domain';
import { z } from 'zod';

import type { VehicleOnboarding } from './sticker.js';

const uuid = z.uuid('A valid identifier is required.');

const optionalShortText = z.string().trim().max(120).optional();

const plateNumberDisplay = z
  .string()
  .trim()
  .min(1, 'A plate number is required.')
  .max(20, 'A plate number may not exceed 20 characters.');

/** Normalised to `+234XXXXXXXXXX`, the same rule as a member's phone (`membership.ts`). */
const phone = z
  .string()
  .trim()
  .refine(isNigerianPhone, 'A valid Nigerian telephone number is required.')
  .transform(normalizeNigerianPhone);

/**
 * The chassis number, or VIN (PRD Requirement 9.4; `QUESTIONS.md` VEH-34, which
 * revision 1.20 supersedes: VEH-38). **Optional**: only the plate is required to
 * take a vehicle on. When one is given, it is not blank. No format is checked,
 * because the Union gave none, and an amendment sets a chassis number and
 * never blanks one.
 *
 * It is still restricted: it is in no list, no verification, no log, and no
 * audit event.
 */
const chassisNumber = z
  .string()
  .trim()
  .min(1, 'A chassis number may not be blank.')
  .max(120, 'A chassis number may not exceed 120 characters.');

/**
 * The vehicle's owner (PRD Requirement 9.8, `QUESTIONS.md` VEH-25, relaxed by
 * VEH-38). Not necessarily a member — the driver is the member. **Every part is
 * optional**, and an owner left out is simply not recorded; what is given
 * is stored, and what is not is left as it was. Sensitive under Requirement
 * 7.1: stored apart from the vehicle and never reachable through verification.
 */
export const vehicleOwnerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .max(120, "The owner's name may not exceed 120 characters.")
      .optional(),
    phone: phone.optional(),
    address: z.string().trim().max(400).optional(),
  })
  .transform((owner) => ({
    ...(owner.name ? { name: owner.name } : {}),
    ...(owner.phone ? { phone: owner.phone } : {}),
    ...(owner.address ? { address: owner.address } : {}),
  }));

export type VehicleOwnerInput = z.infer<typeof vehicleOwnerSchema>;

/**
 * The fields a vehicle is recorded or declared with, shared by both routes.
 *
 * `organisationId` names the branch or unit the vehicle is scoped to — never a
 * council or zone, which carry no vehicles directly. The service resolves
 * whether it names a branch or a unit and stores both `Vehicle.branchId` and
 * `Vehicle.unitId` accordingly, mirroring how a membership application
 * resolves a single `organisationId` into the record it actually needs
 * (`membership.ts`).
 *
 * **Only the plate is required** (PRD revision 1.20, `QUESTIONS.md` VEH-38, which
 * supersedes the route type, owner, and chassis requirements of revisions 1.3 and
 * 1.15). With no `organisationId`, the vehicle goes to the recording officer's
 * own branch or unit, which the service finds, and refuses when it cannot.
 */
const vehicleFields = {
  plateNumberDisplay,
  organisationId: uuid.optional(),
  routeTypeId: uuid.optional(),
  vehicleCategoryId: uuid.optional(),
  make: optionalShortText,
  model: optionalShortText,
  color: optionalShortText,
  /** PRD Requirement 9.4 — restricted, and optional since revision 1.20. */
  chassisVinRestricted: chassisNumber.optional(),
  /**
   * PRD §23.8 — a member may hold any number of vehicles, without limit.
   * Optional: PRD §9 associates a vehicle with "a member or transport
   * unit", either being sufficient. Revision 1.3 (Requirement 9.10): may name
   * an applicant whose application is still pending.
   */
  declaredByMemberId: uuid.optional(),
  owner: vehicleOwnerSchema.optional(),
  /** Internal operational note — PRD §9.1, never exposed through verification. */
  notes: z.string().trim().max(1000).optional(),
};

/**
 * Declares a vehicle under a branch or unit (`vehicle.declare`, PRD §9.5).
 *
 * If a vehicle with this plate is already ON RECORD, that same record is
 * declared rather than a second one created (Decision 6.5), and the fields
 * supplied here update it.
 */
export const declareVehicleSchema = z.object(vehicleFields);

export type DeclareVehicleInput = z.infer<typeof declareVehicleSchema>;

/**
 * Records a vehicle ON RECORD (`vehicle.record`, PRD Requirement 9.7,
 * revision 1.3). The same fields as a declaration; the difference is entirely
 * in what the service does with them — nothing here is a declaration.
 */
export const recordVehicleSchema = z.object(vehicleFields);

export type RecordVehicleInput = z.infer<typeof recordVehicleSchema>;

/**
 * Declares a vehicle already on record, from its own page
 * (`POST /vehicles/:id/declare`, Decision 6.6).
 *
 * Everything is optional (VEH-38): a vehicle is declared on its plate alone, and
 * what is given here only fills in the record. `organisationId`, when given,
 * moves the record as it is declared, checked at both ends.
 */
export const declareRecordedVehicleSchema = z.object({
  organisationId: uuid.optional(),
  routeTypeId: uuid.optional(),
  declaredByMemberId: uuid.optional(),
  owner: vehicleOwnerSchema.optional(),
  chassisVinRestricted: chassisNumber.optional(),
});

export type DeclareRecordedVehicleInput = z.infer<
  typeof declareRecordedVehicleSchema
>;

/** The most vehicles one bulk declaration takes (item 63). The screen sends larger selections in chunks. */
export const BULK_DECLARE_LIMIT = 50;

/**
 * Declares several vehicles as they are, from the ticks in the vehicle list
 * (`POST /vehicles/declare-many`, item 63, `QUESTIONS.md` VEH-38). Nothing is
 * supplied but the ids: a vehicle is declared on its plate alone. A repeated id
 * counts once.
 */
export const declareManyVehiclesSchema = z.object({
  vehicleIds: z
    .array(uuid)
    .min(1)
    .max(BULK_DECLARE_LIMIT)
    .transform((ids) => [...new Set(ids)]),
});

export type DeclareManyVehiclesInput = z.infer<typeof declareManyVehiclesSchema>;

/**
 * Why a vehicle was not declared in a bulk declaration. `NOT_FOUND` is a vehicle
 * that does not exist and one outside the caller's scope alike, so an identifier
 * cannot be probed.
 */
export const BULK_SKIP_REASONS = [
  'ALREADY_DECLARED',
  'LEFT_REGISTER',
  'PLATE_ACTIVE_ELSEWHERE',
  'NOT_FOUND',
  'FAILED',
] as const;

export type BulkSkipReason = (typeof BULK_SKIP_REASONS)[number];

export interface DeclareManyVehiclesResult {
  declared: number;
  /** `plate` is null for `NOT_FOUND`: nothing is said about a vehicle the caller may not see. */
  skipped: { id: string; plate: string | null; reason: BulkSkipReason }[];
}

/**
 * Amends a declaration's record-keeping fields, and optionally moves it to a
 * different branch or unit. Never changes `status` — see
 * `setDeclarationStatusSchema`, which requires a reason and is a distinct,
 * separately-audited act.
 */
export const updateVehicleSchema = z
  .object({
    plateNumberDisplay: plateNumberDisplay.optional(),
    organisationId: uuid.optional(),
    /** Set, not cleared: a vehicle that has a route type keeps one (Requirement 9.9). */
    routeTypeId: uuid.optional(),
    vehicleCategoryId: uuid.nullable().optional(),
    make: optionalShortText,
    model: optionalShortText,
    color: optionalShortText,
    /** Set, not cleared: a vehicle that has a chassis number keeps one. */
    chassisVinRestricted: chassisNumber.optional(),
    /**
     * Attaches, changes, or clears (`null`) the member this vehicle is
     * declared under — the route a migrated record (PRD §9.5's provenance
     * exception, item 09) is reconciled against its owner through, and how
     * any declaration's operator can be corrected later without a new
     * declaration.
     */
    declaredByMemberId: uuid.nullable().optional(),
    /**
     * Sets the owner details that are given and leaves the others as they were,
     * so a correction never blanks a field. This is also how a legacy record's
     * gaps are filled in.
     */
    owner: vehicleOwnerSchema.optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be supplied.',
  });

export type UpdateVehicleInput = z.infer<typeof updateVehicleSchema>;

/**
 * Every status a caller may reach through the general status route, gated by
 * `vehicle.suspend`. `PENDING` is absent — nothing creates one (see
 * `packages/domain/src/vehicle/status.ts`). `DISPUTED` is absent because
 * only `declare()` produces one, from a plate conflict, never a direct
 * status write. `ARCHIVED` is absent too: the only path into it is
 * dismissing a dispute, a separate, more narrowly permissioned route — see
 * `dismissDisputeSchema` — matching how this codebase splits a route
 * whenever "which permission applies" depends on the transition rather than
 * the resource (`card.issue` vs `card.approve` is the precedent).
 */
export const SETTABLE_DECLARATION_STATUSES = [
  'ACTIVE',
  'SUSPENDED',
  'RETIRED',
] as const;

/**
 * Moves a declaration among `ACTIVE`, `SUSPENDED`, and `RETIRED`. A reason is
 * always required — unlike membership's status change, every transition here
 * (including reactivation) is worth a recorded justification, since a
 * vehicle's declaration status is what a verification enquiry answers
 * against.
 */
export const setDeclarationStatusSchema = z.object({
  status: z.enum(SETTABLE_DECLARATION_STATUSES),
  reason: z.string().trim().min(4, 'A reason is required.').max(1000),
});

export type SetDeclarationStatusInput = z.infer<
  typeof setDeclarationStatusSchema
>;

/**
 * Dismisses a disputed declaration (`DISPUTED -> ARCHIVED`), gated by
 * `vehicle.resolve_dispute`. No `status` field: dismissal is the only
 * outcome this item builds — *upholding* a disputed claim would require
 * demoting whichever record currently holds `ACTIVE` for that plate, a
 * policy call QUESTIONS.md VEH-07 leaves open.
 */
export const dismissDisputeSchema = z.object({
  reason: z.string().trim().min(4, 'A reason is required.').max(1000),
});

export type DismissDisputeInput = z.infer<typeof dismissDisputeSchema>;

/**
 * Undeclares a declared vehicle (`vehicle.declare`, item 60, VEH-39). It stops
 * counting in the external total and changes nothing else. A reason is always
 * asked, as for every other change of a vehicle's standing.
 */
export const undeclareVehicleSchema = z.object({
  reason: z.string().trim().min(4, 'A reason is required.').max(1000),
});

export type UndeclareVehicleInput = z.infer<typeof undeclareVehicleSchema>;

/**
 * Links a member as the driver of a vehicle that has none (`vehicle.record`,
 * item 70, VEH-46). An act of its own: it spends none of item 62's one edit,
 * and never replaces a driver already linked.
 */
export const linkDriverSchema = z.object({
  memberId: z.uuid('A member is named by its id.'),
});

export type LinkDriverInput = z.infer<typeof linkDriverSchema>;

/**
 * Checks a plate before a vehicle is added (`vehicle.record`, item 69, VEH-45).
 * Sent as a body, so the plate stays out of URLs and access logs.
 */
export const plateCheckSchema = z.object({ plateNumberDisplay });

export type PlateCheckInput = z.infer<typeof plateCheckSchema>;

/**
 * What a plate check says. A plate on record is `linkable` only where the
 * caller may record vehicles over it and no driver is linked; even then it
 * names the vehicle and nothing about who drives or owns it, or its status.
 */
export type PlateCheckResult =
  | { onRecord: false }
  | {
      onRecord: true;
      linkable: { id: string; plateNumberDisplay: string } | null;
      /**
       * Item 73 (VEH-48): an imported vehicle the caller may complete, wherever
       * it sits. The screen opens it filled in from `GET /vehicles/:id`. Still
       * names nothing about it here.
       */
      imported: { id: string; plateNumberDisplay: string } | null;
    };

// --- Responses ---------------------------------------------------------------

/**
 * A declaration in a list. No `chassisVinRestricted` at all — the list
 * response type carries no field for it, so a route cannot leak it by
 * forgetting to strip one (PRD Requirement 9.4).
 */
export interface VehicleSummary {
  id: string;
  plateNumberDisplay: string;
  /**
   * The declaration status. **Present only for a caller holding
   * `vehicle.declare` over this vehicle** (`QUESTIONS.md` VEH-28); absent
   * for everyone else, never blanked or guessed.
   */
  status?: string;
  /**
   * `null` for an `ON_RECORD` vehicle — never declared (revision 1.2,
   * Decision 6.5). Present only when `status` is.
   */
  declaredAt?: string | null;
  isLegacyImport: boolean;
  vehicleCategory: { id: string; code: string; label: string } | null;
  /** `null` only for a legacy record not yet given one (Requirement 9.9). */
  routeType: { id: string; code: string; label: string } | null;
  organisation: { id: string; name: string; level: string };
  declaredByMember: { id: string; surname: string; firstName: string } | null;
}

/**
 * Owner details as stored. Every field nullable because a legacy record
 * carries whatever the export held (Requirement 25.4). Detail response only —
 * never in a list, never on a verification path (Decision 10.1.1).
 */
export interface VehicleOwnerDetail {
  name: string | null;
  phone: string | null;
  address: string | null;
}

/**
 * The full record. `chassisVinRestricted` is `undefined` when the caller
 * lacks `vehicle.read_restricted` — present in the type, decided by the
 * service, never guessed at by a consumer.
 */
export interface VehicleDetail extends VehicleSummary {
  make: string | null;
  model: string | null;
  color: string | null;
  notes: string | null;
  chassisVinRestricted?: string | null;
  /**
   * Whether the record holds a chassis number, without saying what it is
   * (revision 1.15). An officer who may not read the number can still be told
   * that a legacy vehicle lacks one, and must be given it to be declared.
   */
  chassisRecorded: boolean;
  /**
   * What the caller may do about amending this vehicle (item 62, VEH-40):
   * `ANYTIME`, `ONCE` (one edit of an imported vehicle, not yet used), or `NONE`.
   * `via` is the route that takes it: `UPDATE` for a holder of `vehicle.update`,
   * `RECORD` for a field enumerator.
   */
  edit: { right: 'ANYTIME' | 'ONCE' | 'NONE'; via: 'UPDATE' | 'RECORD' };
  /**
   * Item 73 (VEH-48 (3)): the units the one edit may give this imported vehicle,
   * the active units of its own branch. Present only while it has no unit and
   * the caller's edit is `ONCE`. Read from the vehicle, so an officer from
   * another branch is offered them without reading that branch's tree.
   */
  unitChoices?: { id: string; name: string }[];
  /**
   * What the caller may do about the linked member (item 70, VEH-46): `CHANGE`
   * through the amendment form, `LINK` a driver where none is linked through
   * `POST /vehicles/:id/driver`, or `NONE`.
   */
  driverLink: 'CHANGE' | 'LINK' | 'NONE';
  /** `null` when no owner has been recorded (possible only on a legacy record). */
  owner: VehicleOwnerDetail | null;
  /**
   * `null` until a sticker has been attached (Requirement 9A.1). On record,
   * onboarded, and declared are read from three different places — `status`
   * holds only the first and last (Decision 6.5).
   */
  onboarding: VehicleOnboarding | null;
}
