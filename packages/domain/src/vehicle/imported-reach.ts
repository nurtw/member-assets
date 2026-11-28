/**
 * Who reaches an imported vehicle (roadmap item 73, `QUESTIONS.md` VEH-48, the
 * owner's answers of 28 November 2026).
 *
 * A vehicle brought in with the legacy register is reached by any holder of
 * `vehicle.record` (a field enumerator), wherever in the Union the vehicle sits:
 * they find it by its plate, read it, complete it as their one edit, link its
 * driver, and attach its sticker. A vehicle recorded through the System is
 * reached only within the caller's area, as every record is.
 *
 * Only these acts widen. Declaring, changing a status, amending at any time,
 * and every list keep the caller's area: an imported vehicle outside it is
 * reached by its plate, one at a time, and never listed.
 */
export const IMPORTED_REACH_PERMISSIONS = [
  'vehicle.read',
  'vehicle.record',
  'sticker.attach',
] as const;

export type ImportedReachPermission = (typeof IMPORTED_REACH_PERMISSIONS)[number];

export function isImportedReachPermission(
  permission: string,
): permission is ImportedReachPermission {
  return (IMPORTED_REACH_PERMISSIONS as readonly string[]).includes(permission);
}

/**
 * Whether the caller may use `permission` on a vehicle.
 *
 * - Held over the vehicle's own branch or unit: yes, as for any record.
 * - Otherwise, only for an imported vehicle, only for one of
 *   `IMPORTED_REACH_PERMISSIONS`, and only if the caller holds both that
 *   permission and `vehicle.record` somewhere.
 */
export function reachesVehicle(input: {
  permission: string;
  /** The vehicle came with the legacy register. */
  imported: boolean;
  /** Holds `permission` over the vehicle's branch or unit. */
  heldOverVehicle: boolean;
  /** Holds `permission` at some node. */
  heldAnywhere: boolean;
  /** Holds `vehicle.record` at some node. */
  recordsAnywhere: boolean;
}): boolean {
  if (input.heldOverVehicle) {
    return true;
  }
  return (
    input.imported &&
    isImportedReachPermission(input.permission) &&
    input.heldAnywhere &&
    input.recordsAnywhere
  );
}

/**
 * The unit an enumerator may give an imported vehicle in their one edit
 * (VEH-48 (3)): only while it has none, and only a unit of the branch it is
 * already in. The branch itself never changes in the one edit.
 */
export function unitMayBeSet(input: {
  /** The vehicle has a unit already. */
  hasUnit: boolean;
  /** The vehicle's branch's materialised path. */
  branchPath: string;
  /** The level of the node asked for. */
  targetLevel: string;
  /** The materialised path of the node asked for. */
  targetPath: string;
}): boolean {
  return (
    !input.hasUnit &&
    input.targetLevel === 'UNIT' &&
    input.targetPath.startsWith(input.branchPath) &&
    input.targetPath !== input.branchPath
  );
}
