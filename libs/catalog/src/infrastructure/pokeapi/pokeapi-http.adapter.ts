import { Injectable, Logger, Optional } from '@nestjs/common';
import {
  CatalogEvolutionChain,
  EvolutionChainNodeData,
} from '../../domain/aggregates/catalog-evolution-chain.entity';
import type { LocalizedTextEntry } from '../../domain/aggregates/catalog-pokemon.aggregate';
import { CatalogExternalSyncError } from '../../domain/exceptions/catalog.exceptions';
import type {
  CatalogUpsertAbilityInput,
  CatalogUpsertPokemonInput,
  CatalogUpsertTypeInput,
} from '../../domain/repositories/catalog.repository';

const PT_BR_TYPE_NAMES: Readonly<Record<string, string>> = {
  normal: 'Normal',
  fire: 'Fogo',
  water: 'Água',
  electric: 'Elétrico',
  grass: 'Planta',
  ice: 'Gelo',
  fighting: 'Lutador',
  poison: 'Venenoso',
  ground: 'Terra',
  flying: 'Voador',
  psychic: 'Psíquico',
  bug: 'Inseto',
  rock: 'Pedra',
  ghost: 'Fantasma',
  dragon: 'Dragão',
  dark: 'Sombrio',
  steel: 'Aço',
  fairy: 'Fada',
};

export interface PokeApiAdapterOptions {
  baseUrl?: string;
  concurrency?: number;
  timeoutMs?: number;
  maxRetries?: number;
  retryBaseDelayMs?: number;
  fetchFn?: typeof fetch;
}

export interface FetchedPokemonBundle {
  pokemon: CatalogUpsertPokemonInput;
  types: CatalogUpsertTypeInput[];
  abilities: CatalogUpsertAbilityInput[];
  evolutionChain: CatalogEvolutionChain | null;
}

interface RawPokeApiPokemon {
  id: number;
  name: string;
  height: number;
  weight: number;
  stats: Array<{ base_stat: number; stat: { name: string } }>;
  sprites: {
    front_default: string | null;
    other?: { 'official-artwork'?: { front_default?: string | null } };
  };
  types: Array<{ slot: number; type: { name: string; url: string } }>;
  abilities: Array<{
    slot: number;
    is_hidden: boolean;
    ability: { name: string; url: string };
  }>;
  species: { url: string };
}

interface RawPokeApiSpecies {
  id: number;
  names: Array<{ language: { name: string }; name: string }>;
  genera: Array<{ language: { name: string }; genus: string }>;
  flavor_text_entries: Array<{
    language: { name: string };
    flavor_text: string;
  }>;
  evolution_chain: { url: string } | null;
}

interface RawPokeApiType {
  id: number;
  name: string;
  names: Array<{ language: { name: string }; name: string }>;
}

interface RawPokeApiAbility {
  id: number;
  name: string;
  names: Array<{ language: { name: string }; name: string }>;
  effect_entries: Array<{
    language: { name: string };
    short_effect: string;
  }>;
  flavor_text_entries: Array<{
    language: { name: string };
    flavor_text: string;
  }>;
}

interface RawEvolutionChainLink {
  species: { name: string; url: string };
  evolution_details: Array<{
    min_level: number | null;
    trigger: { name: string } | null;
    item: { name: string } | null;
  }>;
  evolves_to: RawEvolutionChainLink[];
}

interface RawPokeApiEvolutionChain {
  id: number;
  chain: RawEvolutionChainLink;
}

@Injectable()
export class PokeApiHttpAdapter {
  private readonly logger = new Logger(PokeApiHttpAdapter.name);
  private readonly baseUrl: string;
  private readonly concurrency: number;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly retryBaseDelayMs: number;
  private readonly fetchFn: typeof fetch;

  private readonly typeCache = new Map<number, CatalogUpsertTypeInput>();
  private readonly abilityCache = new Map<number, CatalogUpsertAbilityInput>();
  private readonly chainCache = new Map<number, CatalogEvolutionChain>();

  constructor(@Optional() options?: PokeApiAdapterOptions) {
    this.baseUrl =
      options?.baseUrl ??
      process.env['POKEAPI_BASE_URL'] ??
      'https://pokeapi.co/api/v2';
    this.concurrency = options?.concurrency ?? 5;
    this.timeoutMs = options?.timeoutMs ?? 10_000;
    this.maxRetries = options?.maxRetries ?? 3;
    this.retryBaseDelayMs = options?.retryBaseDelayMs ?? 300;
    this.fetchFn = options?.fetchFn ?? fetch;
  }

  clearBatchCache(): void {
    this.typeCache.clear();
    this.abilityCache.clear();
    this.chainCache.clear();
  }

