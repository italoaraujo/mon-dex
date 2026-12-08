import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import {
  CatalogEvolutionChain,
  CatalogModule,
  FetchedPokemonBundle,
  PokeApiHttpAdapter,
} from '@mon-dex/catalog';
import {
  EventPublisherModule,
  HttpExceptionFilter,
  PrismaModule,
  PrismaService,
} from '@mon-dex/shared-infra';
import request from 'supertest';

const SYNC_KEY = 'test-sync-key-123';

function createFixtureBundles(): Record<number, FetchedPokemonBundle> {
  const bulbaChain = new CatalogEvolutionChain(1, {
    speciesId: 1,
    slug: 'bulbasaur',
    name: 'Bulbasaur',
    minLevel: null,
    trigger: null,
    itemSlug: null,
    evolvesTo: [
      {
        speciesId: 2,
        slug: 'ivysaur',
        name: 'Ivysaur',
        minLevel: 16,
        trigger: 'level-up',
        itemSlug: null,
        evolvesTo: [],
      },
    ],
  });

  const pikachuChain = new CatalogEvolutionChain(10, {
    speciesId: 172,
    slug: 'pichu',
    name: 'Pichu',
    minLevel: null,
    trigger: null,
    itemSlug: null,
    evolvesTo: [
      {
        speciesId: 25,
        slug: 'pikachu',
        name: 'Pikachu',
        minLevel: null,
        trigger: 'level-up',
        itemSlug: null,
        evolvesTo: [],
      },
    ],
  });

  const grassType = {
    id: 12,
    slug: 'grass',
    translations: { 'pt-BR': { name: 'Planta' }, en: { name: 'Grass' } },
  };
  const electricType = {
    id: 13,
    slug: 'electric',
    translations: { 'pt-BR': { name: 'Elétrico' }, en: { name: 'Electric' } },
  };
  const fireType = {
    id: 10,
    slug: 'fire',
    translations: { 'pt-BR': { name: 'Fogo' }, en: { name: 'Fire' } },
  };

  const overgrow = {
    id: 65,
    slug: 'overgrow',
    translations: {
      en: { name: 'Overgrow', description: 'Powers up Grass moves.' },
      'pt-BR': { name: 'Supercrescimento', description: null },
    },
  };
  const staticAbility = {
    id: 9,
    slug: 'static',
    translations: {
      en: { name: 'Static', description: 'May cause paralysis.' },
    },
  };
  const lightningRod = {
    id: 31,
    slug: 'lightning-rod',
    translations: {
      en: { name: 'Lightning Rod', description: 'Draws in Electric moves.' },
    },
  };
  const blaze = {
    id: 66,
    slug: 'blaze',
    translations: {
      en: { name: 'Blaze', description: 'Powers up Fire moves.' },
    },
  };

  const bundles: Record<number, FetchedPokemonBundle> = {
    1: {
      pokemon: {
        id: 1,
        slug: 'bulbasaur',
        heightDecimeters: 7,
        weightHectograms: 69,
        hp: 45,
        attack: 49,
        defense: 49,
        specialAttack: 65,
        specialDefense: 65,
        speed: 45,
        spriteDefault: 'https://img/1.png',
        spriteArtwork: 'https://img/art/1.png',
        evolutionChainId: 1,
        translations: {
          en: {
            name: 'Bulbasaur',
            genus: 'Seed Pokémon',
            flavorText: 'A strange seed was planted on its back at birth.',
          },
        },
        types: [{ typeId: 12, slot: 1 }],
        abilities: [{ abilityId: 65, isHidden: false, slot: 1 }],
      },
      types: [grassType],
      abilities: [overgrow],
      evolutionChain: bulbaChain,
    },
    4: {
      pokemon: {
        id: 4,
        slug: 'charmander',
        heightDecimeters: 6,
        weightHectograms: 85,
        hp: 39,
        attack: 52,
        defense: 43,
        specialAttack: 60,
        specialDefense: 50,
        speed: 65,
        spriteDefault: 'https://img/4.png',
        spriteArtwork: 'https://img/art/4.png',
        evolutionChainId: null,
        translations: {
          en: {
            name: 'Charmander',
            genus: 'Lizard Pokémon',
            flavorText: 'Obviously prefers hot places.',
          },
        },
        types: [{ typeId: 10, slot: 1 }],
        abilities: [{ abilityId: 66, isHidden: false, slot: 1 }],
      },
      types: [fireType],
      abilities: [blaze],
      evolutionChain: null,
    },
    25: {
      pokemon: {
        id: 25,
        slug: 'pikachu',
        heightDecimeters: 4,
        weightHectograms: 60,
        hp: 35,
        attack: 55,
        defense: 40,
        specialAttack: 50,
        specialDefense: 50,
        speed: 90,
        spriteDefault: 'https://img/25.png',
        spriteArtwork: 'https://img/art/25.png',
        evolutionChainId: 10,
        translations: {
          en: {
            name: 'Pikachu',
            genus: 'Mouse Pokémon',
            flavorText: 'Stores electricity in its cheeks.',
          },
        },
        types: [{ typeId: 13, slot: 1 }],
        abilities: [
          { abilityId: 9, isHidden: false, slot: 1 },
          { abilityId: 31, isHidden: true, slot: 3 },
        ],
      },
      types: [electricType],
      abilities: [staticAbility, lightningRod],
      evolutionChain: pikachuChain,
    },
  };

  for (let id = 1; id <= 151; id += 1) {
    if (bundles[id]) continue;
    bundles[id] = {
      pokemon: {
        id,
        slug: `gen1-pokemon-${id}`,
        heightDecimeters: 10,
        weightHectograms: 100,
        hp: 50,
        attack: 50,
        defense: 50,
        specialAttack: 50,
        specialDefense: 50,
        speed: 50,
        spriteDefault: `https://img/${id}.png`,
        spriteArtwork: `https://img/art/${id}.png`,
        evolutionChainId: null,
        translations: {
          en: {
            name: `Pokemon ${id}`,
            genus: 'Fixture Pokémon',
            flavorText: `Synced entry #${id}.`,
          },
        },
        types: [{ typeId: 12, slot: 1 }],
        abilities: [{ abilityId: 65, isHidden: false, slot: 1 }],
      },
      types: [grassType],
      abilities: [overgrow],
      evolutionChain: null,
    };
  }

  return bundles;
}

