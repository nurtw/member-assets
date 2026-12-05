import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  ExternalOnboardingVehicleInput,
  OnboardingAddedResponse,
  OnboardingOptionsResponse,
  OnboardingSearchResponse,
} from '@nurtw/contracts';
import {
  driverMatch,
  normalizePlateNumber,
  onboardingSearchFields,
  projectVerification,
  RECORD_BLOCKING_STATUSES,
  type ProjectedVerification,
} from '@nurtw/domain';

import { AuditService } from '../audit/audit.service.js';
import type {
  AuthenticatedApiClient,
  ExternalOutcome,
} from '../auth/require-scope.decorator.js';
import { ValidationException } from '../common/zod-validation.pipe.js';
import { MembershipService } from '../membership/membership.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { VehicleService } from '../vehicle/vehicle.service.js';
import { emptyValues } from '../verification/verification-records.service.js';

export interface OnboardingRequestMeta {
  requestId: string;
  ipAddress?: string;
}

export interface OnboardingResult<T> {
  response: T;
  outcome: ExternalOutcome;
}

/**
 * Adding vehicles from outside (item 77, `QUESTIONS.md` EXT-23, PRD
 * Requirement 12.12).
 *
 * - **Search first.** The answer is whether the plate is on the register at
 *   all, by the rule that refuses a duplicate, with only the fields the
 *   organisation's profile permits.
 * - **Adding is one transaction**: the driver is linked or registered, and the
 *   vehicle is created declared in the unit named. A refusal writes nothing.
 * - **Nothing answered says whether a vehicle is declared**, or whether the
 *   driver was already a member.
 */