  async fetchRange(
    fromId: number,
    toId: number,
  ): Promise<FetchedPokemonBundle[]> {
    const ids: number[] = [];
    for (let id = fromId; id <= toId; id += 1) {
      ids.push(id);
    }
    return this.runWithConcurrency(ids, (id) => this.fetchPokemonBundle(id));
  }

  async runWithConcurrency<TInput, TOutput>(
    items: readonly TInput[],
    worker: (item: TInput) => Promise<TOutput>,
  ): Promise<TOutput[]> {
    const results = new Array<TOutput>(items.length);
    let cursor = 0;

    const runWorker = async () => {
      while (cursor < items.length) {
        const index = cursor;
        cursor += 1;
        const item = items[index];
        if (item !== undefined) {
          results[index] = await worker(item);
        }
      }
    };

    const workers = Array.from(
      { length: Math.min(this.concurrency, Math.max(1, items.length)) },
      () => runWorker(),
    );
    await Promise.all(workers);
    return results;
  }

  async fetchPokemonBundle(id: number): Promise<FetchedPokemonBundle> {
    const rawPokemon = await this.fetchJson<RawPokeApiPokemon>(
      `${this.baseUrl}/pokemon/${id}`,
    );
    const rawSpecies = await this.fetchJson<RawPokeApiSpecies>(
      rawPokemon.species.url,
    );

    const types = await Promise.all(
      rawPokemon.types.map((t) => this.fetchType(t.type.url)),
    );
    const abilities = await Promise.all(
      rawPokemon.abilities.map((a) => this.fetchAbility(a.ability.url)),
    );

    let evolutionChain: CatalogEvolutionChain | null = null;
    if (rawSpecies.evolution_chain?.url) {
      evolutionChain = await this.fetchEvolutionChain(
        rawSpecies.evolution_chain.url,
      );
    }

    const statByName = new Map(
      rawPokemon.stats.map((s) => [s.stat.name, s.base_stat]),
    );
    const spriteDefault =
      rawPokemon.sprites.front_default ??
      `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${rawPokemon.id}.png`;
    const spriteArtwork =
      rawPokemon.sprites.other?.['official-artwork']?.front_default ??
      spriteDefault;

    const pokemonTranslations = this.extractPokemonTranslations(
      rawPokemon.name,
      rawSpecies,
    );

    return {
      pokemon: {
        id: rawPokemon.id,
        slug: rawPokemon.name,
        heightDecimeters: rawPokemon.height,
        weightHectograms: rawPokemon.weight,
        hp: statByName.get('hp') ?? 0,
        attack: statByName.get('attack') ?? 0,
        defense: statByName.get('defense') ?? 0,
        specialAttack: statByName.get('special-attack') ?? 0,
        specialDefense: statByName.get('special-defense') ?? 0,
        speed: statByName.get('speed') ?? 0,
        spriteDefault,
        spriteArtwork,
        evolutionChainId: evolutionChain?.id ?? null,
        translations: pokemonTranslations,
        types: rawPokemon.types.map((t) => ({
          typeId: extractIdFromUrl(t.type.url),
          slot: t.slot,
        })),
        abilities: rawPokemon.abilities.map((a) => ({
          abilityId: extractIdFromUrl(a.ability.url),
          isHidden: a.is_hidden,
          slot: a.slot,
        })),
      },
      types,
      abilities,
      evolutionChain,
    };
  }

  async fetchJson<T>(url: string): Promise<T> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
      try {
        const res = await this.fetchFn(url, {
          signal: AbortSignal.timeout(this.timeoutMs),
          headers: { accept: 'application/json' },
        });
        if (res.ok) {
          return (await res.json()) as T;
        }
        if (res.status !== 429 && res.status < 500) {
          this.logger.error(
            `PokeAPI returned non-retryable HTTP ${res.status} for ${url}`,
          );
          throw new CatalogExternalSyncError();
        }
        lastError = new Error(`PokeAPI HTTP ${res.status}`);
      } catch (error) {
        if (error instanceof CatalogExternalSyncError) {
          throw error;
        }
        lastError = error;
      }

      if (attempt < this.maxRetries) {
        const delayMs = this.retryBaseDelayMs * 2 ** attempt;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }

