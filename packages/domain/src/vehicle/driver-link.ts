/**
 * Who may link a driver to a vehicle (roadmap item 70, PRD revision 1.22,
 * Requirement 9.11, `QUESTIONS.md` VEH-46).
 *
 * Changing the linked member is part of amending the vehicle: it belongs to
 * whoever may amend every field at any time (`ImportedEditRight` `ANYTIME`).
 * Anyone else holding `vehicle.record` over the vehicle may **link** a member
 * where none is linked, imported vehicle or not. Linking is an act of its own:
 * it spends none of item 62's one edit, and never replaces a driver.
 *
 * The vehicle's status is deliberately not an input. Refusing by status would
 * tell an officer what the status is, which only a holder of `vehicle.declare`
 * may know (VEH-43).
 */
export type DriverLinkRight = 'CHANGE' | 'LINK' | 'NONE';

export function driverLinkRight(input: {
  /** May amend every field of the vehicle at any time. */
  canAmendFully: boolean;
  /** Holds `vehicle.record` over the vehicle. */
  canRecord: boolean;
  /** A member is already linked to the vehicle. */
  hasDriver: boolean;
}): DriverLinkRight {
  if (input.canAmendFully) {
    return 'CHANGE';
  }
  if (input.canRecord && !input.hasDriver) {
    return 'LINK';
  }
  return 'NONE';
}
