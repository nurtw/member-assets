import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { AppModule } from './../src/app.module.js';
import {
  generateApiToken,
  hashApiToken,
} from './../src/api-client/api-token.js';
import { AllExceptionsFilter } from './../src/common/all-exceptions.filter.js';

/**
 * Adding vehicles from outside, end to end (item 77, PRD Requirement 12.12,
 * `plans/77-external-onboarding.md`).
 *
 * The assertions that carry weight:
 *
 * - only a token holding `vehicle:onboard` reaches any of the routes;
 * - a vehicle added is active and declared in the unit, with its driver an
 *   active member, and takes no declaration turn;
 * - a duplicate plate is refused as one, and nothing at all is written;
 * - a driver already a member is linked, and the answer does not say so;
 * - `driver_name` reaches only a profile that names it;
 * - no answer says anything of declaring.
 */

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? '' }),
});

const TAG = 'e2e-fixture-onboard';
const DRIVER_PROFILE = 'E2E_ONBOARD_DRIVER';
const LIMITS_CODE = 'E2E_ONBOARD_LIMITS';
const GENEROUS_LIMITS = {
  verificationPerMinute: 6000,
  aggregatePerMinute: 6000,
  burst: 1000,
  hourlyQuota: null,
  dailyQuota: 10_000_000,
  windowMinutes: 10,
  forgeryThreshold: 100_000,
  missThreshold: 1_000_000,
  missPercent: 100,
  sequenceThreshold: 100_000,
  sequenceReach: 1,
  pauseMinutes: 1,
};

/** Synthetic telephone numbers, as sent and as stored. */
const sent = (n: number) => `080000077${String(n).padStart(2, '0')}`;
const held = (n: number) => `+23480000077${String(n).padStart(2, '0')}`;

