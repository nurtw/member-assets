import { isImportedReachPermission, reachesVehicle } from '@nurtw/domain';

import type { PermissionService } from '../auth/permission.service.js';

const RECORD = 'vehicle.record';

/**
 * Whether the caller may use `permission` on a vehicle (item 73, VEH-48).
 *
 * The ordinary rule (`can` over the vehicle's branch or unit) first. An
 * imported vehicle is also reached by any holder of `vehicle.record` for the
 * acts `reachesVehicle` names, wherever it sits. Used by the vehicle and
 * sticker services alike, so the two cannot disagree about who reaches it.
 */
export async function canOnVehicle(
  permissions: PermissionService,
  userId: string,
  permission: string,
  vehicle: { path: string; isLegacyImport: boolean },
): Promise<boolean> {
  const heldOverVehicle = await permissions.can(
    userId,
    permission,
    vehicle.path,
  );
  if (
    heldOverVehicle ||
    !vehicle.isLegacyImport ||
    !isImportedReachPermission(permission)
  ) {
    return heldOverVehicle;
  }
  const [heldAnywhere, recordsAnywhere] = await Promise.all([
    permissions.canAnywhere(userId, permission),
    permissions.canAnywhere(userId, RECORD),
  ]);
  return reachesVehicle({
    permission,
    imported: true,
    heldOverVehicle,
    heldAnywhere,
    recordsAnywhere,
  });
}
