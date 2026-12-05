import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  DeclareManyVehiclesResult,
  DeclareRecordedVehicleInput,
  DeclareVehicleInput,
  DismissDisputeInput,
  LinkDriverInput,
  PlateCheckInput,
  PlateCheckResult,
  RecordVehicleInput,
  SetDeclarationStatusInput,
  UndeclareVehicleInput,
  UpdateVehicleInput,
  VehicleDetail,
  VehicleOwnerInput,
  VehicleSummary,
} from '@nurtw/contracts';
import {
  InvalidDeclarationTransitionError,
  RECORD_BLOCKING_STATUSES,
  assertDeclarationTransition,
  decidePermission,
  isDeclarable,
  isUndeclarable,
  listEffectivePermissions,
  normalizePlateNumber,
  outermostScopes,
  statusChangeTarget,
  statusOnDeclaring,
  statusOnUndeclaring,
  FIELDS_LOCKED_TO_ONE_EDIT,
  driverLinkRight,
  importedEditRight,
  unitMayBeSet,
  type DeclarationStatus,
  type ImportedEditRight,
  type PermissionAssignments,
} from '@nurtw/domain';
import { Prisma } from '@prisma/client';

import { AuditService } from '../audit/audit.service.js';
import { PermissionService } from '../auth/permission.service.js';
import { DuplicatePlateException } from '../common/duplicate-plate.exception.js';
import type { ActorContext } from '../organisation/organisation.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { canOnVehicle } from './vehicle-reach.js';

const READ = 'vehicle.read';
const READ_RESTRICTED = 'vehicle.read_restricted';
const DECLARE = 'vehicle.declare';
const RECORD = 'vehicle.record';
const UPDATE = 'vehicle.update';
const UPDATE_IMPORTED = 'vehicle.update_imported';
const SUSPEND = 'vehicle.suspend';
const RESOLVE_DISPUTE = 'vehicle.resolve_dispute';
const MEMBER_READ = 'member.read';

