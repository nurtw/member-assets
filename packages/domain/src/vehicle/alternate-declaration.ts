/**
 * Every other vehicle declared as it is onboarded (item 76, `QUESTIONS.md`
 * VEH-49, PRD Requirement 9.16).
 *
 * One count is kept for the whole System. A vehicle takes the next turn when
 * its **first** sticker is attached and it is not already declared; the first
 * turn declares it, the second keeps it on record, and so on. Declaring by
 * hand takes no turn, and nor does a vehicle added already declared (by the
 * Ministry, item 77) or a replacement sticker.
 */

import { isDeclarable, type DeclarationStatus } from './status.js';

export interface TurnCandidate {
  /** Whether the vehicle has a declaration (`declaredAt` set). */
  readonly declared: boolean;
  readonly status: DeclarationStatus;
  /** Whether this attachment is the vehicle's first ever. */
  readonly firstAttachment: boolean;
  /**
   * Whether another vehicle holds this plate `ACTIVE`. Declaring this one
   * would make it a second active declaration, which the partial unique index
   * refuses, so it takes no turn.
   */
  readonly plateActiveElsewhere: boolean;
}

/** Whether this attachment takes a turn in the count. */
export function takesTurn(candidate: TurnCandidate): boolean {
  return (
    candidate.firstAttachment &&
    !candidate.declared &&
    isDeclarable(candidate.status) &&
    !candidate.plateActiveElsewhere
  );
}

/**
 * Whether a turn declares the vehicle. Turns are numbered from 1 and the first
 * declares (VEH-49 (1)).
 */
export function turnDeclares(turn: number): boolean {
  if (!Number.isInteger(turn) || turn < 1) {
    throw new RangeError(`A turn is numbered from 1; got ${turn}.`);
  }
  return turn % 2 === 1;
}