describe('Adding vehicles from outside (e2e)', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
  const keyBefore = process.env.IDENTITY_ENCRYPTION_KEY;

  const ids: Record<string, string> = {};
  const tokens: Record<string, string> = {};
  const clients: Record<string, string> = {};
  /** Every answer, for the check that none speaks of declaring. */
  const answers: string[] = [];

  beforeAll(async () => {
    process.env.IDENTITY_ENCRYPTION_KEY = `e2e-identity-key-${randomUUID()}`;
    await cleanUp();

    async function organisation(
      key: string,
      level: 'COUNCIL' | 'ZONE' | 'BRANCH' | 'UNIT',
      parent: string | null,
      isActive = true,
    ) {
      const row = await prisma.organisation.create({
        data: {
          name: `${key} ${TAG}`,
          level,
          isActive,
          parentId: parent ? ids[parent] : null,
          path: `placeholder-${key}-${randomUUID()}`,
        },
      });
      const above = parent
        ? (
            await prisma.organisation.findUniqueOrThrow({
              where: { id: ids[parent]! },
            })
          ).path
        : '/';
      await prisma.organisation.update({
        where: { id: row.id },
        data: { path: `${above}${row.id}/` },
      });
      ids[key] = row.id;
    }
    await organisation('council', 'COUNCIL', null);
    await organisation('zone', 'ZONE', 'council');
    await organisation('branch', 'BRANCH', 'zone');
    await organisation('unit', 'UNIT', 'branch');
    await organisation('closed', 'UNIT', 'branch', false);

    const member = await prisma.member.create({
      data: {
        surname: 'Existingdriver',
        firstName: 'Ada',
        organisationId: ids.unit!,
        status: 'ACTIVE',
        membershipNumber: `${TAG}-existing`,
        contact: {
          create: { phone: held(1), residentialAddress: '1 Fixture Road' },
        },
      },
    });
    ids.member = member.id;
    await prisma.vehicle.create({
      data: {
        plateNumberDisplay: 'E2EONB-HELD',
        plateNumberNormalized: 'E2EONBHELD',
        branchId: ids.branch!,
        unitId: ids.unit!,
        status: 'ON_RECORD',
        declaredAt: null,
        declaredByMemberId: member.id,
      },
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
    server = app.getHttpServer();

    await prisma.rateLimitProfile.create({
      data: { code: LIMITS_CODE, label: 'E2E generous', ...GENEROUS_LIMITS },
    });
    const withDriver = await prisma.disclosureProfile.create({
      data: {
        code: DRIVER_PROFILE,
        label: 'Plate, branch, and driver',
        fields: {
          create: ['plate_number', 'organizational_unit', 'driver_name'].map(
            (fieldPath) => ({ fieldPath }),
          ),
        },
      },
    });
    const minimal = await prisma.disclosureProfile.findUniqueOrThrow({
      where: { code: 'MINIMAL_VERIFICATION' },
    });

    async function client(
      key: string,
      profileId: string,
      scopes: readonly string[],
    ) {
      const row = await prisma.apiClient.create({
        data: {
          organisationName: `${key} ${TAG}`,
          status: 'ACTIVE',
          businessPurpose: 'End-to-end fixture for adding vehicles.',
          technicalContactName: 'Fixture contact',
          technicalContactEmail: 'fixture@example.test',
          agreementReference: 'DSA/E2E',
          agreementDate: new Date('2026-12-01T00:00:00Z'),
          approvedAt: new Date(),
          disclosureProfileId: profileId,
          rateLimitProfile: LIMITS_CODE,
          allowedIpRanges: [],
          scopes: { create: scopes.map((scope) => ({ scope })) },
        },
      });
      const generated = generateApiToken();
      expect(hashApiToken(generated.token)).toBe(generated.hash);
      await prisma.apiToken.create({
        data: {
          clientId: row.id,
          tokenHash: generated.hash,
          tokenPrefix: generated.prefix,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });
      tokens[key] = generated.token;
      clients[key] = row.id;
    }
    await client('ministry', withDriver.id, ['vehicle:onboard']);
    await client('terse', minimal.id, ['vehicle:onboard']);
    await client('verifier', withDriver.id, ['vehicle:verify:plate']);
  });

  afterAll(async () => {
    if (keyBefore === undefined) delete process.env.IDENTITY_ENCRYPTION_KEY;
    else process.env.IDENTITY_ENCRYPTION_KEY = keyBefore;
    await cleanUp();
    await app.close();
    await prisma.$disconnect();
  });

  const headers = (who: string) => ({
    Authorization: `Bearer ${tokens[who]}`,
    'X-Request-ID': `${TAG}-${randomUUID()}`,
  });

  async function post(path: string, body: object, who = 'ministry') {
    const response = await request(server)
      .post(`/api/v1/onboarding/${path}`)
      .set(headers(who))
      .send(body);
    answers.push(response.text);
    return response;
  }

  const search = (plate: string, who = 'ministry') =>
    post('vehicles/search', { plate_number: plate }, who);

  function addition(plate: string, phone: number, extra: object = {}) {
    return {
      unit_id: ids.unit!,
      vehicle: { plate_number: plate },
      driver: {
        surname: 'Newdriver',
        first_name: 'Chidi',
        residential_address: '2 Fixture Road, Awka',
        state_of_origin: 'Anambra',
        phone: sent(phone),
      },
      next_of_kin: { full_name: 'Fixture Kin', phone: sent(90) },
      ...extra,
    };
  }

  const add = (body: object) => post('vehicles', body);

  function vehicleBy(plate: string) {
    return prisma.vehicle.findMany({ where: { plateNumberNormalized: plate } });
  }

  function membersWith(phone: number) {
    return prisma.member.findMany({
      where: { contact: { phone: held(phone) } },
      include: { application: true, contact: true, nextOfKin: true },
    });
  }

  describe('the scope', () => {
    it('refuses every route to a token without vehicle:onboard', async () => {
      await request(server)
        .get('/api/v1/onboarding/options')
        .set(headers('verifier'))
        .expect(403);
      expect((await search('E2EONB-HELD', 'verifier')).status).toBe(403);
      expect(
        (await post('vehicles', addition('E2EONB-X1', 2), 'verifier')).status,
      ).toBe(403);
      expect(await vehicleBy('E2EONBX1')).toHaveLength(0);
    });
  });

  describe('options', () => {
    it('lists active units with their branch and zone, and the codes', async () => {
      const response = await request(server)
        .get('/api/v1/onboarding/options')
        .set(headers('ministry'))
        .expect(200);
      const mine = response.body.units.filter((unit: { name: string }) =>
        unit.name.endsWith(TAG),
      );
      expect(mine).toEqual([
        {
          unit_id: ids.unit,
          name: `unit ${TAG}`,
          branch: `branch ${TAG}`,
          zone: `zone ${TAG}`,
        },
      ]);
      expect(response.body.vehicle_categories.length).toBeGreaterThan(0);
      expect(
        response.body.route_types.map((type: { code: string }) => type.code),
      ).toContain('INTERCITY');
    });
  });

  describe('searching by plate', () => {
    it('says a plate is not on the register, with no field', async () => {
      const response = await search('E2EONB-NONE');
      expect(response.status).toBe(200);
      expect(Object.keys(response.body).sort()).toEqual([
        'request_id',
        'result',
        'searched_at',
      ]);
      expect(response.body.result).toBe('NOT_ON_REGISTER');
    });

    it('gives the driver’s name only to a profile that names it', async () => {
      const named = await search('e2eonb held');
      expect(named.body).toMatchObject({
        result: 'ON_REGISTER',
        plate_number: 'E2EONB-HELD',
        organizational_unit: `unit ${TAG}`,
        driver_name: 'Ada Existingdriver',
      });

      const terse = await search('E2EONB-HELD', 'terse');
      expect(terse.body.result).toBe('ON_REGISTER');
      expect(terse.body).not.toHaveProperty('driver_name');
      expect(terse.body).not.toHaveProperty('plate_number');
    });

    it('is audited with the organisation as the actor, and logged', async () => {
      await search('E2EONB-HELD');
      const event = await prisma.auditEvent.findFirstOrThrow({
        where: {
          action: 'onboarding.search',
          actorApiClientId: clients.ministry,
        },
        orderBy: { createdAt: 'desc' },
      });
      expect(event.actorUserId).toBeNull();
      const logged = await prisma.apiRequestLog.findFirstOrThrow({
        where: { clientId: clients.ministry, resultClass: 'ON_REGISTER' },
      });
      expect(logged.statusCode).toBe(200);
    });
  });

  describe('adding a vehicle and its driver', () => {
    it('declares the vehicle at once and registers the driver', async () => {
      const turn = await prisma.declarationTurn.findUniqueOrThrow({
        where: { id: 1 },
      });
      const response = await add(
        addition('E2EONB-NEW', 3, {
          vehicle: {
            plate_number: 'E2EONB-NEW',
            route_type: 'INTERCITY',
            make: 'Toyota',
            chassis_number: 'E2EONBVIN0001',
          },
          owner: { name: 'Fixture Owner' },
        }),
      );
      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        result: 'ADDED',
        plate_number: 'E2EONB-NEW',
        organizational_unit: `unit ${TAG}`,
      });
      expect(response.text).not.toContain('E2EONBVIN0001');

      const [driver, ...others] = await membersWith(3);
      expect(others).toHaveLength(0);
      expect(driver).toMatchObject({
        status: 'ACTIVE',
        organisationId: ids.unit,
        surname: 'Newdriver',
      });
      expect(driver!.membershipNumber).toBeTruthy();
      expect(driver!.contact!.stateOfOrigin).toBe('Anambra');
      expect(driver!.nextOfKin!.fullName).toBe('Fixture Kin');
      expect(driver!.application).toMatchObject({
        status: 'APPROVED',
        createdByUserId: null,
        registeredByApiClientId: clients.ministry,
      });
      expect(driver!.application!.reviewedAt).not.toBeNull();

      const [vehicle] = await vehicleBy('E2EONBNEW');
      expect(vehicle).toMatchObject({
        status: 'ACTIVE',
        branchId: ids.branch,
        unitId: ids.unit,
        declaredByMemberId: driver!.id,
        addedByApiClientId: clients.ministry,
        chassisVinRestricted: 'E2EONBVIN0001',
        isLegacyImport: false,
      });
      expect(vehicle!.declaredAt).not.toBeNull();
      expect(
        await prisma.vehicleRouteTypeChange.count({
          where: { vehicleId: vehicle!.id },
        }),
      ).toBe(1);

      const declared = await prisma.auditEvent.findFirstOrThrow({
        where: { action: 'vehicle.declare', subjectId: vehicle!.id },
      });
      expect(declared.actorApiClientId).toBe(clients.ministry);
      expect(declared.actorUserId).toBeNull();
      expect(JSON.stringify(declared.afterValue)).not.toContain(
        'E2EONBVIN0001',
      );
      expect(
        await prisma.auditEvent.count({
          where: {
            action: 'member.register',
            actorApiClientId: clients.ministry,
          },
        }),
      ).toBeGreaterThan(0);

      // Declared already, so it takes no turn (item 76).
      const after = await prisma.declarationTurn.findUniqueOrThrow({
        where: { id: 1 },
      });
      expect(after.taken).toBe(turn.taken);

      const found = await search('E2EONB-NEW');
      expect(found.body).toMatchObject({
        result: 'ON_REGISTER',
        driver_name: 'Chidi Newdriver',
      });
    });

    it('refuses a duplicate plate as one, writing nothing', async () => {
      const response = await add(addition('e2eonb new', 4));
      expect(response.status).toBe(409);
      expect(response.body.error.details).toEqual([
        {
          field: 'vehicle.plate_number',
          message: 'Duplicate: this plate number is already on the register.',
        },
      ]);
      expect(await membersWith(4)).toHaveLength(0);
      expect(await vehicleBy('E2EONBNEW')).toHaveLength(1);

      // A vehicle only on record is a duplicate too.
      expect((await add(addition('E2EONB-HELD', 4))).status).toBe(409);
      expect(await membersWith(4)).toHaveLength(0);
    });

    it('links a driver who is already a member, and does not say so', async () => {
      const response = await add(addition('E2EONB-LINK', 1));
      expect(response.status).toBe(201);
      expect(Object.keys(response.body).sort()).toEqual([
        'added_at',
        'organizational_unit',
        'plate_number',
        'request_id',
        'result',
      ]);
      expect(await membersWith(1)).toHaveLength(1);
      const [vehicle] = await vehicleBy('E2EONBLINK');
      expect(vehicle!.declaredByMemberId).toBe(ids.member);
    });

    it.each([
      ['a branch', () => ({ unit_id: ids.branch })],
      ['an inactive unit', () => ({ unit_id: ids.closed })],
      ['no such unit', () => ({ unit_id: randomUUID() })],
    ])('refuses %s as the unit', async (_label, extra) => {
      const response = await add(addition('E2EONB-U', 5, extra()));
      expect(response.status).toBe(404);
      expect(await vehicleBy('E2EONBU')).toHaveLength(0);
      expect(await membersWith(5)).toHaveLength(0);
    });

    it('names the field it cannot accept', async () => {
      const unknown = await add(
        addition('E2EONB-V', 6, {
          vehicle: { plate_number: 'E2EONB-V', vehicle_category: 'NOPE' },
        }),
      );
      expect(unknown.status).toBe(400);
      expect(unknown.body.error.details[0].field).toBe(
        'vehicle.vehicle_category',
      );

      const body = addition('E2EONB-V', 6);
      const { state_of_origin: _omitted, ...driver } = body.driver;
      const short = await add({ ...body, driver });
      expect(short.status).toBe(400);
      expect(short.body.error.details[0].field).toBe('driver.state_of_origin');
      expect(await vehicleBy('E2EONBV')).toHaveLength(0);
    });

    it('writes one record when the same vehicle is sent twice at once', async () => {
      const responses = await Promise.all([
        add(addition('E2EONB-TWIN', 7)),
        add(addition('E2EONB-TWIN', 7)),
      ]);
      expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
      expect(await vehicleBy('E2EONBTWIN')).toHaveLength(1);
      expect(await membersWith(7)).toHaveLength(1);
    });

    it('seals a NIN it is given, and writes nothing without the key', async () => {
      const body = addition('E2EONB-NIN', 8);
      const withNin = { ...body, driver: { ...body.driver, nin: '70000000001' } };

      const key = process.env.IDENTITY_ENCRYPTION_KEY;
      delete process.env.IDENTITY_ENCRYPTION_KEY;
      expect((await add(withNin)).status).toBe(503);
      process.env.IDENTITY_ENCRYPTION_KEY = key;
      expect(await vehicleBy('E2EONBNIN')).toHaveLength(0);
      expect(await membersWith(8)).toHaveLength(0);

      const response = await add(withNin);
      expect(response.status).toBe(201);
      expect(response.text).not.toContain('70000000001');
      const [driver] = await membersWith(8);
      const identity = await prisma.memberIdentity.findUniqueOrThrow({
        where: { memberId: driver!.id },
      });
      expect(identity.ninLastFour).toBe('0001');
    });
  });

  it('says nothing of declaring in any answer', () => {
    expect(answers.length).toBeGreaterThan(10);
    for (const answer of answers) {
      expect(answer).not.toMatch(/declar/i);
    }
  });

  async function cleanUp(): Promise<void> {
    const clientIds = (
      await prisma.apiClient.findMany({
        where: { organisationName: { contains: TAG } },
        select: { id: true },
      })
    ).map((row) => row.id);
    const orgs = await prisma.organisation.findMany({
      where: { name: { contains: TAG } },
      select: { id: true },
      orderBy: { path: 'desc' },
    });
    const orgIds = orgs.map((org) => org.id);
    const memberIds = (
      await prisma.member.findMany({
        where: { organisationId: { in: orgIds } },
        select: { id: true },
      })
    ).map((row) => row.id);
    const vehicleIds = (
      await prisma.vehicle.findMany({
        where: { branchId: { in: orgIds } },
        select: { id: true },
      })
    ).map((row) => row.id);

    await prisma.apiRequestLog.deleteMany({
      where: {
        OR: [
          { clientId: { in: clientIds } },
          { requestId: { startsWith: TAG } },
        ],
      },
    });
    await prisma.auditEvent.deleteMany({
      where: {
        OR: [
          { actorApiClientId: { in: clientIds } },
          { requestId: { startsWith: TAG } },
          { subjectId: { in: vehicleIds } },
        ],
      },
    });
    await prisma.vehicle.deleteMany({ where: { id: { in: vehicleIds } } });
    await prisma.membershipApplication.deleteMany({
      where: { memberId: { in: memberIds } },
    });
    await prisma.memberIdentity.deleteMany({
      where: { memberId: { in: memberIds } },
    });
    await prisma.member.deleteMany({ where: { id: { in: memberIds } } });
    await prisma.apiClient.deleteMany({ where: { id: { in: clientIds } } });
    await prisma.disclosureProfile.deleteMany({
      where: { code: DRIVER_PROFILE },
    });
    await prisma.rateLimitProfile.deleteMany({ where: { code: LIMITS_CODE } });
    for (const org of orgs) {
      await prisma.organisation.deleteMany({ where: { id: org.id } });
    }
  }
});