@Injectable()
export class ExternalOnboardingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly membership: MembershipService,
    private readonly vehicles: VehicleService,
  ) {}

  /** The names an addition uses. No member and no vehicle is read. */
  async options(
    meta: OnboardingRequestMeta,
  ): Promise<OnboardingResult<OnboardingOptionsResponse>> {
    const [units, categories, routeTypes] = await Promise.all([
      this.prisma.organisation.findMany({
        where: { level: 'UNIT', isActive: true },
        select: {
          id: true,
          name: true,
          parent: {
            select: {
              name: true,
              parent: { select: { name: true, level: true } },
            },
          },
        },
        orderBy: { name: 'asc' },
      }),
      this.prisma.vehicleCategory.findMany({
        where: { isActive: true },
        select: { code: true, label: true },
        orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
      }),
      this.prisma.routeType.findMany({
        where: { isActive: true },
        select: { code: true, label: true },
        orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
      }),
    ]);
    return {
      response: {
        request_id: meta.requestId,
        units: units.map((unit) => ({
          unit_id: unit.id,
          name: unit.name,
          branch: unit.parent?.name ?? '',
          zone:
            unit.parent?.parent?.level === 'ZONE'
              ? unit.parent.parent.name
              : null,
        })),
        vehicle_categories: categories,
        route_types: routeTypes,
      },
      outcome: { resultClass: 'METADATA', identifierScheme: null },
    };
  }

  async search(
    client: AuthenticatedApiClient,
    plateNumber: string,
    meta: OnboardingRequestMeta,
    now = new Date(),
  ): Promise<OnboardingResult<OnboardingSearchResponse>> {
    const plate = normalizePlateNumber(plateNumber);
    const standing = await this.prisma.vehicle.findMany({
      where: {
        plateNumberNormalized: plate,
        status: { in: [...RECORD_BLOCKING_STATUSES] },
      },
      select: {
        id: true,
        status: true,
        plateNumberDisplay: true,
        vehicleCategory: { select: { label: true } },
        branch: { select: { name: true } },
        unit: { select: { name: true } },
        declaredByMember: { select: { firstName: true, surname: true } },
        stickers: {
          where: { attachedAt: { not: null } },
          orderBy: { attachedAt: 'desc' },
          take: 1,
          select: { status: true, attachedAt: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
    // A plate may carry a disputed claim beside the standing record.
    const vehicle =
      standing.find((row) => row.status === 'ACTIVE') ?? standing[0] ?? null;

    let fields: ProjectedVerification = {};
    if (vehicle) {
      const sticker = vehicle.stickers[0];
      const driver = vehicle.declaredByMember;
      fields = projectVerification(
        {
          ...emptyValues(),
          plate_number: vehicle.plateNumberDisplay,
          vehicle_category: vehicle.vehicleCategory?.label ?? null,
          sticker_status: sticker?.status ?? null,
          organizational_unit:
            vehicle.unit?.name ?? vehicle.branch?.name ?? null,
          attached_at: sticker?.attachedAt?.toISOString() ?? null,
          driver_name: driver ? `${driver.firstName} ${driver.surname}` : null,
        },
        onboardingSearchFields(client.permittedFields),
        'EXTERNAL',
      );
    }
    const result = vehicle ? 'ON_REGISTER' : 'NOT_ON_REGISTER';

    await this.audit.record({
      action: 'onboarding.search',
      subjectType: 'vehicle',
      subjectId: vehicle?.id ?? null,
      actorApiClientId: client.clientId,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
      after: {
        outcome: result,
        presentedPlate: plate,
        disclosed: Object.keys(fields),
        tokenId: client.tokenId,
      },
    });

    return {
      response: {
        request_id: meta.requestId,
        result,
        ...fields,
        searched_at: now.toISOString(),
      },
      outcome: { resultClass: result, identifierScheme: null },
    };
  }

  async add(
    client: AuthenticatedApiClient,
    input: ExternalOnboardingVehicleInput,
    meta: OnboardingRequestMeta,
    now = new Date(),
  ): Promise<OnboardingResult<OnboardingAddedResponse>> {
    // A branch, an inactive unit, and no such id are one answer.
    const unit = await this.prisma.organisation.findFirst({
      where: { id: input.unit_id, level: 'UNIT', isActive: true },
      select: { id: true, name: true, parentId: true },
    });
    if (!unit?.parentId) {
      throw new NotFoundException();
    }
    const branchId = unit.parentId;
    const vehicleCategoryId = await this.categoryId(
      input.vehicle.vehicle_category,
    );
    const routeTypeId = await this.routeTypeId(input.vehicle.route_type);
    const plateNumberNormalized = normalizePlateNumber(
      input.vehicle.plate_number,
    );
    const { driver } = input;

    await this.prisma.$transaction(
      async (tx) => {
        // Two requests for one plate, or for one new driver, take turns, so
        // neither writes the record twice. Always the plate first.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`onboard:plate:${plateNumberNormalized}`}, 0))`;
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`onboard:phone:${driver.phone}`}, 0))`;

        await this.vehicles.assertPlateNotOnRegister(tx, plateNumberNormalized);

        const holders = await tx.member.findMany({
          where: { status: 'ACTIVE', contact: { phone: driver.phone } },
          select: { id: true },
          take: 2,
        });
        const existing = driverMatch(holders);
        const memberId =
          existing?.id ??
          (
            await this.membership.registerInTransaction(
              tx,
              {
                applicant: {
                  surname: driver.surname,
                  firstName: driver.first_name,
                  middleName: driver.middle_name,
                  residentialAddress: driver.residential_address,
                  townCity: driver.town_city,
                  stateOfOrigin: driver.state_of_origin,
                  phone: driver.phone,
                  nin: driver.nin,
                },
                assignment: { organisationId: unit.id },
                nextOfKin: {
                  fullName: input.next_of_kin.full_name,
                  phone: input.next_of_kin.phone,
                  address: input.next_of_kin.address,
                },
                guarantor: input.guarantor
                  ? {
                      fullName: input.guarantor.full_name,
                      phone: input.guarantor.phone,
                      address: input.guarantor.address,
                    }
                  : undefined,
              },
              unit.id,
              {
                apiClientId: client.clientId,
                requestId: meta.requestId,
                ipAddress: meta.ipAddress,
              },
            )
          ).memberId;

        await this.vehicles.addForOrganisationInTransaction(tx, {
          apiClientId: client.clientId,
          plateNumberDisplay: input.vehicle.plate_number,
          branchId,
          unitId: unit.id,
          driverMemberId: memberId,
          driverRegistered: existing === null,
          vehicleCategoryId,
          routeTypeId,
          make: input.vehicle.make,
          model: input.vehicle.model,
          color: input.vehicle.color,
          chassisVinRestricted: input.vehicle.chassis_number,
          owner: input.owner,
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
        });
      },
      // A registration and a vehicle together, against a distant database.
      { timeout: 20_000 },
    );

    return {
      response: {
        request_id: meta.requestId,
        result: 'ADDED',
        plate_number: input.vehicle.plate_number,
        organizational_unit: unit.name,
        added_at: now.toISOString(),
      },
      outcome: { resultClass: 'ADDED', identifierScheme: null },
    };
  }

  private async categoryId(
    code: string | undefined,
  ): Promise<string | undefined> {
    if (!code) {
      return undefined;
    }
    const row = await this.prisma.vehicleCategory.findFirst({
      where: { code, isActive: true },
      select: { id: true },
    });
    return row?.id ?? this.unknownName('vehicle.vehicle_category');
  }

  private async routeTypeId(
    code: string | undefined,
  ): Promise<string | undefined> {
    if (!code) {
      return undefined;
    }
    const row = await this.prisma.routeType.findFirst({
      where: { code, isActive: true },
      select: { id: true },
    });
    return row?.id ?? this.unknownName('vehicle.route_type');
  }

  private unknownName(field: string): never {
    throw new ValidationException([
      { field, message: 'Name one listed by GET /onboarding/options.' },
    ]);
  }
}
