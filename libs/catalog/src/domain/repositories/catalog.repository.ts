import type {
  ListPokemonsQuery,
  PokemonSummaryDto,
  PokemonTypeBadgeDto,
  SupportedLocale,
} from '@mon-dex/shared';
import type { CatalogEvolutionChain } from '../aggregates/catalog-evolution-chain.entity';
import type {
  CatalogPokemon,
  LocalizedTextEntry,
} from '../aggregates/catalog-pokemon.aggregate';

export const CATALOG_REPOSITORY = Symbol('CATALOG_REPOSITORY');

export interface CatalogUpsertTypeInput {
  id: number;
  slug: string;
  translations: Record<string, LocalizedTextEntry>;
}

export interface CatalogUpsertAbilityInput {
  id: number;
  slug: string;
  translations: Record<string, LocalizedTextEntry>;
}

export interface CatalogUpsertPokemonInput {
  id: number;
  slug: string;
  heightDecimeters: number;
  weightHectograms: number;
  hp: number;
  attack: number;
  defense: number;
  specialAttack: number;
  specialDefense: number;
  speed: number;
  spriteDefault: string;
  spriteArtwork: string;
  evolutionChainId: number | null;
  translations: Record<string, LocalizedTextEntry>;
  types: Array<{ typeId: number; slot: number }>;
  abilities: Array<{ abilityId: number; isHidden: boolean; slot: number }>;
}

export interface CatalogPokemonPageResult {
  items: CatalogPokemon[];
  totalItems: number;
}

export interface CatalogRepository {
  upsertType(input: CatalogUpsertTypeInput): Promise<void>;
  upsertAbility(input: CatalogUpsertAbilityInput): Promise<void>;
  upsertEvolutionChain(chain: CatalogEvolutionChain): Promise<void>;
  upsertPokemon(input: CatalogUpsertPokemonInput): Promise<void>;
  findPaginated(query: ListPokemonsQuery): Promise<CatalogPokemonPageResult>;
  findByIdOrSlug(idOrSlug: string): Promise<{
    pokemon: CatalogPokemon;
    evolutionChain: CatalogEvolutionChain | null;
    syncedSpeciesIds: ReadonlySet<number>;
    spriteBySpeciesId: ReadonlyMap<number, string>;
  } | null>;
  findAllTypes(locale: SupportedLocale): Promise<PokemonTypeBadgeDto[]>;
  findSummariesByIds(
    ids: readonly number[],
    locale: SupportedLocale,
  ): Promise<ReadonlyMap<number, PokemonSummaryDto>>;
  createSyncLog(fromId: number, toId: number): Promise<string>;
  finishSyncLog(
    logId: string,
    status: 'COMPLETED' | 'FAILED',
    syncedCount: number,
    errorCode?: string,
  ): Promise<void>;
}
