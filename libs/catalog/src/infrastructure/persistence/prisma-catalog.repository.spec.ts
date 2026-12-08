import type { PrismaService } from '@mon-dex/shared-infra';
import {
  CatalogPokemonReaderAdapter,
  PrismaCatalogRepository,
} from './prisma-catalog.repository';

function createMockPrisma() {
  const tx = {
    catalogPokemon: {
      upsert: jest.fn().mockResolvedValue({}),
      findMany: jest.fn(),
    },
    catalogPokemonTranslation: {
      upsert: jest.fn().mockResolvedValue({}),
    },
    catalogPokemonType: {
      deleteMany: jest.fn().mockResolvedValue({}),
      createMany: jest.fn().mockResolvedValue({}),
    },
    catalogPokemonAbility: {
      deleteMany: jest.fn().mockResolvedValue({}),
      createMany: jest.fn().mockResolvedValue({}),
    },
  };

  const prisma = {
    $transaction: jest.fn(async (cb: (client: typeof tx) => Promise<void>) =>
      cb(tx),
    ),
    catalogPokemon: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      findUnique: jest.fn().mockResolvedValue(null),
    },
    catalogType: {
      upsert: jest.fn().mockResolvedValue({}),
      findMany: jest.fn().mockResolvedValue([]),
    },
    catalogTypeTranslation: {
      upsert: jest.fn().mockResolvedValue({}),
    },
    catalogAbility: {
      upsert: jest.fn().mockResolvedValue({}),
    },
    catalogAbilityTranslation: {
      upsert: jest.fn().mockResolvedValue({}),
    },
    catalogEvolutionChain: {
      upsert: jest.fn().mockResolvedValue({}),
    },
    catalogSyncLog: {
      create: jest.fn().mockResolvedValue({ id: 'log-1' }),
      update: jest.fn().mockResolvedValue({}),
    },
  };

  return { prisma, tx };
}

describe('PrismaCatalogRepository & CatalogPokemonReaderAdapter', () => {
  it('upserts pokemon idempotently inside a single transaction', async () => {
    const { prisma, tx } = createMockPrisma();
    const repo = new PrismaCatalogRepository(prisma as unknown as PrismaService);

    await repo.upsertPokemon({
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
        en: { name: 'Pikachu', genus: 'Mouse', flavorText: 'Electric mouse' },
      },
      types: [{ typeId: 13, slot: 1 }],
      abilities: [{ abilityId: 9, isHidden: false, slot: 1 }],
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.catalogPokemon.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 25 } }),
    );
    expect(tx.catalogPokemonType.deleteMany).toHaveBeenCalledWith({
      where: { pokemonId: 25 },
    });
    expect(tx.catalogPokemonAbility.deleteMany).toHaveBeenCalledWith({
      where: { pokemonId: 25 },
    });
  });

  it('builds search by #number and type filter with ascending id order', async () => {
    const { prisma } = createMockPrisma();
    const repo = new PrismaCatalogRepository(prisma as unknown as PrismaService);

    await repo.findPaginated({
      page: 2,
      limit: 10,
      search: '#025',
      type: 'electric',
      locale: 'pt-BR',
    });

    expect(prisma.catalogPokemon.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10,
        take: 10,
        orderBy: { id: 'asc' },
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            expect.objectContaining({
              types: { some: { type: { slug: 'electric' } } },
            }),
            expect.objectContaining({
              OR: expect.arrayContaining([{ id: 25 }]),
            }),
          ]),
        }),
      }),
    );
  });

  it('hydrates syncedSpeciesIds when finding pokemon by idOrSlug', async () => {
    const { prisma } = createMockPrisma();
    prisma.catalogPokemon.findUnique.mockResolvedValue({
      id: 133,
      slug: 'eevee',
      heightDecimeters: 3,
      weightHectograms: 65,
      hp: 55,
      attack: 55,
      defense: 50,
      specialAttack: 45,
      specialDefense: 65,
      speed: 55,
      spriteDefault: 'https://img/133.png',
      spriteArtwork: 'https://img/art/133.png',
      evolutionChainId: 67,
      translations: [{ locale: 'en', name: 'Eevee', genus: null, flavorText: null }],
      types: [],
      abilities: [],
      evolutionChain: {
        id: 67,
        treeJson: {
          speciesId: 133,
          slug: 'eevee',
          name: 'Eevee',
          minLevel: null,
          trigger: null,
          itemSlug: null,
          evolvesTo: [
            {
              speciesId: 196,
              slug: 'espeon',
              name: 'Espeon',
              minLevel: null,
              trigger: 'level-up',
              itemSlug: null,
              evolvesTo: [],
            },
          ],
        },
      },
    });
    prisma.catalogPokemon.findMany.mockResolvedValue([
      { id: 133, spriteDefault: 'https://img/133.png' },
    ]);

    const repo = new PrismaCatalogRepository(prisma as unknown as PrismaService);
    const result = await repo.findByIdOrSlug('eevee');

    expect(result?.pokemon.id).toBe(133);
    expect(result?.syncedSpeciesIds.has(133)).toBe(true);
    expect(result?.syncedSpeciesIds.has(196)).toBe(false);
  });

  it('CatalogPokemonReaderAdapter returns map of summaries by ID', async () => {
    const { prisma } = createMockPrisma();
    prisma.catalogPokemon.findMany.mockResolvedValue([
      {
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
        translations: [{ locale: 'en', name: 'Pikachu', genus: null, flavorText: null }],
        types: [],
        abilities: [],
      },
    ]);

    const repo = new PrismaCatalogRepository(prisma as unknown as PrismaService);
    const reader = new CatalogPokemonReaderAdapter(repo);
    const map = await reader.findSummariesByIds([25, 999], 'pt-BR');

    expect(map.size).toBe(1);
    expect(map.get(25)?.name).toBe('Pikachu');
    expect(map.get(999)).toBeUndefined();
  });

  it('guards against PostgreSQL INT4 overflow on oversized numeric search or ID lookups', async () => {
    const { prisma } = createMockPrisma();
    const repo = new PrismaCatalogRepository(prisma as unknown as PrismaService);

    await repo.findPaginated({
      page: 1,
      limit: 20,
      search: '999999999999',
      locale: 'pt-BR',
    });

    const paginatedWhere = prisma.catalogPokemon.findMany.mock.calls[0]?.[0]
      ?.where as { AND: Array<{ OR: Array<Record<string, unknown>> }> };
    const orClauses = paginatedWhere.AND[0]?.OR ?? [];
    expect(orClauses.some((clause) => 'id' in clause)).toBe(false);

    await repo.findByIdOrSlug('999999999999');
    expect(prisma.catalogPokemon.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { slug: '999999999999' },
      }),
    );
  });
});
