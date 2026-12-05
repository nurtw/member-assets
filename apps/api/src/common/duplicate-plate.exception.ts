import { HttpException, HttpStatus } from '@nestjs/common';

import type { ValidationIssue } from './error-response.js';

/**
 * An outside organisation tried to add a vehicle whose plate is already on the
 * register (item 77, `QUESTIONS.md` EXT-23).
 *
 * Answers 409 and says so, naming the plate field, because the owner asked for
 * a duplicate error. It tells the caller nothing its own search by plate would
 * not: only an organisation holding `vehicle:onboard` can raise it.
 */
export class DuplicatePlateException extends HttpException {
  override readonly name = 'DuplicatePlateException';

  readonly issues: readonly ValidationIssue[] = [
    {
      field: 'vehicle.plate_number',
      message: 'Duplicate: this plate number is already on the register.',
    },
  ];

  constructor() {
    super('Duplicate plate', HttpStatus.CONFLICT);
  }
}
