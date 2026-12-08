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
    },
  };
  const staticAbility = {
    id: 9,
    slug: 'static',
    translations: {
      en: { name: 'Static', description: 'May cause paralysis.' },
    },
  };
  const blaze = {
    id: 66,
    slug: 'blaze',
    translations: {
      en: { name: 'Blaze', description: 'Powers up Fire moves.' },
    },
  };

  return {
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
        abilities: [{ abilityId: 9, isHidden: false, slot: 1 }],
      },
      types: [electricType],
      abilities: [staticAbility],
      evolutionChain: pikachuChain,
    },
  };
}

describe('Catalog API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const fixtures = createFixtureBundles();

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
    for (const id of [1, 4, 25]) {
      const res = await request(app.getHttpServer())
        .post('/api/v1/catalog/sync')
        .set('X-Sync-Key', SYNC_KEY)
        .send({ fromId: id, toId: id })
        .expect(200);

      expect(res.body).toEqual({
        fromId: id,
        toId: id,
        syncedCount: 1,
        status: 'COMPLETED',
      });
    }

    const count = await prisma.catalogPokemon.count();
    expect(count).toBe(3);
  });

  it('catalog sync re-run produces zero duplicate records', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/catalog/sync')
      .set('X-Sync-Key', SYNC_KEY)
      .send({ fromId: 25, toId: 25 })
      .expect(200);

    expect(await prisma.catalogPokemon.count()).toBe(3);
    expect(await prisma.catalogType.count()).toBe(3);
    expect(await prisma.catalogAbility.count()).toBe(3);
  });

  it('GET /api/v1/pokemons serves paginated catalog locally', async () => {
    (mockPokeApi.fetchPokemonBundle as jest.Mock).mockClear();

    const res = await request(app.getHttpServer())
      .get('/api/v1/pokemons?page=1&limit=2&locale=pt-BR')
      .expect(200);

    expect(res.body.totalItems).toBe(3);
    expect(res.body.totalPages).toBe(2);
    expect(res.body.items.map((p: { id: number }) => p.id)).toEqual([1, 4]);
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
    const res = await request(app.getHttpServer())
      .get('/api/v1/pokemons?page=0&limit=99')
      .expect(400);

    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/v1/pokemons/:idOrSlug returns full details and evolution tree', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/pokemons/25?locale=pt-BR')
      .expect(200);

    expect(res.body).toMatchObject({
      id: 25,
      slug: 'pikachu',
      stats: { hp: 35, speed: 90, total: 320 },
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
    expect(mockPokeApi.fetchPokemonBundle).not.toHaveBeenCalled();
  });
});
