import type { PlateCheckResult } from "@nurtw/contracts";

/**
 * Registration's vehicle step checks the plate first (roadmap item 69, PRD
 * Requirement 9.10 as revised by 1.22, `QUESTIONS.md` VEH-45).
 *
 * - `NEW`: not on record; the officer fills in the vehicle's details.
 * - `LINK`: on record in the officer's area with no driver; the member being
 *   registered is linked to it (item 70's act), and nothing is re-entered.
 * - `ON_RECORD`: on record, but not theirs to link. Nothing more is said: the
 *   API has not said where it is or who drives it, and the screen must not guess.
 */
export type PlateStep =
  | { kind: "NEW" }
  | { kind: "LINK"; vehicleId: string; plateNumberDisplay: string }
  | { kind: "ON_RECORD" };

export function plateStep(check: PlateCheckResult): PlateStep {
  if (!check.onRecord) {
    return { kind: "NEW" };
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
