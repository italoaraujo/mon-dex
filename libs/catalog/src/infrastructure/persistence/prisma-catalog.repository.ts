import { Injectable } from '@nestjs/common';
import type {
  CatalogPokemonReaderPort,
  ListPokemonsQuery,
  PokemonSummaryDto,
  PokemonTypeBadgeDto,
  SupportedLocale,
} from '@mon-dex/shared';
import { PrismaService } from '@mon-dex/shared-infra';
import type { Prisma } from '@prisma/client';
import {
  CatalogEvolutionChain,
  EvolutionChainNodeData,
} from '../../domain/aggregates/catalog-evolution-chain.entity';
import {
  CatalogPokemon,
  LocalizedTextEntry,
  LocalizedTextMap,
  PokemonBaseStats,
} from '../../domain/aggregates/catalog-pokemon.aggregate';
import type {
  CatalogPokemonPageResult,
  CatalogRepository,
  CatalogUpsertAbilityInput,
  CatalogUpsertPokemonInput,
  CatalogUpsertTypeInput,
} from '../../domain/repositories/catalog.repository';

const POKEMON_INCLUDE = {
  translations: true,
  types: {
    orderBy: { slot: 'asc' as const },
    include: { type: { include: { translations: true } } },
  },
  abilities: {
    orderBy: { slot: 'asc' as const },
    include: { ability: { include: { translations: true } } },
  },
} as const;

type PokemonWithRelations = Prisma.CatalogPokemonGetPayload<{
  include: typeof POKEMON_INCLUDE;
}>;

@Injectable()
export class PrismaCatalogRepository implements CatalogRepository {
  constructor(private readonly prisma: PrismaService) {}

  async upsertType(input: CatalogUpsertTypeInput): Promise<void> {
    await this.prisma.catalogType.upsert({
      where: { id: input.id },
      update: { slug: input.slug },
      create: { id: input.id, slug: input.slug },
    });

    for (const [locale, text] of Object.entries(input.translations)) {
      await this.prisma.catalogTypeTranslation.upsert({
        where: { typeId_locale: { typeId: input.id, locale } },
        update: { name: text.name },
        create: { typeId: input.id, locale, name: text.name },
      });
    }
  }

  async upsertAbility(input: CatalogUpsertAbilityInput): Promise<void> {
    await this.prisma.catalogAbility.upsert({
      where: { id: input.id },
      update: { slug: input.slug },
      create: { id: input.id, slug: input.slug },
    });

    for (const [locale, text] of Object.entries(input.translations)) {
      await this.prisma.catalogAbilityTranslation.upsert({
        where: { abilityId_locale: { abilityId: input.id, locale } },
        update: { name: text.name, description: text.description ?? null },
        create: {
          abilityId: input.id,
          locale,
          name: text.name,
          description: text.description ?? null,
        },
      });
    }
  }

  async upsertEvolutionChain(chain: CatalogEvolutionChain): Promise<void> {
    const treeJson = chain.root as unknown as Prisma.InputJsonValue;
    await this.prisma.catalogEvolutionChain.upsert({
      where: { id: chain.id },
      update: { treeJson },
      create: { id: chain.id, treeJson },
    });
  }

  async upsertPokemon(input: CatalogUpsertPokemonInput): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.catalogPokemon.upsert({
        where: { id: input.id },
        update: {
          slug: input.slug,
          heightDecimeters: input.heightDecimeters,
          weightHectograms: input.weightHectograms,
          hp: input.hp,
          attack: input.attack,
          defense: input.defense,
          specialAttack: input.specialAttack,
          specialDefense: input.specialDefense,
          speed: input.speed,
          spriteDefault: input.spriteDefault,
          spriteArtwork: input.spriteArtwork,
          evolutionChainId: input.evolutionChainId,
        },
        create: {
          id: input.id,
          slug: input.slug,
          heightDecimeters: input.heightDecimeters,
          weightHectograms: input.weightHectograms,
          hp: input.hp,
          attack: input.attack,
          defense: input.defense,
          specialAttack: input.specialAttack,
          specialDefense: input.specialDefense,
          speed: input.speed,
          spriteDefault: input.spriteDefault,
          spriteArtwork: input.spriteArtwork,
          evolutionChainId: input.evolutionChainId,
        },
      });

