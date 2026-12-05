import { Module } from '@nestjs/common';

import { ApiClientModule } from '../api-client/api-client.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { MembershipModule } from '../membership/membership.module.js';
import { RateLimitModule } from '../rate-limit/rate-limit.module.js';
import { VehicleModule } from '../vehicle/vehicle.module.js';
import { ExternalOnboardingController } from './external-onboarding.controller.js';
import { ExternalOnboardingService } from './external-onboarding.service.js';

/**
 * Item 77 — an approved outside organisation adds vehicles and their drivers
 * (`QUESTIONS.md` EXT-23, PRD Requirement 12.12).
 *
 * It writes no member and no vehicle itself: both go through the services the
 * officers' routes use. `ApiClientModule` and `RateLimitModule` are for the
 * external request log.
 */
@Module({
  imports: [
    AuditModule,
    ApiClientModule,
    RateLimitModule,
    MembershipModule,
    VehicleModule,
  ],
  controllers: [ExternalOnboardingController],
  providers: [ExternalOnboardingService],
})
export class OnboardingModule {}
