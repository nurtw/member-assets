import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UnauthorizedException,
  UseInterceptors,
} from '@nestjs/common';
import {
  externalOnboardingSearchSchema,
  externalOnboardingVehicleSchema,
  type ExternalOnboardingSearchInput,
  type ExternalOnboardingVehicleInput,
  type OnboardingAddedResponse,
  type OnboardingOptionsResponse,
  type OnboardingSearchResponse,
} from '@nurtw/contracts';

import { ExternalRequestLogInterceptor } from '../api-client/external-request-log.interceptor.js';
import {
  RequireScope,
  type AuthenticatedApiClient,
  type ExternalRequest,
} from '../auth/require-scope.decorator.js';
import { resolveRequestId } from '../common/error-response.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { Documented } from '../docs/documented.decorator.js';
import {
  ExternalOnboardingService,
  type OnboardingRequestMeta,
  type OnboardingResult,
} from './external-onboarding.service.js';

/**
 * The routes by which an approved organisation adds vehicles and their drivers
 * (item 77, PRD Requirement 12.12). Reached by API token only, each under
 * `vehicle:onboard`, logged like every external request. Identifiers travel in
 * the body, never the URL (Requirement 12.3).
 */
@Controller('onboarding')
@UseInterceptors(ExternalRequestLogInterceptor)
export class ExternalOnboardingController {
  constructor(private readonly onboarding: ExternalOnboardingService) {}

  @RequireScope('vehicle:onboard')
  @Get('options')
  @Documented({
    summary: 'Read the units, vehicle categories, and route types an addition names.',
    description:
      'Every active unit with its branch and zone, and the codes of the vehicle categories ' +
      'and route types. `unit_id` is what `POST /onboarding/vehicles` takes. No member and ' +
      'no vehicle is named.',
  })
  async options(
    @Req() request: ExternalRequest,
  ): Promise<OnboardingOptionsResponse> {
    return this.send(request, await this.onboarding.options(meta(request)));
  }

  @RequireScope('vehicle:onboard')
  @Post('vehicles/search')
  @HttpCode(200)
  @Documented({
    summary: 'Search the register by plate, before adding a vehicle.',
    description:
      '**Call this first.** Answers 200 with `result` `ON_REGISTER` or `NOT_ON_REGISTER`. ' +
      'Add the vehicle only on `NOT_ON_REGISTER`. On `ON_REGISTER` the answer carries those ' +
      'of `plate_number`, `vehicle_category`, `sticker_status`, `organizational_unit`, ' +
      '`attached_at`, and `driver_name` that the organisation’s disclosure profile permits.',
    body: externalOnboardingSearchSchema,
  })
  async search(
    @Req() request: ExternalRequest,
    @Body(new ZodValidationPipe(externalOnboardingSearchSchema))
    body: ExternalOnboardingSearchInput,
  ): Promise<OnboardingSearchResponse> {
    return this.send(
      request,
      await this.onboarding.search(
        this.client(request),
        body.plate_number,
        meta(request),
      ),
    );
  }

  @RequireScope('vehicle:onboard')
  @Post('vehicles')
  @Documented({
    summary: 'Add a vehicle and its driver to a unit.',
    description:
      'Search by plate first. Send the unit, the vehicle (only `plate_number` is required of ' +
      'it), the driver, and the driver’s next of kin. The driver becomes a member of the ' +
      'unit; a driver already a member under the same telephone number is linked instead. ' +
      'The vehicle counts once the Union attaches its sticker. A plate already on the ' +
      'register is refused as a duplicate (409, naming `vehicle.plate_number`) and nothing ' +
      'is written.',
    body: externalOnboardingVehicleSchema,
    responses: {
      404: '`unit_id` is not an active unit.',
      409: 'A duplicate plate, or the driver’s details conflict with a record already held.',
      503: 'A NIN was sent and cannot be recorded at present. Nothing was written.',
    },
  })
  async add(
    @Req() request: ExternalRequest,
    @Body(new ZodValidationPipe(externalOnboardingVehicleSchema))
    body: ExternalOnboardingVehicleInput,
  ): Promise<OnboardingAddedResponse> {
    return this.send(
      request,
      await this.onboarding.add(this.client(request), body, meta(request)),
    );
  }

  /** Hands the outcome to the request log, and the answer to the caller. */
  private send<T>(request: ExternalRequest, result: OnboardingResult<T>): T {
    request.externalOutcome = result.outcome;
    return result.response;
  }

  /** Set by the guard on every scope route; its absence is a wiring fault. */
  private client(request: ExternalRequest): AuthenticatedApiClient {
    if (!request.apiClient) {
      throw new UnauthorizedException();
    }
    return request.apiClient;
  }
}

function meta(request: ExternalRequest): OnboardingRequestMeta {
  const supplied = request.headers['x-request-id'];
  return {
    requestId: resolveRequestId(
      Array.isArray(supplied) ? supplied[0] : supplied,
    ),
    ipAddress: request.ip,
  };
}
