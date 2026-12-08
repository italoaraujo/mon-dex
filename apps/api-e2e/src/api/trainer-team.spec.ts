import { INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { CatalogModule } from '@mon-dex/catalog';
import { IdentityModule } from '@mon-dex/identity';
import {
  EventPublisherModule,
  HttpExceptionFilter,
  PrismaModule,
  PrismaService,
} from '@mon-dex/shared-infra';
import { TrainerModule } from '@mon-dex/trainer';
import helmet from 'helmet';
import request from 'supertest';

function asCookieArray(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((v): v is string => typeof v === 'string');
  }
  if (typeof raw === 'string') return [raw];
  return [];
}

async function seedCatalogFixtures(prisma: PrismaService): Promise<void> {
  await prisma.catalogPokemon.deleteMany();
  await prisma.catalogEvolutionChain.deleteMany();
  await prisma.catalogAbility.deleteMany();
  await prisma.catalogType.deleteMany();

  await prisma.catalogType.create({
    data: {
      id: 12,
      slug: 'grass',
      translations: {
        create: [
          { locale: 'en', name: 'Grass' },
          { locale: 'pt-BR', name: 'Planta' },
        ],
      },
    },
  });

  const names = [
    'Bulbasaur',
    'Ivysaur',
    'Venusaur',
    'Charmander',
    'Charmeleon',
    'Charizard',
    'Squirtle',
  ];

  for (let i = 0; i < names.length; i += 1) {
    const id = i + 1;
    const name = names[i] ?? `Pokemon-${id}`;
    await prisma.catalogPokemon.create({
      data: {
        id,
        slug: name.toLowerCase(),
        heightDecimeters: 7 + i,
        weightHectograms: 69 + i * 10,
        hp: 45 + i * 5,
        attack: 49 + i * 5,
        defense: 49 + i * 5,
        specialAttack: 65 + i * 5,
        specialDefense: 65 + i * 5,
        speed: 45 + i * 5,
        spriteDefault: `https://example.invalid/sprites/${id}.png`,
        spriteArtwork: `https://example.invalid/artwork/${id}.png`,
        translations: {
          create: [
            { locale: 'en', name, genus: 'Seed', flavorText: `${name} EN` },
            {
              locale: 'pt-BR',
              name: `${name} PT`,
              genus: 'Semente',
              flavorText: `${name} PT-BR`,
            },
          ],
        },
        types: {
          create: [{ typeId: 12, slot: 1 }],
        },
      },
    });
  }
}

async function signUpTrainer(
  app: INestApplication,
  email: string,
  name: string,
): Promise<{ userId: string; cookies: string[] }> {
  const res = await request(app.getHttpServer())
    .post('/api/auth/sign-up/email')
    .send({ name, email, password: 'TrainerPassword123!' })
    .expect(200);

  return {
    userId: res.body.user.id as string,
    cookies: asCookieArray(res.headers['set-cookie']),
  };
}