    const rawDetail =
      lastError instanceof Error ? lastError.message : 'PokeAPI request failed';
    this.logger.error(`PokeAPI fetch exhausted retries for ${url}: ${rawDetail}`);
    throw new CatalogExternalSyncError();
  }

  private async fetchType(url: string): Promise<CatalogUpsertTypeInput> {
    const id = extractIdFromUrl(url);
    const cached = this.typeCache.get(id);
    if (cached) return cached;

    const raw = await this.fetchJson<RawPokeApiType>(url);
    const enName =
      raw.names.find((n) => n.language.name === 'en')?.name ??
      capitalize(raw.name);
    const ptName =
      raw.names.find(
        (n) => n.language.name === 'pt-BR' || n.language.name === 'pt',
      )?.name ??
      PT_BR_TYPE_NAMES[raw.name] ??
      enName;

    const input: CatalogUpsertTypeInput = {
      id: raw.id,
      slug: raw.name,
      translations: {
        en: { name: enName },
        'pt-BR': { name: ptName },
      },
    };
    this.typeCache.set(id, input);
    return input;
  }

  private async fetchAbility(url: string): Promise<CatalogUpsertAbilityInput> {
    const id = extractIdFromUrl(url);
    const cached = this.abilityCache.get(id);
    if (cached) return cached;

    const raw = await this.fetchJson<RawPokeApiAbility>(url);
    const enName =
      raw.names.find((n) => n.language.name === 'en')?.name ??
      capitalize(raw.name);
    const ptName = raw.names.find(
      (n) => n.language.name === 'pt-BR' || n.language.name === 'pt',
    )?.name;
    const enDesc =
      raw.effect_entries.find((e) => e.language.name === 'en')?.short_effect ??
      raw.flavor_text_entries.find((f) => f.language.name === 'en')
        ?.flavor_text ??
      null;
    const ptDesc =
      raw.effect_entries.find(
        (e) => e.language.name === 'pt-BR' || e.language.name === 'pt',
      )?.short_effect ??
      raw.flavor_text_entries.find(
        (f) => f.language.name === 'pt-BR' || f.language.name === 'pt',
      )?.flavor_text ??
      null;

    const translations: Record<string, LocalizedTextEntry> = {
      en: {
        name: enName,
        description: enDesc ? normalizeText(enDesc) : null,
      },
    };
    if (ptName || ptDesc) {
      translations['pt-BR'] = {
        name: ptName ?? enName,
        description: ptDesc ? normalizeText(ptDesc) : null,
      };
    }

    const input: CatalogUpsertAbilityInput = {
      id: raw.id,
      slug: raw.name,
      translations,
    };
    this.abilityCache.set(id, input);
    return input;
  }

  private async fetchEvolutionChain(
    url: string,
  ): Promise<CatalogEvolutionChain> {
    const id = extractIdFromUrl(url);
    const cached = this.chainCache.get(id);
    if (cached) return cached;

    const raw = await this.fetchJson<RawPokeApiEvolutionChain>(url);
    const chain = new CatalogEvolutionChain(
      raw.id,
      mapEvolutionNode(raw.chain),
    );
    this.chainCache.set(id, chain);
    return chain;
  }

  private extractPokemonTranslations(
    slug: string,
    species: RawPokeApiSpecies,
  ): Record<string, LocalizedTextEntry> {
    const enName =
      species.names.find((n) => n.language.name === 'en')?.name ??
      capitalize(slug);
    const enGenus =
      species.genera.find((g) => g.language.name === 'en')?.genus ?? null;
    const enFlavor =
      species.flavor_text_entries.find((f) => f.language.name === 'en')
        ?.flavor_text ?? null;

    const ptName = species.names.find(
      (n) => n.language.name === 'pt-BR' || n.language.name === 'pt',
    )?.name;
    const ptGenus = species.genera.find(
      (g) => g.language.name === 'pt-BR' || g.language.name === 'pt',
    )?.genus;
    const ptFlavor = species.flavor_text_entries.find(
      (f) => f.language.name === 'pt-BR' || f.language.name === 'pt',
    )?.flavor_text;

    const result: Record<string, LocalizedTextEntry> = {
      en: {
        name: enName,
        genus: enGenus,
        flavorText: enFlavor ? normalizeText(enFlavor) : null,
      },
    };
    if (ptName || ptGenus || ptFlavor) {
      result['pt-BR'] = {
        name: ptName ?? enName,
        genus: ptGenus ?? null,
        flavorText: ptFlavor ? normalizeText(ptFlavor) : null,
      };
    }
    return result;
  }
}

function mapEvolutionNode(link: RawEvolutionChainLink): EvolutionChainNodeData {
  const details = link.evolution_details[0];
  return {
    speciesId: extractIdFromUrl(link.species.url),
    slug: link.species.name,
    name: capitalize(link.species.name),
    minLevel: details?.min_level ?? null,
    trigger: details?.trigger?.name ?? null,
    itemSlug: details?.item?.name ?? null,
    evolvesTo: link.evolves_to.map(mapEvolutionNode),
  };
}

function extractIdFromUrl(url: string): number {
  const match = url.match(/\/(\d+)\/?$/);
  if (!match?.[1]) {
    throw new CatalogExternalSyncError(`Cannot extract resource ID from URL: ${url}`);
  }
  return Number.parseInt(match[1], 10);
}

function normalizeText(raw: string): string {
  return raw.replace(/[\f\n\r]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function capitalize(raw: string): string {
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}