/** Whether a record holds a chassis number: something other than blank. */
function hasChassisNumber(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * The reason recorded for refusing a plate that already has a standing record.
 * The caller receives only the generic conflict (Requirement 14.3), and even
 * this internal text says nothing about where the record is: it may sit
 * outside the caller's read scope (Decision 6.6).
 */
const ALREADY_RECORDED =
  'A record for this plate number already exists. Recording is for adding vehicles; to claim one already recorded, it must be declared.';

/**
 * The fields a `VehicleSummary` needs, and nothing else — see `toSummary`.
 * The organisation paths are read to decide who may see the declaration
 * status (VEH-28). `toSummary` never returns them.
 */
function summarySelect() {
  return {
    id: true,
    plateNumberDisplay: true,
    status: true,
    declaredAt: true,
    isLegacyImport: true,
    vehicleCategory: { select: { id: true, code: true, label: true } },
    routeType: { select: { id: true, code: true, label: true } },
    branch: { select: { id: true, name: true, level: true, path: true } },
    unit: { select: { id: true, name: true, level: true, path: true } },
    declaredByMember: {
      select: { id: true, surname: true, firstName: true },
    },
  } satisfies Prisma.VehicleSelect;
}

/** A vehicle an outside organisation adds, already checked (item 77). */
export interface OrganisationAddition {
  apiClientId: string;
  plateNumberDisplay: string;
  branchId: string;
  unitId: string;
  driverMemberId: string;
  /** Whether the driver was registered by this addition, for the audit. */
  driverRegistered: boolean;
  vehicleCategoryId?: string;
  routeTypeId?: string;
  make?: string;
  model?: string;
  color?: string;
  chassisVinRestricted?: string;
  owner?: VehicleOwnerInput;
  requestId?: string;
  ipAddress?: string;
}

/** What `resolveDeclaringOrganisation` resolves a branch or unit id into. */
interface DeclaringOrganisation {
  id: string;
  path: string;
  isActive: boolean;
  branchId: string;
  unitId: string | null;
}

interface SummaryRow {
  id: string;
  plateNumberDisplay: string;
  status: string;
  declaredAt: Date | null;
  isLegacyImport: boolean;
  vehicleCategory: { id: string; code: string; label: string } | null;
  routeType: { id: string; code: string; label: string } | null;
  branch: { id: string; name: string; level: string; path: string } | null;
  unit: { id: string; name: string; level: string; path: string } | null;
  declaredByMember: { id: string; surname: string; firstName: string } | null;
}

/** An `ON_RECORD` row being declared, as `promote` needs it. */
interface RecordedVehicle {
  id: string;
  status: string;
  organisationId: string;
  routeTypeId: string | null;
  declaredByMemberId: string | null;
  notes: string | null;
}

/** The descriptive fields a declaration may update on the row it promotes. */
interface PromotionFields {
  routeTypeId?: string;
  declaredByMemberId?: string;
  owner?: VehicleOwnerInput;
  vehicleCategoryId?: string;
  make?: string;
  model?: string;
  color?: string;
  chassisVinRestricted?: string;
  notes?: string;
}

/**
 * Vehicle records and declarations (PRD §9). Record-scoped throughout, the
 * same convention as `MembershipService`: the guard has established only that
 * the caller holds a permission *somewhere*, so every method here re-resolves
 * the record's (or the target organisation's) path and asks `can` against
 * it — otherwise an officer scoped to one branch could act on another
 * branch's vehicles.
 *
 * Two ways in, one row per vehicle (ARCHITECTURE.md Decisions 6.5–6.6):
 *
 * - `record()` (`vehicle.record`, revision 1.3) adds a vehicle ON_RECORD. It is
 *   not a declaration and never produces one.
 * - `declare()` / `declareRecorded()` (`vehicle.declare`) make a declaration.
 *   Where the plate is already ON_RECORD, the SAME row is promoted — a second
 *   row beside it would give one physical vehicle two records.
 *
 * See `plans/07-vehicle-declaration.md` for dispute handling: resolution is
 * dismissal only (`DISPUTED -> ARCHIVED`); upholding a disputed claim is out of
 * scope pending QUESTIONS.md VEH-07.
 */
@Injectable()
export class VehicleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly permissions: PermissionService,
    private readonly audit: AuditService,
  ) {}

  // --- Reads -----------------------------------------------------------------

  /**
   * Vehicles the caller may see, filtered by organisation subtree.
   *
   * A vehicle belongs to a branch alone, or a unit (which always carries its
   * parent branch too — see `resolveDeclaringOrganisation`). The filter below
   * checks whichever is the more specific: a unit's own path when one is set,
   * the branch's path otherwise. Expressed as a query condition, not app-side
   * filtering after the fact — filtering a `take`-limited page in memory would
   * silently drop visible rows whenever the first page happened to be mostly
   * out of scope.
   *
   * No owner field is selected. Requirement 9.8 keeps owner details off every
   * list, the same projection rule Requirement 7.1 applies to members.
   *
   * VEH-28 — the declaration status is shown row by row, only where the caller
   * holds `vehicle.declare`. Nothing else may give it away either: a status
   * filter matches only rows whose status the caller may see, and the order
   * does not put declared vehicles first.
   */
  async list(
    userId: string,
    filters: {
      status?: string;
      organisationId?: string;
      q?: string;
      memberId?: string;
    },
  ): Promise<VehicleSummary[]> {
    const assignments = await this.permissions.loadAssignments(userId);
    const scopes = this.scopesHolding(assignments, READ);
    if (scopes.length === 0) {
      return [];
    }
    const declareScopes = filters.status
      ? this.scopesHolding(assignments, DECLARE)
      : [];
    if (filters.status && declareScopes.length === 0) {
      return [];
    }

    // A search box takes partial input as the officer types — "AB", "AB1" —
    // which is shorter than `normalizePlateNumber` accepts for a plate being
    // *stored* (PRD Requirement 9.1's bounds exist to reject junk at that
    // boundary, not to constrain what a search may match against). Folded
    // the same way, without those bounds, so a search still only ever
    // matches the normalised form.
    const q = filters.q
      ?.trim()
      .normalize('NFKD')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');

    const rows = await this.prisma.vehicle.findMany({
      where: {
        ...(filters.status ? { status: filters.status as never } : {}),
        ...(q ? { plateNumberNormalized: { contains: q } } : {}),
        // Requirement 9.10 — the registration flow lists an applicant's
        // vehicles. Still inside the scope filter below: naming a member does
        // not widen what the caller may see.
        ...(filters.memberId ? { declaredByMemberId: filters.memberId } : {}),
        AND: [
          this.withinScopes(scopes),
          ...(filters.status ? [this.withinScopes(declareScopes)] : []),
          ...(filters.organisationId
            ? [
                {
                  OR: [
                    { unitId: filters.organisationId },
                    { branchId: filters.organisationId, unitId: null },
                  ],
                },
              ]
            : []),
        ],
      },
      select: summarySelect(),
      // Most recently changed first. Ordering by declaration date, as this
      // once did, would show anyone where the declared vehicles end (VEH-28).
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
      take: 200,
    });

    // Decided row by row, so a revocation narrower than a grant is honoured.
    return rows
      .map((row) => ({
        row,
        showDeclaration: decidePermission(assignments, {
          permission: DECLARE,
          subjectPath: this.pathOf(row),
        }).allowed,
      }))
      .filter(({ showDeclaration }) => !filters.status || showDeclaration)
      .map(({ row, showDeclaration }) => this.toSummary(row, showDeclaration));
  }

  async findOne(
    userId: string,
    id: string,
    meta: { requestId?: string | null; ipAddress?: string | null } = {},
  ): Promise<VehicleDetail> {
    const vehicle = await this.loadVisible(userId, id);
    const [readsRestricted, showDeclaration, edit, canRecord] =
      await Promise.all([
        this.permissions.can(userId, READ_RESTRICTED, vehicle.path),
        this.permissions.can(userId, DECLARE, vehicle.path),
        this.editRight(userId, vehicle),
        canOnVehicle(this.permissions, userId, RECORD, vehicle),
      ]);
    // VEH-48 (1): whoever may complete an imported vehicle sees its chassis
    // number too, to check it against the vehicle in front of them.
    const canReadRestricted =
      readsRestricted || (vehicle.isLegacyImport && canRecord);
    if (vehicle.beyondArea) {
      // Every reach of an imported vehicle outside the caller's area is on the
      // record, because it shows an owner's contact details (VEH-48 (4)).
      await this.audit.record({
        action: 'vehicle.read_imported',
        subjectType: 'vehicle',
        subjectId: vehicle.id,
        organisationId: vehicle.organisationId,
        actorUserId: userId,
        requestId: meta.requestId,
        ipAddress: meta.ipAddress,
      });
    }
    const driverLink = driverLinkRight({
      canAmendFully: edit.right === 'ANYTIME',
      canRecord,
      hasDriver: vehicle.declaredByMemberId !== null,
    });

    // Requirement 9A.1 / Decision 6.5 — onboarded is read from the attached
    // sticker, never from the vehicle. The barcode is selected only to tell
    // the two kinds apart; the sticker number stays behind `sticker.attach`.
    // VEH-48 (3): an imported vehicle with no unit may be given one of its own
    // branch's in the one edit. The choices come with the vehicle.
    const unitChoices =
      edit.right === 'ONCE' &&
      vehicle.isLegacyImport &&
      vehicle.unit === null &&
      vehicle.branch !== null
        ? await this.prisma.organisation.findMany({
            where: {
              level: 'UNIT',
              isActive: true,
              path: { startsWith: vehicle.branch.path },
            },
            select: { id: true, name: true },
            orderBy: { name: 'asc' },
          })
        : undefined;

    const [attached, letter] = await Promise.all([
      this.prisma.sticker.findFirst({
        where: { vehicleId: vehicle.id, attachedAt: { not: null } },
        orderBy: { attachedAt: 'desc' },
        select: {
          legacyBarcode: true,
          attachedAt: true,
          status: true,
          attachedByUser: { select: { fullName: true } },
        },
      }),
      this.prisma.vehicleLetter.findFirst({
        where: { vehicleId: vehicle.id },
        orderBy: { issuedAt: 'desc' },
        select: { letterReference: true },
      }),
    ]);

    return {
      ...this.toSummary(vehicle, showDeclaration),
      make: vehicle.make,
      model: vehicle.model,
      color: vehicle.color,
      notes: vehicle.notes,
      ...(canReadRestricted
        ? { chassisVinRestricted: vehicle.chassisVinRestricted }
        : {}),
      // Whether there is one, for everybody who may open the vehicle: a legacy
      // record without one cannot be declared until it is given (VEH-34).
      chassisRecorded: hasChassisNumber(vehicle.chassisVinRestricted),
      edit,
      ...(unitChoices ? { unitChoices } : {}),
      driverLink,
      owner: vehicle.owner
        ? {
            name: vehicle.owner.ownerName,
            phone: vehicle.owner.ownerPhone,
            address: vehicle.owner.ownerAddress,
          }
        : null,
      onboarding:
        attached && attached.attachedAt
          ? {
              kind: attached.legacyBarcode ? 'LEGACY' : 'SIGNED',
              attachedAt: attached.attachedAt.toISOString(),
              attachedBy: attached.attachedByUser?.fullName ?? null,
              stickerStatus: attached.status,
              letterReference: letter?.letterReference ?? null,
            }
          : null,
    };
  }

  // --- Recording (revision 1.3) ------------------------------------------------

  /**
   * PRD Requirement 9.7 — adds a vehicle ON_RECORD. Scope is checked against
   * the branch or unit it is recorded under (the "parent's path" rule for a
   * create, item 04).
   *
   * A plate with a standing record is refused, not disputed (Decision 6.6):
   * recording adds vehicles, it does not claim them. The pre-check covers
   * every standing status; the partial unique index
   * `vehicle_one_on_record_per_plate` is the authority on the race where two
   * enumerators record the same plate at once.
   */
  async record(
    actor: ActorContext,
    input: RecordVehicleInput,
  ): Promise<VehicleSummary> {
    const organisation = await this.organisationOrOwn(
      actor.userId,
      input.organisationId,
      RECORD,
    );
    await this.require(actor.userId, RECORD, organisation.path);

    if (!organisation.isActive) {
      throw new ConflictException(
        'That organisation is inactive and cannot accept new vehicles.',
      );
    }

    const plateNumberNormalized = normalizePlateNumber(
      input.plateNumberDisplay,
    );
    await this.requireRouteType(input.routeTypeId);
    if (input.declaredByMemberId) {
      await this.requireMemberExists(input.declaredByMemberId);
    }

    const standing = await this.prisma.vehicle.findFirst({
      where: {
        plateNumberNormalized,
        status: { in: [...RECORD_BLOCKING_STATUSES] },
      },
      select: { id: true },
    });
    if (standing) {
      throw new ConflictException(ALREADY_RECORDED);
    }

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const vehicle = await tx.vehicle.create({
          data: {
            ...this.descriptiveFields(input),
            plateNumberNormalized,
            plateNumberDisplay: input.plateNumberDisplay,
            routeTypeId: input.routeTypeId ?? null,
            declaredByMemberId: input.declaredByMemberId ?? null,
            branchId: organisation.branchId,
            unitId: organisation.unitId,
            status: 'ON_RECORD',
            // Decision 6.5 — explicitly null, overriding the column's now()
            // default. Recording is not declaring.
            declaredAt: null,
            ...(input.owner
              ? { owner: { create: this.ownerColumns(input.owner) } }
              : {}),
          },
          select: summarySelect(),
        });
        await this.recordRouteType(tx, vehicle.id, input.routeTypeId, null);

        await this.audit.record(
          {
            action: 'vehicle.record',
            subjectType: 'vehicle',
            subjectId: vehicle.id,
            organisationId: organisation.id,
            actorUserId: actor.userId,
            // Owner details are not copied into the audit trail — the fact
            // that they were recorded is, their values stay in their table.
            after: {
              plateNumberNormalized,
              status: 'ON_RECORD',
              routeTypeId: input.routeTypeId ?? null,
              ownerRecorded: input.owner !== undefined,
            },
            requestId: actor.requestId,
            ipAddress: actor.ipAddress,
          },
          tx,
        );

        return vehicle;
      });

      return await this.summaryFor(actor.userId, created);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(ALREADY_RECORDED);
      }
      throw error;
    }
  }

  // --- Added by an outside organisation (item 77) --------------------------

  /**
   * Refuses a plate a record already stands for, by the rule recording uses
   * (Requirement 9.7), with the duplicate error the organisation is owed.
   */
  async assertPlateNotOnRegister(
    tx: Prisma.TransactionClient,
    plateNumberNormalized: string,
  ): Promise<void> {
    const standing = await tx.vehicle.findFirst({
      where: {
        plateNumberNormalized,
        status: { in: [...RECORD_BLOCKING_STATUSES] },
      },
      select: { id: true },
    });
    if (standing) {
      throw new DuplicatePlateException();
    }
  }

  /**
   * A vehicle an outside organisation adds (`QUESTIONS.md` EXT-23): **active
   * and declared at once**, in a unit, with its driver. It takes no declaration
   * turn (item 76), since it is declared already, and counts once a sticker is
   * attached, as every vehicle. The caller has checked the scope, the unit, and
   * the names, and that the plate is not on the register.
   */
  async addForOrganisationInTransaction(
    tx: Prisma.TransactionClient,
    add: OrganisationAddition,
  ): Promise<void> {
    const plateNumberNormalized = normalizePlateNumber(add.plateNumberDisplay);
    let vehicle: { id: string };
    try {
      vehicle = await tx.vehicle.create({
        data: {
          ...this.descriptiveFields(add),
          plateNumberNormalized,
          plateNumberDisplay: add.plateNumberDisplay,
          routeTypeId: add.routeTypeId ?? null,
          declaredByMemberId: add.driverMemberId,
          branchId: add.branchId,
          unitId: add.unitId,
          status: 'ACTIVE',
          declaredAt: new Date(),
          addedByApiClientId: add.apiClientId,
          ...(add.owner
            ? { owner: { create: this.ownerColumns(add.owner) } }
            : {}),
        },
        select: { id: true },
      });
    } catch (error) {
      // Declared by an officer in the moment since the check.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new DuplicatePlateException();
      }
      throw error;
    }
    await this.recordRouteType(tx, vehicle.id, add.routeTypeId, null);
    await this.audit.record(
      {
        action: 'vehicle.declare',
        subjectType: 'vehicle',
        subjectId: vehicle.id,
        organisationId: add.unitId,
        actorApiClientId: add.apiClientId,
        // No owner detail or chassis number: that they were given, at most.
        after: {
          plateNumberNormalized,
          status: 'ACTIVE',
          by: 'ORGANISATION',
          routeTypeId: add.routeTypeId ?? null,
          memberId: add.driverMemberId,
          driverRegistered: add.driverRegistered,
          ownerRecorded: add.owner !== undefined,
        },
        requestId: add.requestId,
        ipAddress: add.ipAddress,
      },
      tx,
    );
  }

  // --- Declaration -------------------------------------------------------------

  /**
   * PRD §9.5 — a manual, deliberate act by a `vehicle.declare` holder. Scope
   * is checked against the declaring branch or unit's path — a create has no
   * path of its own yet, so this is the "parent's path" rule item 04 set.
   *
   * In order (Decision 6.5):
   *
   * 1. A plate already carrying an `ACTIVE` declaration: PRD §23.9 refuses the
   *    new claim as active but does not drop it — a new row is created
   *    `DISPUTED`, preserving both.
   * 2. A plate ON_RECORD: that same row is promoted, not duplicated — subject
   *    to the declarer's scope over where it currently sits (Decision 6.6).
   * 3. Otherwise a new `ACTIVE` row.
   *
   * The pre-check handles the common case; `createDeclaration`'s catch handles
   * the race where two declarations for the same plate are in flight at once,
   * which the partial unique index (`vehicle_one_active_declaration_per_plate`)
   * is the actual authority on.
   */
  async declare(
    actor: ActorContext,
    input: DeclareVehicleInput,
  ): Promise<VehicleSummary> {
    const organisation = await this.organisationOrOwn(
      actor.userId,
      input.organisationId,
      DECLARE,
    );
    await this.require(actor.userId, DECLARE, organisation.path);

    if (!organisation.isActive) {
      throw new ConflictException(
        'That organisation is inactive and cannot accept new declarations.',
      );
    }

    const plateNumberNormalized = normalizePlateNumber(
      input.plateNumberDisplay,
    );
    await this.requireRouteType(input.routeTypeId);
    if (input.declaredByMemberId) {
      await this.requireMemberExists(input.declaredByMemberId);
    }

    const existingActive = await this.prisma.vehicle.findFirst({
      where: { plateNumberNormalized, status: 'ACTIVE' },
      select: { id: true },
    });

    if (!existingActive) {
      const recorded = await this.findRecorded({ plateNumberNormalized });
      if (recorded) {
        if (!(await this.permissions.can(actor.userId, DECLARE, recorded.path))) {
          throw new ConflictException(
            'A vehicle with this plate number is already on record outside your area. An administrator must move that record before it can be declared here.',
          );
        }
        const promoted = await this.promote(actor, recorded, organisation, {
          routeTypeId: input.routeTypeId,
          declaredByMemberId: input.declaredByMemberId,
          owner: input.owner,
          vehicleCategoryId: input.vehicleCategoryId,
          make: input.make,
          model: input.model,
          color: input.color,
          chassisVinRestricted: input.chassisVinRestricted,
          notes: input.notes,
        });
        return this.summaryFor(actor.userId, promoted);
      }
    }

    const created = await this.createDeclaration(
      actor,
      input,
      organisation,
      plateNumberNormalized,
      existingActive ? 'DISPUTED' : 'ACTIVE',
    );

    return this.summaryFor(actor.userId, created);
  }

  /**
   * Declares a vehicle already ON_RECORD from its own page (Decision 6.6).
   *
   * The declarer needs `vehicle.declare` over where the record sits now and,
   * when `organisationId` moves it, over the destination too — a declaration
   * that relocates the record is also a move, and a move checks both ends.
   *
   * Whatever the record lacks must arrive here: a legacy row has no route type
   * and may have no owner phone, and a declaration is refused until the result
   * meets Requirements 9.8–9.9.
   */
  async declareRecorded(
    actor: ActorContext,
    id: string,
    input: DeclareRecordedVehicleInput,
  ): Promise<VehicleSummary> {
    const vehicle = await this.loadVisible(actor.userId, id);
    // Scope before status: answering 409 first would tell a declarer from
    // another area whether this vehicle is on record (VEH-28).
    await this.require(actor.userId, DECLARE, vehicle.path);
    // Item 59 (VEH-38): any vehicle not retired or archived may be declared,
    // once. A declared vehicle is one with `declaredAt`.
    if (
      !isDeclarable(vehicle.status as DeclarationStatus) ||
      vehicle.declaredAt !== null
    ) {
      throw new ConflictException(
        'This vehicle is already declared, or has left the register.',
      );
    }

    let destination: DeclaringOrganisation = {
      id: vehicle.organisationId,
      path: vehicle.path,
      isActive: vehicle.organisationIsActive,
      branchId: vehicle.branchId!,
      unitId: vehicle.unitId,
    };
    if (input.organisationId) {
      destination = await this.resolveDeclaringOrganisation(
        input.organisationId,
      );
      await this.require(actor.userId, DECLARE, destination.path);
    }
    if (!destination.isActive) {
      throw new ConflictException(
        'That organisation is inactive and cannot accept new declarations.',
      );
    }

    if (input.routeTypeId) {
      await this.requireRouteType(input.routeTypeId);
    }
    if (input.declaredByMemberId) {
      await this.requireMemberExists(input.declaredByMemberId);
    }

    // A suspended or disputed vehicle keeps its status, so only one that becomes
    // ACTIVE can collide with another active declaration of the plate.
    const existingActive =
      statusOnDeclaring(vehicle.status as DeclarationStatus) === 'ACTIVE'
        ? await this.prisma.vehicle.findFirst({
            where: {
              plateNumberNormalized: vehicle.plateNumberNormalized,
              status: 'ACTIVE',
            },
            select: { id: true },
          })
        : null;
    if (existingActive) {
      throw new ConflictException(
        'This plate number already has an active declaration. A competing claim is made as a new declaration, and is recorded as disputed.',
      );
    }

    const promoted = await this.promote(
      actor,
      {
        id: vehicle.id,
        status: vehicle.status,
        organisationId: vehicle.organisationId,
        routeTypeId: vehicle.routeTypeId,
        declaredByMemberId: vehicle.declaredByMemberId,
        notes: vehicle.notes,
      },
      destination,
      {
        routeTypeId: input.routeTypeId,
        declaredByMemberId: input.declaredByMemberId,
        owner: input.owner,
        chassisVinRestricted: input.chassisVinRestricted,
      },
    );
    return this.summaryFor(actor.userId, promoted);
  }

  /**
   * Declares each of the vehicles as it is (item 63, VEH-38). Every one goes
   * through `declareRecorded`, in its own transaction, so the scope check, the
   * plate rule, and the audit event (one per vehicle) are the single-vehicle
   * ones, and a refusal skips that vehicle and not the rest.
   */
  async declareMany(
    actor: ActorContext,
    vehicleIds: readonly string[],
  ): Promise<DeclareManyVehiclesResult> {
    let declared = 0;
    const skipped: DeclareManyVehiclesResult['skipped'] = [];
    for (const id of vehicleIds) {
      try {
        await this.declareRecorded(actor, id, {});
        declared += 1;
      } catch (error) {
        skipped.push(await this.skipped(id, error));
      }
    }
    return { declared, skipped };
  }

  /**
   * What to tell the caller about a vehicle that was not declared. Called only
   * after `declareRecorded` has refused, so a conflict means the caller's scope
   * was already passed and the plate may be named.
   */
  private async skipped(
    id: string,
    error: unknown,
  ): Promise<DeclareManyVehiclesResult['skipped'][number]> {
    if (error instanceof NotFoundException || error instanceof ForbiddenException) {
      return { id, plate: null, reason: 'NOT_FOUND' };
    }
    const row = await this.prisma.vehicle.findUnique({
      where: { id },
      select: { plateNumberDisplay: true, status: true, declaredAt: true },
    });
    if (!row || !(error instanceof ConflictException)) {
      return { id, plate: row?.plateNumberDisplay ?? null, reason: 'FAILED' };
    }
    const reason =
      row.declaredAt !== null
        ? 'ALREADY_DECLARED'
        : !isDeclarable(row.status as DeclarationStatus)
          ? 'LEFT_REGISTER'
          : 'PLATE_ACTIVE_ELSEWHERE';
    return { id, plate: row.plateNumberDisplay, reason };
  }

  /**
   * Declares the same row (Decision 6.5). Stamps `declaredAt`, moves the row to
   * the declaring organisation, and applies whatever descriptive fields the
   * declaration supplied. Nothing is required but the vehicle: a route type, an
   * owner, and a chassis number are optional (VEH-38). A vehicle on record
   * becomes ACTIVE; a suspended or disputed one keeps its status
   * (`statusOnDeclaring`), so declaring never lifts a suspension.
   */
  private async promote(
    actor: ActorContext,
    recorded: RecordedVehicle,
    destination: DeclaringOrganisation,
    fields: PromotionFields,
  ): Promise<SummaryRow> {
    const from = recorded.status as DeclarationStatus;
    const to = statusOnDeclaring(from);
    if (to !== from) {
      this.assertTransition(from, to);
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const { notes, ...descriptive } = fields;
        const vehicle = await tx.vehicle.update({
          where: { id: recorded.id },
          data: {
            ...this.descriptiveFields(descriptive),
            // Appended, never replaced: a migrated record's notes carry the
            // legacy status MIG-06 has yet to rule on (plan 09).
            ...(notes
              ? {
                  notes: recorded.notes
                    ? `${recorded.notes}\n\n${notes}`
                    : notes,
                }
              : {}),
            ...(fields.routeTypeId ? { routeTypeId: fields.routeTypeId } : {}),
            ...(fields.declaredByMemberId
              ? { declaredByMemberId: fields.declaredByMemberId }
              : {}),
            branchId: destination.branchId,
            unitId: destination.unitId,
            status: to,
            declaredAt: new Date(),
            ...(fields.owner
              ? {
                  owner: {
                    upsert: {
                      create: this.ownerColumns(fields.owner),
                      update: this.ownerColumns(fields.owner),
                    },
                  },
                }
              : {}),
          },
          select: summarySelect(),
        });
        await this.recordRouteType(
          tx,
          vehicle.id,
          fields.routeTypeId,
          recorded.routeTypeId,
        );

        await this.audit.record(
          {
            action: 'vehicle.declare',
            subjectType: 'vehicle',
            subjectId: vehicle.id,
            organisationId: destination.id,
            actorUserId: actor.userId,
            before: {
              status: recorded.status,
              organisationId: recorded.organisationId,
            },
            after: {
              status: to,
              organisationId: destination.id,
              promotedFromOnRecord: from === 'ON_RECORD',
              fieldsAmended: Object.keys(fields).filter(
                (key) => fields[key as keyof PromotionFields] !== undefined,
              ),
            },
            requestId: actor.requestId,
            ipAddress: actor.ipAddress,
          },
          tx,
        );

        return vehicle;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        // Another declaration for this plate committed as ACTIVE between the
        // pre-check and this update.
        throw new ConflictException(
          'This plate number was declared by someone else a moment ago. Reload the vehicle to see its current state.',
        );
      }
      throw error;
    }
  }

  private async createDeclaration(
    actor: ActorContext,
    input: DeclareVehicleInput,
    organisation: DeclaringOrganisation,
    plateNumberNormalized: string,
    status: DeclarationStatus,
  ): Promise<SummaryRow> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const vehicle = await tx.vehicle.create({
          data: {
            ...this.descriptiveFields(input),
            plateNumberNormalized,
            plateNumberDisplay: input.plateNumberDisplay,
            routeTypeId: input.routeTypeId ?? null,
            declaredByMemberId: input.declaredByMemberId ?? null,
            branchId: organisation.branchId,
            unitId: organisation.unitId,
            status,
            // A disputed claim is not a declaration: it is kept, and settled by
            // dismissal. The column's now() default would stamp one, so a
            // disputed row says so explicitly (item 59 follow-up).
            ...(status === 'DISPUTED' ? { declaredAt: null } : {}),
            ...(input.owner
              ? { owner: { create: this.ownerColumns(input.owner) } }
              : {}),
          },
          select: summarySelect(),
        });
        await this.recordRouteType(tx, vehicle.id, input.routeTypeId, null);

        await this.audit.record(
          {
            action: 'vehicle.declare',
            subjectType: 'vehicle',
            subjectId: vehicle.id,
            organisationId: organisation.id,
            actorUserId: actor.userId,
            after: { plateNumberNormalized, status },
            requestId: actor.requestId,
            ipAddress: actor.ipAddress,
          },
          tx,
        );

        return vehicle;
      });
    } catch (error) {
      if (
        status === 'ACTIVE' &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        // Lost the race: another declaration for this plate committed as
        // ACTIVE between our pre-check and this insert. Record this one as
        // DISPUTED instead of surfacing a 500 for an outcome PRD §23.9
        // already has a defined answer for.
        return this.createDeclaration(
          actor,
          input,
          organisation,
          plateNumberNormalized,
          'DISPUTED',
        );
      }
      throw error;
    }
  }

  /**
   * What the caller may do about amending a vehicle (item 62, VEH-40). An
   * imported vehicle is amended at any time by a holder of
   * `vehicle.update_imported`, and once only by anyone else.
   */
  private async editRight(
    userId: string,
    vehicle: {
      path: string;
      isLegacyImport: boolean;
      importedEditedAt: Date | null;
    },
  ): Promise<{ right: ImportedEditRight; via: 'UPDATE' | 'RECORD' }> {
    const [senior, canUpdate, canRecord] = await Promise.all([
      this.permissions.can(userId, UPDATE_IMPORTED, vehicle.path),
      this.permissions.can(userId, UPDATE, vehicle.path),
      // Item 73: the one edit reaches an imported vehicle anywhere.
      canOnVehicle(this.permissions, userId, RECORD, vehicle),
    ]);
    return {
      right: importedEditRight({
        imported: vehicle.isLegacyImport,
        senior,
        canUpdate,
        canRecord,
        editUsed: vehicle.importedEditedAt !== null,
      }),
      via: canUpdate ? 'UPDATE' : 'RECORD',
    };
  }

  async update(
    actor: ActorContext,
    id: string,
    input: UpdateVehicleInput,
  ): Promise<VehicleSummary> {
    return this.amend(actor, id, input, 'UPDATE');
  }

  /**
   * The field enumerator's one edit of an imported vehicle (item 62): the same
   * amendment as `update`, reached by `vehicle.record`, and only for a vehicle
   * that came with the legacy register.
   */
  async amendImported(
    actor: ActorContext,
    id: string,
    input: UpdateVehicleInput,
  ): Promise<VehicleSummary> {
    return this.amend(actor, id, input, 'RECORD');
  }

  /**
   * Checks a plate before a vehicle is added (item 69, PRD Requirement 9.10 as
   * revised by 1.22, VEH-45). Looks at the same standing statuses `record()`
   * refuses on, so the answer agrees with what saving would do. Says no more
   * than saving's 409 would, except where the vehicle is the caller's to link:
   * then its id and plate, and still nothing about its driver, owner, or status.
   * Read-only apart from its audit event, which never holds the plate.
   */
  async checkPlate(
    actor: ActorContext,
    input: PlateCheckInput,
  ): Promise<PlateCheckResult> {
    const standing = await this.prisma.vehicle.findFirst({
      where: {
        plateNumberNormalized: normalizePlateNumber(input.plateNumberDisplay),
        status: { in: [...RECORD_BLOCKING_STATUSES] },
      },
      select: {
        id: true,
        plateNumberDisplay: true,
        declaredByMemberId: true,
        isLegacyImport: true,
        branch: { select: { id: true, path: true } },
        unit: { select: { id: true, path: true } },
      },
    });

    let result: PlateCheckResult = { onRecord: false };
    if (standing) {
      const organisation = standing.unit ?? standing.branch;
      const named = {
        id: standing.id,
        plateNumberDisplay: standing.plateNumberDisplay,
      };
      // Item 73 (VEH-48): an imported vehicle is reached wherever it sits by a
      // holder of `vehicle.record`; any other, within the caller's area.
      const vehicle = organisation
        ? { path: organisation.path, isLegacyImport: standing.isLegacyImport }
        : null;
      const reached =
        vehicle !== null &&
        (await canOnVehicle(this.permissions, actor.userId, READ, vehicle)) &&
        (await canOnVehicle(this.permissions, actor.userId, RECORD, vehicle));
      const linkable = reached && standing.declaredByMemberId === null;
      const imported = reached && standing.isLegacyImport;
      result = {
        onRecord: true,
        linkable: linkable ? named : null,
        imported: imported ? named : null,
      };
    }

    await this.audit.record({
      action: 'vehicle.plate_check',
      subjectType: 'vehicle',
      subjectId: standing?.id ?? null,
      actorUserId: actor.userId,
      after: {
        onRecord: result.onRecord,
        linkable: result.onRecord ? result.linkable !== null : false,
        imported: result.onRecord ? result.imported !== null : false,
      },
      requestId: actor.requestId,
      ipAddress: actor.ipAddress,
    });
    return result;
  }

  /**
   * Links a member as the driver of a vehicle that has none (item 70, PRD
   * Requirement 9.11 as revised by 1.22, VEH-46). Needs `vehicle.record` over
   * the vehicle, imported or not. It spends none of item 62's one edit and
   * never replaces a driver: changing one stays with `update`.
   *
   * The member must be one the caller may read. One that does not exist and
   * one outside their scope answer the same 404; one not active answers 409.
   * The vehicle's status is not looked at: refusing by it would give the status
   * away (VEH-43).
   */
  async linkDriver(
    actor: ActorContext,
    id: string,
    input: LinkDriverInput,
  ): Promise<VehicleSummary> {
    const vehicle = await this.loadVisible(actor.userId, id);
    // Item 73: an imported vehicle's driver may be linked from anywhere.
    if (!(await canOnVehicle(this.permissions, actor.userId, RECORD, vehicle))) {
      throw new ForbiddenException();
    }
    if (vehicle.declaredByMemberId !== null) {
      throw new ConflictException();
    }

    const member = await this.prisma.member.findUnique({
      where: { id: input.memberId },
      select: { status: true, organisation: { select: { path: true } } },
    });
    if (
      !member ||
      !(await this.permissions.can(
        actor.userId,
        MEMBER_READ,
        member.organisation.path,
      ))
    ) {
      throw new NotFoundException();
    }
    if (member.status !== 'ACTIVE') {
      throw new ConflictException();
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      // One statement: two officers linking at once cannot both succeed, and a
      // driver linked since the check above is never replaced.
      const linked = await tx.vehicle.updateMany({
        where: { id, declaredByMemberId: null },
        data: { declaredByMemberId: input.memberId },
      });
      if (linked.count === 0) {
        throw new ConflictException();
      }
      await this.audit.record(
        {
          action: 'vehicle.link_driver',
          subjectType: 'vehicle',
          subjectId: id,
          organisationId: vehicle.organisationId,
          actorUserId: actor.userId,
          before: { declaredByMemberId: null },
          after: { declaredByMemberId: input.memberId },
          requestId: actor.requestId,
          ipAddress: actor.ipAddress,
        },
        tx,
      );
      return tx.vehicle.findUniqueOrThrow({
        where: { id },
        select: summarySelect(),
      });
    });

    return this.summaryFor(actor.userId, updated);
  }

  private async amend(
    actor: ActorContext,
    id: string,
    input: UpdateVehicleInput,
    via: 'UPDATE' | 'RECORD',
  ): Promise<VehicleSummary> {
    const vehicle = await this.loadVisible(actor.userId, id);
    if (via === 'UPDATE') {
      await this.require(actor.userId, UPDATE, vehicle.path);
    } else if (
      // Item 73: the one edit reaches an imported vehicle anywhere.
      !(await canOnVehicle(this.permissions, actor.userId, RECORD, vehicle))
    ) {
      throw new ForbiddenException();
    }
    if (via === 'RECORD' && !vehicle.isLegacyImport) {
      throw new ConflictException();
    }
    const { right } = await this.editRight(actor.userId, vehicle);
    if (right === 'NONE') {
      // The one edit of an imported vehicle is used.
      throw new ConflictException();
    }

    // VEH-48 (3): the one edit may give an imported vehicle a unit, while it has
    // none, within the branch it is already in. Nothing else moves it.
    let settingUnit = false;
    let destination: DeclaringOrganisation | null = null;
    if (input.organisationId) {
      const target = await this.prisma.organisation.findUnique({
        where: { id: input.organisationId },
        select: { level: true, path: true },
      });
      settingUnit =
        right === 'ONCE' &&
        target !== null &&
        vehicle.branch !== null &&
        unitMayBeSet({
          hasUnit: vehicle.unit !== null,
          branchPath: vehicle.branch.path,
          targetLevel: target.level,
          targetPath: target.path,
        });
    }
    if (
      right === 'ONCE' &&
      FIELDS_LOCKED_TO_ONE_EDIT.some(
        (field) =>
          input[field] !== undefined &&
          !(field === 'organisationId' && settingUnit),
      )
    ) {
      throw new ForbiddenException();
    }

    if (input.organisationId) {
      destination = await this.resolveDeclaringOrganisation(
        input.organisationId,
      );
      if (!settingUnit) {
        // Moving a vehicle into another branch or unit needs the permission
        // there too — a move checks both ends, the same reason moving an
        // organisation node itself does.
        await this.require(actor.userId, UPDATE, destination.path);
      }
    }

    const plateNumberNormalized = input.plateNumberDisplay
      ? normalizePlateNumber(input.plateNumberDisplay)
      : undefined;

    if (input.declaredByMemberId) {
      await this.requireMemberExists(input.declaredByMemberId);
    }
    if (input.routeTypeId) {
      await this.requireRouteType(input.routeTypeId);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (right === 'ONCE') {
        // One statement claims the edit, so two officers saving at once cannot
        // both have it. A loser rolls back with nothing written.
        const claimed = await tx.vehicle.updateMany({
          where: { id, importedEditedAt: null },
          data: { importedEditedAt: new Date() },
        });
        if (claimed.count === 0) {
          throw new ConflictException();
        }
      }
      const result = await tx.vehicle.update({
        where: { id },
        data: {
          ...(plateNumberNormalized
            ? {
                plateNumberNormalized,
                plateNumberDisplay: input.plateNumberDisplay,
              }
            : {}),
          ...(input.routeTypeId !== undefined
            ? { routeTypeId: input.routeTypeId }
            : {}),
          ...(input.vehicleCategoryId !== undefined
            ? { vehicleCategoryId: input.vehicleCategoryId }
            : {}),
          ...(input.make !== undefined ? { make: input.make } : {}),
          ...(input.model !== undefined ? { model: input.model } : {}),
          ...(input.color !== undefined ? { color: input.color } : {}),
          ...(input.chassisVinRestricted !== undefined
            ? { chassisVinRestricted: input.chassisVinRestricted }
            : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.declaredByMemberId !== undefined
            ? { declaredByMemberId: input.declaredByMemberId }
            : {}),
          ...(input.owner
            ? {
                owner: {
                  upsert: {
                    create: this.ownerColumns(input.owner),
                    update: this.ownerColumns(input.owner),
                  },
                },
              }
            : {}),
          ...(destination
            ? { branchId: destination.branchId, unitId: destination.unitId }
            : {}),
        },
        select: summarySelect(),
      });
      await this.recordRouteType(
        tx,
        id,
        input.routeTypeId,
        vehicle.routeTypeId,
      );

      await this.audit.record(
        {
          action: 'vehicle.update',
          subjectType: 'vehicle',
          subjectId: id,
          organisationId: destination?.id ?? vehicle.organisationId,
          actorUserId: actor.userId,
          after: {
            fieldsAmended: Object.keys(input),
            ...(vehicle.isLegacyImport ? { editRight: right } : {}),
          },
          requestId: actor.requestId,
          ipAddress: actor.ipAddress,
        },
        tx,
      );

      return result;
    });

    return this.summaryFor(actor.userId, updated);
  }

  /**
   * `ACTIVE`, `SUSPENDED`, `RETIRED` only — see `setDeclarationStatusSchema`.
   *
   * Needs `vehicle.declare` as well as `vehicle.suspend` (VEH-28). Only a
   * holder of `vehicle.declare` may see a declaration status, and changing one
   * would show it: the transition refused or accepted says what it was.
   */
  async setStatus(
    actor: ActorContext,
    id: string,
    input: SetDeclarationStatusInput,
  ): Promise<{ id: string; status: string }> {
    const vehicle = await this.loadVisible(actor.userId, id);
    await this.require(actor.userId, SUSPEND, vehicle.path);
    await this.require(actor.userId, DECLARE, vehicle.path);

    // Item 57 — an undeclared vehicle may be suspended or retired, lifting a
    // suspension returns it to what it was, and only declaring makes it ACTIVE.
    const from = vehicle.status as DeclarationStatus;
    let to: DeclarationStatus;
    try {
      to = statusChangeTarget(from, input.status, vehicle.declaredAt !== null);
    } catch (error) {
      if (error instanceof InvalidDeclarationTransitionError) {
        throw new ConflictException(error.message);
      }
      throw error;
    }
    this.assertTransition(from, to);

    return this.applyStatus(actor, vehicle, to, input.reason);
  }

  /**
   * Item 60 (VEH-39) — undeclares a declared vehicle. It stops counting in the
   * external total (`declaredAt` is cleared) and changes nothing else: an
   * active vehicle returns to `ON_RECORD`, a suspended or disputed one keeps its
   * status, its sticker still verifies, and its history stays. Declaring it
   * again stamps a new `declaredAt`, so it counts only from then.
   *
   * Scope before status, as `declareRecorded` does (VEH-28): answering 409
   * first would tell an undeclarer from another area whether a vehicle is
   * declared. Needs `vehicle.declare`, which only the super administrator holds.
   */
  async undeclare(
    actor: ActorContext,
    id: string,
    input: UndeclareVehicleInput,
  ): Promise<VehicleSummary> {
    const vehicle = await this.loadVisible(actor.userId, id);
    await this.require(actor.userId, DECLARE, vehicle.path);

    const from = vehicle.status as DeclarationStatus;
    if (!isUndeclarable(from) || vehicle.declaredAt === null) {
      throw new ConflictException(
        'This vehicle is not declared, or has left the register.',
      );
    }
    const to = statusOnUndeclaring(from);
    if (to !== from) {
      this.assertTransition(from, to);
    }

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const row = await tx.vehicle.update({
          where: { id },
          data: { status: to, declaredAt: null },
          select: summarySelect(),
        });
        await this.audit.record(
          {
            action: 'vehicle.undeclare',
            subjectType: 'vehicle',
            subjectId: id,
            organisationId: vehicle.organisationId,
            actorUserId: actor.userId,
            before: {
              status: from,
              declaredAt: vehicle.declaredAt?.toISOString() ?? null,
            },
            after: { status: to, declaredAt: null },
            reason: input.reason,
            requestId: actor.requestId,
            ipAddress: actor.ipAddress,
          },
          tx,
        );
        return row;
      });
      return await this.summaryFor(actor.userId, updated);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        // Another record for this plate went on record between the read and
        // the update (`vehicle_one_on_record_per_plate`).
        throw new ConflictException(
          'This plate number changed a moment ago. Reload the vehicle to see its current state.',
        );
      }
      throw error;
    }
  }

  /**
   * `DISPUTED -> ARCHIVED` only. See the class doc for what this does not do.
   * Needs `vehicle.declare` too, for `setStatus`'s reason.
   */
  async dismissDispute(
    actor: ActorContext,
    id: string,
    input: DismissDisputeInput,
  ): Promise<{ id: string; status: string }> {
    const vehicle = await this.loadVisible(actor.userId, id);
    await this.require(actor.userId, RESOLVE_DISPUTE, vehicle.path);
    await this.require(actor.userId, DECLARE, vehicle.path);

    this.assertTransition(vehicle.status as DeclarationStatus, 'ARCHIVED');

    return this.applyStatus(actor, vehicle, 'ARCHIVED', input.reason);
  }

  /** Translates an illegal transition into 409, matching `card.service.ts` and `membership.service.ts`. */
  private assertTransition(from: DeclarationStatus, to: DeclarationStatus): void {
    try {
      assertDeclarationTransition(from, to);
    } catch (error) {
      if (error instanceof InvalidDeclarationTransitionError) {
        throw new ConflictException(error.message);
      }
      throw error;
    }
  }

  private async applyStatus(
    actor: ActorContext,
    vehicle: { id: string; status: string; organisationId: string },
    status: DeclarationStatus,
    reason: string,
  ): Promise<{ id: string; status: string }> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.vehicle.update({
        where: { id: vehicle.id },
        data: {
          status,
          // PAY-19 — the levy stops after the month of retirement, which is
          // terminal, so this is stamped once.
          ...(status === 'RETIRED' ? { retiredAt: new Date() } : {}),
        },
        select: { id: true, status: true },
      });

      await this.audit.record(
        {
          action: 'vehicle.status_change',
          subjectType: 'vehicle',
          subjectId: vehicle.id,
          organisationId: vehicle.organisationId,
          actorUserId: actor.userId,
          before: { status: vehicle.status },
          after: { status },
          reason,
          requestId: actor.requestId,
          ipAddress: actor.ipAddress,
        },
        tx,
      );

      return updated;
    });
  }

  // --- Helpers -----------------------------------------------------------------

  /** The outermost scopes in which the user holds a permission. */
  private scopesHolding(
    assignments: PermissionAssignments,
    permission: string,
  ): string[] {
    return outermostScopes(
      listEffectivePermissions(assignments)
        .filter((entry) => entry.permission === permission)
        .map((entry) => entry.scopePath),
    );
  }

  /**
   * A query condition matching vehicles inside any of the scopes, judged by
   * the unit's path when the vehicle has a unit and the branch's otherwise.
   */
  private withinScopes(scopes: readonly string[]): Prisma.VehicleWhereInput {
    return {
      OR: scopes.flatMap((scope) => [
        { unitId: { not: null }, unit: { path: { startsWith: scope } } },
        { unitId: null, branch: { path: { startsWith: scope } } },
      ]),
    };
  }

  private pathOf(row: SummaryRow): string {
    const path = row.unit?.path ?? row.branch?.path;
    if (!path) {
      // Every vehicle is created with a branch or a unit.
      throw new Error('A vehicle record carries no organisation.');
    }
    return path;
  }

  /** A summary for this user, with the declaration status only if they may see it. */
  private async summaryFor(
    userId: string,
    row: SummaryRow,
  ): Promise<VehicleSummary> {
    return this.toSummary(
      row,
      await this.permissions.can(userId, DECLARE, this.pathOf(row)),
    );
  }

  /**
   * Loads a vehicle the caller may read, or 404 — identical to "does not
   * exist" so an out-of-scope identifier cannot be enumerated.
   */
  private async loadVisible(userId: string, id: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
      include: {
        vehicleCategory: { select: { id: true, code: true, label: true } },
        routeType: { select: { id: true, code: true, label: true } },
        branch: {
          select: { id: true, name: true, level: true, path: true, isActive: true },
        },
        unit: {
          select: { id: true, name: true, level: true, path: true, isActive: true },
        },
        declaredByMember: {
          select: { id: true, surname: true, firstName: true },
        },
        owner: {
          select: { ownerName: true, ownerPhone: true, ownerAddress: true },
        },
      },
    });
    if (!vehicle) {
      throw new NotFoundException();
    }
    const organisation = vehicle.unit ?? vehicle.branch;
    if (!organisation) {
      throw new NotFoundException();
    }
    const inArea = await this.permissions.can(userId, READ, organisation.path);
    // Item 73 (VEH-48): an imported vehicle is reached by any holder of
    // `vehicle.record`, wherever it sits.
    const allowed =
      inArea ||
      (await canOnVehicle(this.permissions, userId, READ, {
        path: organisation.path,
        isLegacyImport: vehicle.isLegacyImport,
      }));
    if (!allowed) {
      throw new NotFoundException();
    }
    return {
      ...vehicle,
      path: organisation.path,
      organisationId: organisation.id,
      organisationIsActive: organisation.isActive,
      /** Reached only because it is imported: outside the caller's area. */
      beyondArea: !inArea,
    };
  }

  /**
   * The ON_RECORD row for a plate, with the path its scope is judged by.
   * Deliberately not scope-filtered: `declare()` must know a record exists
   * even outside the caller's area, so it refuses rather than duplicates.
   */
  private async findRecorded(where: {
    plateNumberNormalized: string;
  }): Promise<(RecordedVehicle & { path: string }) | null> {
    const row = await this.prisma.vehicle.findFirst({
      // Not yet declared, and not retired or archived: on record, or suspended
      // before it was declared (item 59).
      where: {
        ...where,
        status: { in: ['ON_RECORD', 'SUSPENDED'] },
        declaredAt: null,
      },
      select: {
        id: true,
        status: true,
        routeTypeId: true,
        declaredByMemberId: true,
        notes: true,
        branch: { select: { id: true, path: true } },
        unit: { select: { id: true, path: true } },
      },
    });
    if (!row) {
      return null;
    }
    const organisation = row.unit ?? row.branch;
    if (!organisation) {
      throw new Error('A vehicle record carries no organisation.');
    }
    return {
      id: row.id,
      status: row.status,
      organisationId: organisation.id,
      path: organisation.path,
      routeTypeId: row.routeTypeId,
      declaredByMemberId: row.declaredByMemberId,
      notes: row.notes,
    };
  }

  /**
   * The branch or unit a vehicle goes to: the one named, or else the officer's
   * own (item 59, VEH-38) — the one branch or unit at which a role of theirs
   * holds `permission`. An officer with none, or with several, is asked to
   * choose; it is never guessed.
   */
  private async organisationOrOwn(
    userId: string,
    organisationId: string | undefined,
    permission: string,
  ): Promise<DeclaringOrganisation> {
    if (organisationId) {
      return this.resolveDeclaringOrganisation(organisationId);
    }
    const where = {
      userId,
      organisation: { level: { in: ['BRANCH', 'UNIT'] }, isActive: true },
    } satisfies Prisma.UserRoleAssignmentWhereInput;
    const select = {
      organisation: { select: { id: true, path: true } },
    } as const;
    const [roles, grants, assignments] = await Promise.all([
      this.prisma.userRoleAssignment.findMany({ where, select }),
      this.prisma.userPermissionGrant.findMany({ where, select }),
      this.permissions.loadAssignments(userId),
    ]);
    const own = new Set(
      [...roles, ...grants]
        .filter(
          (row) =>
            decidePermission(assignments, {
              permission,
              subjectPath: row.organisation.path,
            }).allowed,
        )
        .map((row) => row.organisation.id),
    );
    if (own.size !== 1) {
      throw new BadRequestException('Choose the branch or unit for this vehicle.');
    }
    return this.resolveDeclaringOrganisation([...own][0]!);
  }

  /**
   * Resolves the branch or unit a vehicle is recorded or declared against,
   * and the `Vehicle.branchId`/`unitId` pair it implies. A unit's branch is
   * its direct parent — the hierarchy never skips a level (item 04).
   */
  private async resolveDeclaringOrganisation(
    organisationId: string,
  ): Promise<DeclaringOrganisation> {
    const organisation = await this.prisma.organisation.findUnique({
      where: { id: organisationId },
    });
    if (!organisation) {
      throw new NotFoundException();
    }
    if (organisation.level === 'UNIT') {
      if (!organisation.parentId) {
        throw new ConflictException('That unit has no parent branch.');
      }
      return {
        id: organisation.id,
        path: organisation.path,
        isActive: organisation.isActive,
        branchId: organisation.parentId,
        unitId: organisation.id,
      };
    }
    if (organisation.level === 'BRANCH') {
      return {
        id: organisation.id,
        path: organisation.path,
        isActive: organisation.isActive,
        branchId: organisation.id,
        unitId: null,
      };
    }
    throw new ConflictException(
      `A vehicle is declared against a branch or unit, not a ${organisation.level.toLowerCase()}.`,
    );
  }

  /**
   * An officer recording or declaring a vehicle need not hold `member.read`
   * in the member's own scope to attach them — the officer is recording who
   * operates the vehicle in their own branch or unit, not reading that
   * member's file. Existence is all that is checked, so a pending applicant
   * qualifies (Requirement 9.10); a non-existent id answers 404 rather than
   * silently writing a dangling foreign key.
   */
  private async requireMemberExists(memberId: string): Promise<void> {
    const member = await this.prisma.member.findUnique({
      where: { id: memberId },
      select: { id: true },
    });
    if (!member) {
      throw new NotFoundException('No such member.');
    }
  }

  /** A route type must exist and be offered for new records (master data, §23.4). */
  private async requireRouteType(routeTypeId: string | undefined): Promise<void> {
    if (!routeTypeId) {
      return;
    }
    const routeType = await this.prisma.routeType.findUnique({
      where: { id: routeTypeId },
      select: { isActive: true },
    });
    if (!routeType || !routeType.isActive) {
      throw new BadRequestException('Choose one of the listed route types.');
    }
  }

  /** The optional descriptive columns, set only where supplied. */
  private descriptiveFields(input: {
    vehicleCategoryId?: string;
    make?: string;
    model?: string;
    color?: string;
    chassisVinRestricted?: string;
    notes?: string;
  }) {
    return {
      ...(input.vehicleCategoryId !== undefined
        ? { vehicleCategoryId: input.vehicleCategoryId }
        : {}),
      ...(input.make !== undefined ? { make: input.make } : {}),
      ...(input.model !== undefined ? { model: input.model } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.chassisVinRestricted !== undefined
        ? { chassisVinRestricted: input.chassisVinRestricted }
        : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    };
  }

  /** Only what was given: an amendment never blanks an owner detail (VEH-38). */
  private ownerColumns(owner: VehicleOwnerInput) {
    return {
      ...(owner.name ? { ownerName: owner.name } : {}),
      ...(owner.phone ? { ownerPhone: owner.phone } : {}),
      ...(owner.address ? { ownerAddress: owner.address } : {}),
    };
  }

  /**
   * `QUESTIONS.md` PAY-19 — appends to the route type history when a route
   * type is set or changed, in the transaction that changes it, so a levy
   * month already due keeps the route type it fell due under.
   */
  private async recordRouteType(
    tx: Prisma.TransactionClient,
    vehicleId: string,
    routeTypeId: string | null | undefined,
    previousRouteTypeId: string | null,
  ): Promise<void> {
    if (!routeTypeId || routeTypeId === previousRouteTypeId) {
      return;
    }
    await tx.vehicleRouteTypeChange.create({
      data: { vehicleId, routeTypeId, previousRouteTypeId },
    });
  }

  private async require(
    userId: string,
    permission: string,
    path: string,
  ): Promise<void> {
    if (!(await this.permissions.can(userId, permission, path))) {
      throw new ForbiddenException();
    }
  }

  /**
   * Every field named, nothing spread. The organisation is copied field by
   * field because the row carries its materialised path, which is never
   * returned (item 04).
   */
  private toSummary(row: SummaryRow, showDeclaration: boolean): VehicleSummary {
    const organisation = row.unit ?? row.branch;
    if (!organisation) {
      // Structurally impossible: every vehicle is created with a branch or a
      // unit. Not a caller error, so not a NotFoundException.
      throw new Error('A vehicle record carries no organisation.');
    }
    return {
      id: row.id,
      plateNumberDisplay: row.plateNumberDisplay,
      // VEH-28 — only for a holder of `vehicle.declare` over this vehicle.
      ...(showDeclaration
        ? {
            status: row.status,
            // ON_RECORD rows carry no declaration date (Decision 6.5) — null,
            // not a fabricated timestamp.
            declaredAt: row.declaredAt?.toISOString() ?? null,
          }
        : {}),
      isLegacyImport: row.isLegacyImport,
      vehicleCategory: row.vehicleCategory,
      routeType: row.routeType,
      organisation: {
        id: organisation.id,
        name: organisation.name,
        level: organisation.level,
      },
      declaredByMember: row.declaredByMember,
    };
  }
}
