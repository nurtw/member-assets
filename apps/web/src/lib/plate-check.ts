import type { PlateCheckResult } from "@nurtw/contracts";

/**
 * A vehicle is added plate first (roadmap item 69, PRD Requirement 9.10 as
 * revised by 1.22, `QUESTIONS.md` VEH-45; item 73, VEH-48).
 *
 * - `NEW`: not on record; the officer fills in the vehicle's details.
 * - `COMPLETE`: an imported vehicle the officer may complete, wherever it sits
 *   (VEH-48). It opens filled in with what is recorded; `canLink` says whether a
 *   member can also be linked to it as driver.
 * - `LINK`: on record in the officer's area with no driver; a member is linked
 *   to it (item 70's act), and nothing is re-entered.
 * - `ON_RECORD`: on record, but not theirs to complete or link. Nothing more is
 *   said: the API has not said where it is or who drives it.
 */
export type PlateStep =
  | { kind: "NEW" }
  | {
      kind: "COMPLETE";
      vehicleId: string;
      plateNumberDisplay: string;
      canLink: boolean;
    }
  | { kind: "LINK"; vehicleId: string; plateNumberDisplay: string }
  | { kind: "ON_RECORD" };

export function plateStep(check: PlateCheckResult): PlateStep {
  if (!check.onRecord) {
    return { kind: "NEW" };
  }
  if (check.imported) {
    return {
      kind: "COMPLETE",
      vehicleId: check.imported.id,
      plateNumberDisplay: check.imported.plateNumberDisplay,
      canLink: check.linkable !== null,
    };
  }
  if (check.linkable) {
    return {
      kind: "LINK",
      vehicleId: check.linkable.id,
      plateNumberDisplay: check.linkable.plateNumberDisplay,
    };
  }
  return { kind: "ON_RECORD" };
}

/** Where an imported vehicle is completed: its page, with the form open. */
export function completeHref(vehicleId: string): string {
  return `/vehicles/${vehicleId}?complete=1`;
}
