import { BadRequestException, Controller, Get, Req } from '@nestjs/common';

import type { AuthenticatedRequest } from '../auth/authorisation.guard.js';
import { RequirePermission } from '../auth/require-permission.decorator.js';
import { Documented } from '../docs/documented.decorator.js';
import { AggregateService } from './aggregate.service.js';

/**
 * The executive dashboard (item 72, `QUESTIONS.md` GOV-27, PRD Requirement 13.9).
 *
 * It lives in the aggregate module, beside the Ministry's routes, because its
 * figures must be theirs: `AggregateService.executive` reuses the one count, floor,
 * and rounding. An officer's route, read by session, under a permission of its own.
 */
@Controller('reports')
export class ExecutiveController {
  constructor(private readonly aggregates: AggregateService) {}

  @RequirePermission('report.executive')
  @Get('executive')
  @Documented({
    summary: 'The executive dashboard: the vehicle totals given to the Ministry.',
    description:
      'Item 72 (GOV-27, PRD Requirement 13.9). The grand total, exact, and totals by zone, ' +
      'by vehicle category, and for each of the last four quarters, each suppressed and ' +
      'rounded exactly as `GET /aggregates/vehicles` answers it, so the Chairman’s figures ' +
      'and the Ministry of Transport’s agree. Counts only: no vehicle, no member, and ' +
      'nothing said of declaring. Audited with the exact counts.',
  })
  async figures(@Req() request: AuthenticatedRequest) {
    if (!request.user) {
      throw new BadRequestException();
    }
    return {
      figures: await this.aggregates.executive({
        userId: request.user.id,
        requestId: request.header('x-request-id') ?? null,
        ipAddress: request.ip ?? null,
      }),
    };
  }
}
