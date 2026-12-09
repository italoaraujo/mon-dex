import type {
  EvolutionChainNodeDto,
  PokemonAbilityDetailDto,
  PokemonBaseStatsDto,
  PokemonDetailDto,
  PokemonSummaryDto,
  SupportedLocale,
} from '@mon-dex/shared';

export interface LocalizedTextEntry {
  name: string;
  description?: string | null;
  genus?: string | null;
  flavorText?: string | null;
}

export class LocalizedTextMap {
  private readonly entries: Readonly<Record<string, LocalizedTextEntry>>;

  constructor(entries: Record<string, LocalizedTextEntry>) {
    this.entries = { ...entries };
  }

  resolve(locale: SupportedLocale): {
    name: string;
    description: string | null;
    genus: string | null;
    flavorText: string | null;
  } {
    const primary = this.entries[locale];
    const fallback = this.entries['en'] ?? Object.values(this.entries)[0];

    return {
      name: primary?.name ?? fallback?.name ?? '',
      description: primary?.description ?? fallback?.description ?? null,
      genus: primary?.genus ?? fallback?.genus ?? null,
      flavorText: primary?.flavorText ?? fallback?.flavorText ?? null,
    };
  }

  rawEntries(): Readonly<Record<string, LocalizedTextEntry>> {
    return this.entries;
  }
}

export class PokemonBaseStats {
  constructor(
    public readonly hp: number,
    public readonly attack: number,
    public readonly defense: number,
    public readonly specialAttack: number,
    public readonly specialDefense: number,
    public readonly speed: number,
  ) {
    const values = [hp, attack, defense, specialAttack, specialDefense, speed];
    if (values.some((v) => !Number.isInteger(v) || v < 0)) {
      throw new Error('Base stats must be non-negative integers');
    }
  }

  get total(): number {
    return (
      this.hp +
      this.attack +
      this.defense +
      this.specialAttack +
      this.specialDefense +
      this.speed
    );
  }

  toDto(): PokemonBaseStatsDto {
    return {
      hp: this.hp,
      attack: this.attack,
      defense: this.defense,
      specialAttack: this.specialAttack,
      specialDefense: this.specialDefense,
      speed: this.speed,
      total: this.total,
    };
  }
}

export interface CatalogPokemonTypeSlot {
  slot: number;
  slug: string;
  translations: LocalizedTextMap;
}

export interface CatalogPokemonAbilitySlot {
  slot: number;
  slug: string;
  isHidden: boolean;
  translations: LocalizedTextMap;
}

export interface CatalogPokemonProps {
  id: number;
  slug: string;
  heightDecimeters: number;
  weightHectograms: number;
  spriteDefault: string;
  spriteArtwork: string;
  stats: PokemonBaseStats;
  translations: LocalizedTextMap;
  types: CatalogPokemonTypeSlot[];
  abilities: CatalogPokemonAbilitySlot[];
  evolutionChainId: number | null;
}

export class CatalogPokemon {
  public readonly id: number;
  public readonly slug: string;
  public readonly heightDecimeters: number;
  public readonly weightHectograms: number;
  public readonly spriteDefault: string;
  public readonly spriteArtwork: string;
  public readonly stats: PokemonBaseStats;
  public readonly translations: LocalizedTextMap;
  public readonly types: readonly CatalogPokemonTypeSlot[];
  public readonly abilities: readonly CatalogPokemonAbilitySlot[];
  public readonly evolutionChainId: number | null;

  constructor(props: CatalogPokemonProps) {
    if (!Number.isInteger(props.id) || props.id <= 0) {
      throw new Error('Pokemon id must be a positive integer');
    }
    this.id = props.id;
    this.slug = props.slug;
    this.heightDecimeters = props.heightDecimeters;
    this.weightHectograms = props.weightHectograms;
    this.spriteDefault = props.spriteDefault;
    this.spriteArtwork = props.spriteArtwork;
    this.stats = props.stats;
    this.translations = props.translations;
    this.types = [...props.types].sort((a, b) => a.slot - b.slot);
    this.abilities = [...props.abilities].sort((a, b) => a.slot - b.slot);
    this.evolutionChainId = props.evolutionChainId;
  }

  toSummaryDto(locale: SupportedLocale): PokemonSummaryDto {
    const localized = this.translations.resolve(locale);
    return {
      id: this.id,
      slug: this.slug,
      name: localized.name,
      spriteDefault: this.spriteDefault,
      spriteArtwork: this.spriteArtwork,
      types: this.types.map((typeSlot) => ({
        slug: typeSlot.slug,
        name: typeSlot.translations.resolve(locale).name,
      })),
      stats: this.stats.toDto(),
    };
  }

  toDetailDto(
    locale: SupportedLocale,
    evolutionChain: EvolutionChainNodeDto | null,
  ): PokemonDetailDto {
    const localized = this.translations.resolve(locale);
    const abilities: PokemonAbilityDetailDto[] = this.abilities.map((ability) => {
      const abilityText = ability.translations.resolve(locale);
      return {
        slug: ability.slug,
        name: abilityText.name,
        description: abilityText.description,
        isHidden: ability.isHidden,
      };
    });

    return {
      ...this.toSummaryDto(locale),
      heightDecimeters: this.heightDecimeters,
      weightHectograms: this.weightHectograms,
      genus: localized.genus,
      flavorText: localized.flavorText,
      stats: this.stats.toDto(),
      abilities,
      evolutionChain,
    };
  }
}