      for (const [locale, text] of Object.entries(input.translations)) {
        await tx.catalogPokemonTranslation.upsert({
          where: { pokemonId_locale: { pokemonId: input.id, locale } },
          update: {
            name: text.name,
            genus: text.genus ?? null,
            flavorText: text.flavorText ?? null,
          },
          create: {
            pokemonId: input.id,
            locale,
            name: text.name,
            genus: text.genus ?? null,
            flavorText: text.flavorText ?? null,
          },
        });
      }

      await tx.catalogPokemonType.deleteMany({ where: { pokemonId: input.id } });
      if (input.types.length > 0) {
        await tx.catalogPokemonType.createMany({
          data: input.types.map((t) => ({
            pokemonId: input.id,
            typeId: t.typeId,
            slot: t.slot,
          })),
        });
      }

      await tx.catalogPokemonAbility.deleteMany({
        where: { pokemonId: input.id },
      });
      if (input.abilities.length > 0) {
        await tx.catalogPokemonAbility.createMany({
          data: input.abilities.map((a) => ({
            pokemonId: input.id,
            abilityId: a.abilityId,
            isHidden: a.isHidden,
            slot: a.slot,
          })),
        });
      }
    });
  }

  async findPaginated(
    query: ListPokemonsQuery,
  ): Promise<CatalogPokemonPageResult> {
    const andConditions: Prisma.CatalogPokemonWhereInput[] = [];

    if (query.type) {
      andConditions.push({
        types: { some: { type: { slug: query.type } } },
      });
    }

    if (query.search) {
      const trimmed = query.search.trim();
      const numericMatch = trimmed.match(/^#?(\d+)$/);
      const orConditions: Prisma.CatalogPokemonWhereInput[] = [
        { slug: { contains: trimmed, mode: 'insensitive' } },
        {
          translations: {
            some: { name: { contains: trimmed, mode: 'insensitive' } },
          },
        },
      ];
      if (numericMatch?.[1]) {
        const parsedId = Number.parseInt(numericMatch[1], 10);
        if (parsedId > 0 && parsedId <= 2_147_483_647) {
          orConditions.unshift({ id: parsedId });
        }
      }
      andConditions.push({ OR: orConditions });
    }

    const where: Prisma.CatalogPokemonWhereInput =
      andConditions.length > 0 ? { AND: andConditions } : {};

    const [rows, totalItems] = await Promise.all([
      this.prisma.catalogPokemon.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { id: 'asc' },
        include: POKEMON_INCLUDE,
      }),
      this.prisma.catalogPokemon.count({ where }),
    ]);

    return {
      items: rows.map((row) => this.toDomain(row)),
      totalItems,
    };
  }

  async findByIdOrSlug(idOrSlug: string) {
    const normalized = idOrSlug.trim().toLowerCase();
    const numericMatch = normalized.match(/^#?(\d+)$/);
    const parsedId = numericMatch?.[1]
      ? Number.parseInt(numericMatch[1], 10)
      : NaN;
    const where: Prisma.CatalogPokemonWhereUniqueInput =
      Number.isInteger(parsedId) && parsedId > 0 && parsedId <= 2_147_483_647
        ? { id: parsedId }
        : { slug: normalized };

    const row = await this.prisma.catalogPokemon.findUnique({
      where,
      include: {
        ...POKEMON_INCLUDE,
        evolutionChain: true,
      },
    });

    if (!row) return null;

    let evolutionChain: CatalogEvolutionChain | null = null;
    const syncedSpeciesIds = new Set<number>();
    const spriteBySpeciesId = new Map<number, string>();

    if (row.evolutionChain) {
      const rootNode = row.evolutionChain
        .treeJson as unknown as EvolutionChainNodeData;
      evolutionChain = new CatalogEvolutionChain(
        row.evolutionChain.id,
        rootNode,
      );
      const speciesIds = collectSpeciesIds(rootNode);
      if (speciesIds.length > 0) {
        const syncedRows = await this.prisma.catalogPokemon.findMany({
          where: { id: { in: speciesIds } },
          select: { id: true, spriteDefault: true },
        });
        for (const synced of syncedRows) {
          syncedSpeciesIds.add(synced.id);
          spriteBySpeciesId.set(synced.id, synced.spriteDefault);
        }
      }
    }

    return {
      pokemon: this.toDomain(row),
      evolutionChain,
      syncedSpeciesIds,
      spriteBySpeciesId,
    };
  }

  async findAllTypes(locale: SupportedLocale): Promise<PokemonTypeBadgeDto[]> {
    const rows = await this.prisma.catalogType.findMany({
      orderBy: { id: 'asc' },
      include: { translations: true },
    });

    return rows.map((row) => {
      const map = new LocalizedTextMap(
        Object.fromEntries(
          row.translations.map((t) => [t.locale, { name: t.name }]),
        ),
      );
      return {
        slug: row.slug,
        name: map.resolve(locale).name,
      };
    });
  }

  async findSummariesByIds(
    ids: readonly number[],
    locale: SupportedLocale,
  ): Promise<ReadonlyMap<number, PokemonSummaryDto>> {
    if (ids.length === 0) return new Map();

    const rows = await this.prisma.catalogPokemon.findMany({
      where: { id: { in: [...ids] } },
      include: POKEMON_INCLUDE,
    });

    const map = new Map<number, PokemonSummaryDto>();
    for (const row of rows) {
      map.set(row.id, this.toDomain(row).toSummaryDto(locale));
    }
    return map;
  }

  async createSyncLog(fromId: number, toId: number): Promise<string> {
    const log = await this.prisma.catalogSyncLog.create({
      data: { fromId, toId, status: 'RUNNING' },
    });
    return log.id;
  }

  async finishSyncLog(
    logId: string,
    status: 'COMPLETED' | 'FAILED',
    syncedCount: number,
    errorCode?: string,
  ): Promise<void> {
    await this.prisma.catalogSyncLog.update({
      where: { id: logId },
      data: {
        status,
        syncedCount,
        errorCode: errorCode ?? null,
        finishedAt: new Date(),
      },
    });
  }

  private toDomain(row: PokemonWithRelations): CatalogPokemon {
    const pokemonTranslations: Record<string, LocalizedTextEntry> = {};
    for (const t of row.translations) {
      pokemonTranslations[t.locale] = {
        name: t.name,
        genus: t.genus,
        flavorText: t.flavorText,
      };
    }

    return new CatalogPokemon({
      id: row.id,
      slug: row.slug,
      heightDecimeters: row.heightDecimeters,
      weightHectograms: row.weightHectograms,
      spriteDefault: row.spriteDefault,
      spriteArtwork: row.spriteArtwork,
      stats: new PokemonBaseStats(
        row.hp,
        row.attack,
        row.defense,
        row.specialAttack,
        row.specialDefense,
        row.speed,
      ),
      translations: new LocalizedTextMap(pokemonTranslations),
      types: row.types.map((pt) => ({
        slot: pt.slot,
        slug: pt.type.slug,
        translations: new LocalizedTextMap(
          Object.fromEntries(
            pt.type.translations.map((t) => [t.locale, { name: t.name }]),
          ),
        ),
      })),
      abilities: row.abilities.map((pa) => ({
        slot: pa.slot,
        slug: pa.ability.slug,
        isHidden: pa.isHidden,
        translations: new LocalizedTextMap(
          Object.fromEntries(
            pa.ability.translations.map((t) => [
              t.locale,
              { name: t.name, description: t.description },
            ]),
          ),
        ),
      })),
      evolutionChainId: row.evolutionChainId,
    });
  }
}

@Injectable()
export class CatalogPokemonReaderAdapter implements CatalogPokemonReaderPort {
  constructor(private readonly repository: PrismaCatalogRepository) {}

  findSummariesByIds(
    ids: readonly number[],
    locale: SupportedLocale,
  ): Promise<ReadonlyMap<number, PokemonSummaryDto>> {
    return this.repository.findSummariesByIds(ids, locale);
  }
}

function collectSpeciesIds(node: EvolutionChainNodeData): number[] {
  const ids = [node.speciesId];
  for (const child of node.evolvesTo) {
    ids.push(...collectSpeciesIds(child));
  }
  return ids;
}
