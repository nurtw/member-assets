/**
 * Adding vehicles from outside (item 77, `QUESTIONS.md` EXT-23, PRD
 * Requirement 12.12): the bodies and answers of the `/onboarding` routes, for
 * an organisation holding the scope `vehicle:onboard`.
 *
 * Names are snake_case, as the rest of the external API's are. The rules are
 * the officers' own: each value is validated by the schema the registration and
 * vehicle forms use, so the two cannot come to accept different things.
 */

import { tryNormalizePlateNumber, type ProjectedVerification } from '@nurtw/domain';
import { z } from 'zod';

import {
  applicantSchema,
  guarantorSchema,
  nextOfKinSchema,
} from './membership.js';
import { vehicleOwnerSchema } from './vehicle.js';

const uuid = z.uuid('A valid identifier is required.');

const plateNumber = z
  .string()
  .trim()
  .max(20, 'A plate number may not exceed 20 characters.')
  .refine(
    (value) => tryNormalizePlateNumber(value).ok,
    'Enter a plate number of 3 to 16 letters and digits.',
  );

/** A category's or route type's code, as `GET /onboarding/options` names it. */
const code = z.string().trim().min(1).max(60);

const shortText = z.string().trim().max(120).optional();

export const externalOnboardingSearchSchema = z.object({
  plate_number: plateNumber,
});

export type ExternalOnboardingSearchInput = z.infer<
  typeof externalOnboardingSearchSchema
>;

/**
 * A vehicle and its driver, in one body. Only the plate is required of the
 * vehicle (VEH-38). The driver's details are those the owner listed for EXT-23:
 * name, address, telephone, state of origin, and a next of kin; the NIN and a
 * guarantor are optional. No photograph or signature is taken from outside.
 */
export const externalOnboardingVehicleSchema = z.object({
  unit_id: uuid,
  vehicle: z.object({
    plate_number: plateNumber,
    vehicle_category: code.optional(),
    route_type: code.optional(),
    make: shortText,
    model: shortText,
    color: shortText,
    chassis_number: z.string().trim().min(1).max(120).optional(),
  }),
  owner: vehicleOwnerSchema.optional(),
  driver: z.object({
    surname: applicantSchema.shape.surname,
    first_name: applicantSchema.shape.firstName,
    middle_name: applicantSchema.shape.middleName,
    residential_address: applicantSchema.shape.residentialAddress,
    town_city: applicantSchema.shape.townCity,
    state_of_origin: z.string().trim().min(2).max(60),
    phone: applicantSchema.shape.phone,
    nin: applicantSchema.shape.nin,
  }),
  next_of_kin: z.object({
    full_name: nextOfKinSchema.shape.fullName,
    phone: nextOfKinSchema.shape.phone,
    address: nextOfKinSchema.shape.address,
  }),
  guarantor: z
    .object({
      full_name: guarantorSchema.shape.fullName,
      phone: guarantorSchema.shape.phone,
      address: guarantorSchema.shape.address,
    })
    .optional(),
});

export type ExternalOnboardingVehicleInput = z.infer<
  typeof externalOnboardingVehicleSchema
>;

/** What an addition names things by. No member and no vehicle is in it. */
export interface OnboardingOptionsResponse {
  request_id: string;
  units: { unit_id: string; name: string; branch: string; zone: string | null }[];
  vehicle_categories: { code: string; label: string }[];
  route_types: { code: string; label: string }[];
}

/**
 * Whether the plate is on the register at all, by the rule that refuses a
 * duplicate. On `ON_REGISTER`, the fields the disclosure profile permits.
 * Nothing says whether the vehicle is declared (Requirement 12.7).
 */
export interface OnboardingSearchResponse extends ProjectedVerification {
  request_id: string;
  result: 'ON_REGISTER' | 'NOT_ON_REGISTER';
  searched_at: string;
}

/**
 * What an addition answers. It does not say whether the driver was registered
 * or was already a member, and says nothing of declaring.
 */
export interface OnboardingAddedResponse {
  request_id: string;
  result: 'ADDED';
  plate_number: string;
  organizational_unit: string;
  added_at: string;
}