describe('Trainer Team & API Security (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env['AUTH_SECURE_COOKIES'] = 'false';
    process.env['BETTER_AUTH_URL'] = 'http://127.0.0.1';
    process.env['BETTER_AUTH_SECRET'] =
      'e2e-better-auth-secret-at-least-32-chars-long';
    process.env['CORS_ORIGIN'] = 'http://localhost:3000';

    const moduleRef = await Test.createTestingModule({
      imports: [
        PrismaModule,
        EventPublisherModule,
        ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
        IdentityModule,
        CatalogModule,
        TrainerModule,
      ],
      providers: [
        {
          provide: APP_GUARD,
          useClass: ThrottlerGuard,
        },
        {
          provide: APP_FILTER,
          useExisting: HttpExceptionFilter,
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(helmet());
    app.enableCors({
      origin: ['http://localhost:3000'],
      credentials: true,
    });
    const swaggerConfig = new DocumentBuilder()
      .setTitle('MonDex API')
      .setVersion('1.0')
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
    await app.init();

    prisma = app.get(PrismaService);
    await prisma.trainerTeamSlot.deleteMany();
    await prisma.trainerTeam.deleteMany();
    await prisma.identitySession.deleteMany();
    await prisma.identityAccount.deleteMany();
    await prisma.identityVerification.deleteMany();
    await prisma.identityUser.deleteMany();
    await seedCatalogFixtures(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  it('applies Helmet headers, CORS credentials, rate limit headers, Swagger docs, and rejects unauthenticated requests with 401', async () => {
    const docsRes = await request(app.getHttpServer())
      .get('/api/docs-json')
      .set('Origin', 'http://localhost:3000')
      .expect(200);

    expect(docsRes.headers['x-content-type-options']).toBe('nosniff');
    expect(docsRes.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    );
    expect(docsRes.headers['access-control-allow-credentials']).toBe('true');
    expect(docsRes.body.paths['/api/v1/trainer/team']).toBeDefined();

    const rateLimitedRes = await request(app.getHttpServer())
      .get('/api/v1/types')
      .set('Origin', 'http://localhost:3000')
      .expect(200);
    expect(rateLimitedRes.headers['x-ratelimit-limit']).toBeDefined();

    await request(app.getHttpServer()).get('/api/v1/trainer/team').expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/trainer/team/members')
      .send({ pokemonId: 1 })
      .expect(401);
    await request(app.getHttpServer())
      .delete('/api/v1/trainer/team/members/1')
      .expect(401);
    await request(app.getHttpServer())
      .put('/api/v1/trainer/team/slots')
      .send({ pokemonIds: [1] })
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/trainer/team/merge')
      .send({ pokemonIds: [1] })
      .expect(401);
  });

  it('authenticated trainer team CRUD persists slots in PostgreSQL', async () => {
    const ash = await signUpTrainer(
      app,
      `ash.crud.${Date.now()}@pallet.town`,
      'Ash Ketchum',
    );

    const add1 = await request(app.getHttpServer())
      .post('/api/v1/trainer/team/members?locale=pt-BR')
      .set('Cookie', ash.cookies)
      .send({ pokemonId: 1 })
      .expect(201);

    expect(add1.body.slots).toHaveLength(1);
    expect(add1.body.slots[0]).toMatchObject({
      slotPosition: 1,
      pokemonId: 1,
      pokemon: {
        id: 1,
        name: 'Bulbasaur PT',
      },
    });

    await request(app.getHttpServer())
      .post('/api/v1/trainer/team/members')
      .set('Cookie', ash.cookies)
      .send({ pokemonId: 4 })
      .expect(201);

    const dbTeamAfterAdd = await prisma.trainerTeam.findUnique({
      where: { userId: ash.userId },
      include: { slots: { orderBy: { slotPosition: 'asc' } } },
    });
    expect(dbTeamAfterAdd?.slots.map((s) => [s.slotPosition, s.pokemonId])).toEqual(
      [
        [1, 1],
        [2, 4],
      ],
    );

    const reordered = await request(app.getHttpServer())
      .put('/api/v1/trainer/team/slots?locale=en')
      .set('Cookie', ash.cookies)
      .send({ pokemonIds: [4, 1] })
      .expect(200);

    expect(
      reordered.body.slots.map(
        (s: { slotPosition: number; pokemonId: number }) => [
          s.slotPosition,
          s.pokemonId,
        ],
      ),
    ).toEqual([
      [1, 4],
      [2, 1],
    ]);

    const afterRemove = await request(app.getHttpServer())
      .delete('/api/v1/trainer/team/members/4?locale=en')
      .set('Cookie', ash.cookies)
      .expect(200);

    expect(afterRemove.body.slots).toHaveLength(1);
    expect(afterRemove.body.slots[0]).toMatchObject({
      slotPosition: 1,
      pokemonId: 1,
      pokemon: { name: 'Bulbasaur' },
    });

    const unknownRes = await request(app.getHttpServer())
      .post('/api/v1/trainer/team/members')
      .set('Cookie', ash.cookies)
      .send({ pokemonId: 9999 })
      .expect(404);

    expect(unknownRes.body.code).toBe('CATALOG_POKEMON_NOT_FOUND');
  });

  it('POST /api/v1/trainer/team/members returns 422 TEAM_FULL on 7th slot', async () => {
    const misty = await signUpTrainer(
      app,
      `misty.full.${Date.now()}@cerulean.gym`,
      'Misty',
    );

    for (const pokemonId of [1, 2, 3, 4, 5, 6]) {
      await request(app.getHttpServer())
        .post('/api/v1/trainer/team/members')
        .set('Cookie', misty.cookies)
        .send({ pokemonId })
        .expect(201);
    }

    const overflowRes = await request(app.getHttpServer())
      .post('/api/v1/trainer/team/members')
      .set('Cookie', misty.cookies)
      .send({ pokemonId: 7 })
      .expect(422);

    expect(overflowRes.body).toMatchObject({
      statusCode: 422,
      code: 'TEAM_FULL',
    });
  });

  it('POST /api/v1/trainer/team/members returns 409 TEAM_DUPLICATE_POKEMON on duplicate', async () => {
    const brock = await signUpTrainer(
      app,
      `brock.dup.${Date.now()}@pewter.gym`,
      'Brock',
    );

    await request(app.getHttpServer())
      .post('/api/v1/trainer/team/members')
      .set('Cookie', brock.cookies)
      .send({ pokemonId: 1 })
      .expect(201);

    const dupRes = await request(app.getHttpServer())
      .post('/api/v1/trainer/team/members')
      .set('Cookie', brock.cookies)
      .send({ pokemonId: 1 })
      .expect(409);

    expect(dupRes.body).toMatchObject({
      statusCode: 409,
      code: 'TEAM_DUPLICATE_POKEMON',
    });
  });

  it('POST /api/v1/trainer/team/merge fills free slots and preserves multi-user isolation', async () => {
    const gary = await signUpTrainer(
      app,
      `gary.merge.${Date.now()}@pallet.town`,
      'Gary Oak',
    );
    const tracey = await signUpTrainer(
      app,
      `tracey.iso.${Date.now()}@orange.islands`,
      'Tracey',
    );

    await request(app.getHttpServer())
      .post('/api/v1/trainer/team/members')
      .set('Cookie', tracey.cookies)
      .send({ pokemonId: 7 })
      .expect(201);

    for (const pokemonId of [1, 2, 3]) {
      await request(app.getHttpServer())
        .post('/api/v1/trainer/team/members')
        .set('Cookie', gary.cookies)
        .send({ pokemonId })
        .expect(201);
    }

    const mergeRes = await request(app.getHttpServer())
      .post('/api/v1/trainer/team/merge?locale=en')
      .set('Cookie', gary.cookies)
      .send({ pokemonIds: [2, 9999, 4, 5, 6, 7] })
      .expect(200);

    expect(mergeRes.body.mergedIds).toEqual([4, 5, 6]);
    expect(mergeRes.body.skippedDuplicateIds).toEqual([2]);
    expect(mergeRes.body.skippedInvalidIds).toEqual([9999]);
    expect(mergeRes.body.skippedOverflowIds).toEqual([7]);
    expect(
      mergeRes.body.team.slots.map((s: { pokemonId: number }) => s.pokemonId),
    ).toEqual([1, 2, 3, 4, 5, 6]);

    const traceyTeam = await request(app.getHttpServer())
      .get('/api/v1/trainer/team')
      .set('Cookie', tracey.cookies)
      .expect(200);

    expect(
      traceyTeam.body.slots.map((s: { pokemonId: number }) => s.pokemonId),
    ).toEqual([7]);
  });
});