describe('Catalog API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const fixtures = createFixtureBundles();

  let fetchOverride: ((id: number) => Promise<FetchedPokemonBundle>) | null = null;

  const mockPokeApi: Partial<PokeApiHttpAdapter> = {
    clearBatchCache: jest.fn(),
    runWithConcurrency: async (items, worker) => {
      const out = [];
      for (const item of items) {
        out.push(await worker(item));
      }
      return out;
    },
    fetchPokemonBundle: jest.fn(async (id: number) => {
      if (fetchOverride) {
        return fetchOverride(id);
      }
      const bundle = fixtures[id];
      if (!bundle) {
        throw new Error(`Unexpected fixture id ${id}`);
      }
      return bundle;
    }),
  };

  beforeAll(async () => {
    process.env['SYNC_API_KEY'] = SYNC_KEY;

    const moduleRef = await Test.createTestingModule({
      imports: [
        PrismaModule,
        EventPublisherModule,
        ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
        CatalogModule,
      ],
      providers: [
        {
          provide: APP_FILTER,
          useExisting: HttpExceptionFilter,
        },
      ],
    })
      .overrideProvider(PokeApiHttpAdapter)
      .useValue(mockPokeApi)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();

    prisma = app.get(PrismaService);
    await prisma.catalogPokemon.deleteMany();
    await prisma.catalogEvolutionChain.deleteMany();
    await prisma.catalogAbility.deleteMany();
    await prisma.catalogType.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('catalog sync rejects missing or invalid X-Sync-Key with 401', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/catalog/sync')
      .send({ fromId: 1, toId: 1 })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/catalog/sync')
      .set('X-Sync-Key', 'wrong-key')
      .send({ fromId: 1, toId: 1 })
      .expect(401);

    expect(mockPokeApi.fetchPokemonBundle).not.toHaveBeenCalled();
  });

  it('catalog sync persists Gen 1 range idempotently', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/catalog/sync')
      .set('X-Sync-Key', SYNC_KEY)
      .send({ fromId: 1, toId: 151 })
      .expect(200);

    expect(res.body).toEqual({
      fromId: 1,
      toId: 151,
      syncedCount: 151,
      status: 'COMPLETED',
    });

    expect(await prisma.catalogPokemon.count()).toBe(151);
    expect(await prisma.catalogType.count()).toBe(3);
    expect(await prisma.catalogAbility.count()).toBe(4);
    expect(await prisma.catalogEvolutionChain.count()).toBe(2);

    const pikachuRow = await prisma.catalogPokemon.findUnique({
      where: { id: 25 },
      include: { types: true, abilities: true, evolutionChain: true },
    });
    expect(pikachuRow).toMatchObject({
      id: 25,
      hp: 35,
      attack: 55,
      defense: 40,
      specialAttack: 50,
      specialDefense: 50,
      speed: 90,
      evolutionChainId: 10,
    });
    expect(pikachuRow?.types).toHaveLength(1);
    expect(pikachuRow?.abilities).toHaveLength(2);
  });

  it('catalog sync re-run produces zero duplicate records', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/catalog/sync')
      .set('X-Sync-Key', SYNC_KEY)
      .send({ fromId: 1, toId: 151 })
      .expect(200);

    expect(await prisma.catalogPokemon.count()).toBe(151);
    expect(await prisma.catalogType.count()).toBe(3);
    expect(await prisma.catalogAbility.count()).toBe(4);
    expect(await prisma.catalogEvolutionChain.count()).toBe(2);
  });

  it('POST /api/v1/catalog/sync returns 409 CATALOG_SYNC_IN_PROGRESS on concurrent request', async () => {
    let releaseFirst!: () => void;
    const gate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    let markEnteredFetch!: () => void;
    const enteredFetch = new Promise<void>((resolve) => {
      markEnteredFetch = resolve;
    });

    fetchOverride = async (id: number) => {
      if (id === 1) {
        markEnteredFetch();
        await gate;
      }
      const bundle = fixtures[id];
      if (!bundle) throw new Error(`Missing fixture ${id}`);
      return bundle;
    };

    const firstPromise = request(app.getHttpServer())
      .post('/api/v1/catalog/sync')
      .set('X-Sync-Key', SYNC_KEY)
      .send({ fromId: 1, toId: 1 })
      .expect(200)
      .then((res) => res);

    try {
      await enteredFetch;

      const conflictRes = await request(app.getHttpServer())
        .post('/api/v1/catalog/sync')
        .set('X-Sync-Key', SYNC_KEY)
        .send({ fromId: 1, toId: 1 })
        .expect(409);

      expect(conflictRes.body.code).toBe('CATALOG_SYNC_IN_PROGRESS');

      releaseFirst();
      const firstRes = await firstPromise;
      expect(firstRes.body.status).toBe('COMPLETED');
    } finally {
      releaseFirst();
      fetchOverride = null;
      await firstPromise.catch(() => undefined);
    }
  });

  it('catalog sync upstream failure preserves committed PostgreSQL rows and returns sanitized HTTP 502', async () => {
    fetchOverride = async (id: number) => {
      if (id === 2) {
        throw new Error('connect ECONNREFUSED 10.0.0.5:5432 password=secret');
      }
      const bundle = fixtures[id];
      if (!bundle) throw new Error(`Missing fixture ${id}`);
      return bundle;
    };

    const errorRes = await request(app.getHttpServer())
      .post('/api/v1/catalog/sync')
      .set('X-Sync-Key', SYNC_KEY)
      .send({ fromId: 1, toId: 2 })
      .expect(502);

    fetchOverride = null;

    expect(errorRes.body).toMatchObject({
      statusCode: 502,
      code: 'CATALOG_EXTERNAL_SYNC_ERROR',
      message: 'Failed to synchronize catalog data from PokeAPI',
    });
    expect(JSON.stringify(errorRes.body)).not.toContain('password');
    expect(JSON.stringify(errorRes.body)).not.toContain('10.0.0.5');
    expect(await prisma.catalogPokemon.count()).toBe(151);
  });

  it('GET /api/v1/pokemons serves paginated catalog locally', async () => {
    (mockPokeApi.fetchPokemonBundle as jest.Mock).mockClear();

    const res = await request(app.getHttpServer())
      .get('/api/v1/pokemons?page=1&limit=2&locale=pt-BR')
      .expect(200);

    expect(res.body.totalItems).toBe(151);
    expect(res.body.totalPages).toBe(76);
    expect(res.body.items.map((p: { id: number }) => p.id)).toEqual([1, 2]);
    expect(mockPokeApi.fetchPokemonBundle).not.toHaveBeenCalled();
  });

  it('GET /api/v1/pokemons filters by name substring and number', async () => {
    const byName = await request(app.getHttpServer())
      .get('/api/v1/pokemons?search=pika')
      .expect(200);
    expect(byName.body.items).toHaveLength(1);
    expect(byName.body.items[0].id).toBe(25);

    const byNumber = await request(app.getHttpServer())
      .get('/api/v1/pokemons?search=%23025')
      .expect(200);
    expect(byNumber.body.items).toHaveLength(1);
    expect(byNumber.body.items[0].slug).toBe('pikachu');
  });

  it('GET /api/v1/pokemons combines type filter and search query', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/pokemons?type=fire&search=char')
      .expect(200);

    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0]).toMatchObject({
      id: 4,
      slug: 'charmander',
      types: [{ slug: 'fire', name: 'Fogo' }],
    });

    const mismatch = await request(app.getHttpServer())
      .get('/api/v1/pokemons?type=water&search=char')
      .expect(200);
    expect(mismatch.body.items).toHaveLength(0);
  });

  it('GET /api/v1/pokemons rejects out-of-bounds pagination with 400', async () => {
    const lowPageRes = await request(app.getHttpServer())
      .get('/api/v1/pokemons?page=0')
      .expect(400);

    expect(lowPageRes.body.code).toBe('VALIDATION_ERROR');
    expect(lowPageRes.body.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: expect.arrayContaining(['page']) }),
      ]),
    );

    const highLimitRes = await request(app.getHttpServer())
      .get('/api/v1/pokemons?limit=61')
      .expect(400);

    expect(highLimitRes.body.code).toBe('VALIDATION_ERROR');
    expect(highLimitRes.body.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: expect.arrayContaining(['limit']) }),
      ]),
    );
  });

  it('GET /api/v1/pokemons/:idOrSlug returns full details and evolution tree', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/pokemons/25?locale=pt-BR')
      .expect(200);

    expect(res.body).toMatchObject({
      id: 25,
      slug: 'pikachu',
      heightDecimeters: 4,
      weightHectograms: 60,
      types: [{ slug: 'electric', name: 'Elétrico' }],
      stats: {
        hp: 35,
        attack: 55,
        defense: 40,
        specialAttack: 50,
        specialDefense: 50,
        speed: 90,
        total: 320,
      },
      abilities: [
        {
          slug: 'static',
          name: 'Static',
          description: 'May cause paralysis.',
          isHidden: false,
        },
        {
          slug: 'lightning-rod',
          name: 'Lightning Rod',
          description: 'Draws in Electric moves.',
          isHidden: true,
        },
      ],
      flavorText: 'Stores electricity in its cheeks.',
      evolutionChain: {
        speciesId: 172,
        isSynced: false,
        evolvesTo: [
          {
            speciesId: 25,
            isSynced: true,
          },
        ],
      },
    });
  });

  it('GET /api/v1/pokemons/:idOrSlug returns 404 for unknown pokemon', async () => {
    (mockPokeApi.fetchPokemonBundle as jest.Mock).mockClear();

    const res = await request(app.getHttpServer())
      .get('/api/v1/pokemons/missingno')
      .expect(404);

    expect(res.body.code).toBe('CATALOG_POKEMON_NOT_FOUND');

    const overflowRes = await request(app.getHttpServer())
      .get('/api/v1/pokemons/999999999999')
      .expect(404);
    expect(overflowRes.body.code).toBe('CATALOG_POKEMON_NOT_FOUND');

    const overflowSearchRes = await request(app.getHttpServer())
      .get('/api/v1/pokemons?search=999999999999')
      .expect(200);
    expect(overflowSearchRes.body.items).toEqual([]);
    expect(mockPokeApi.fetchPokemonBundle).not.toHaveBeenCalled();
  });
});
