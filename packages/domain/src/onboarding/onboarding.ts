/**
 * Adding vehicles from outside (item 77, `QUESTIONS.md` EXT-23, PRD
 * Requirement 12.12). The two rules that decide what an organisation is told
 * and who its driver is.
 */

import type { ExternalVerificationField } from '../verification/projection.js';

/**
 * What the register search may carry before the disclosure profile narrows it.
 * `driver_name` is the owner's choice, and is in no verification check.
 */
export const ONBOARDING_SEARCH_FIELDS: readonly ExternalVerificationField[] = [
  'plate_number',
  'vehicle_category',
  'sticker_status',
  'organizational_unit',
  'attached_at',
  'driver_name',
];

export function onboardingSearchFields(
  profileFields: Iterable<string>,
): ExternalVerificationField[] {
  const permitted = new Set(profileFields);
  return ONBOARDING_SEARCH_FIELDS.filter((field) => permitted.has(field));
}

/**
 * The member a driver already is, among the active members holding the
 * telephone number sent: exactly one, or none. Two or more share the number, so
 * which of them is driving is not known and the driver is registered anew
 * rather than a vehicle put under the wrong person.
 */
export function driverMatch<T>(activeWithPhone: readonly T[]): T | null {
  return activeWithPhone.length === 1 ? activeWithPhone[0]! : null;
}
