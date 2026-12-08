import { z } from 'zod';
import { DEFAULT_LOCALE, SupportedLocaleSchema } from './locale.contract';

export const POKEMON_TYPES = [
  'normal',
  'fire',
  'water',
  'electric',
  'grass',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'dark',
  'steel',
  'fairy',
] as const;

export const PokemonTypeSlugSchema = z.enum(POKEMON_TYPES);
export type PokemonTypeSlug = z.infer<typeof PokemonTypeSlugSchema>;

export const ListPokemonsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(20),
  search: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  type: PokemonTypeSlugSchema.optional(),
  locale: SupportedLocaleSchema.default(DEFAULT_LOCALE),
});
export type ListPokemonsQuery = z.infer<typeof ListPokemonsQuerySchema>;

export const SyncCatalogRequestSchema = z
  .object({
    fromId: z.coerce.number().int().min(1).max(1025).default(1),
    toId: z.coerce.number().int().min(1).max(1025).default(151),
  })
  .refine((val) => val.toId >= val.fromId, {
    message: 'toId must be greater than or equal to fromId',
    path: ['toId'],
  })
  .refine((val) => val.toId - val.fromId + 1 <= 200, {
    message: 'Sync batch cannot exceed 200 Pokemon per request',
    path: ['toId'],
  });
export type SyncCatalogRequest = z.infer<typeof SyncCatalogRequestSchema>;

export const PokemonTypeBadgeSchema = z.object({
  slug: z.string(),
  name: z.string(),
});
export type PokemonTypeBadgeDto = z.infer<typeof PokemonTypeBadgeSchema>;

export const PokemonBaseStatsSchema = z.object({
  hp: z.number().int().min(0),
  attack: z.number().int().min(0),
  defense: z.number().int().min(0),
  specialAttack: z.number().int().min(0),
  specialDefense: z.number().int().min(0),
  speed: z.number().int().min(0),
  total: z.number().int().min(0),
});
export type PokemonBaseStatsDto = z.infer<typeof PokemonBaseStatsSchema>;

export const PokemonSummarySchema = z.object({
  id: z.number().int().positive(),
  slug: z.string(),
  name: z.string(),
  spriteDefault: z.string(),
  spriteArtwork: z.string(),
  types: z.array(PokemonTypeBadgeSchema),
  stats: PokemonBaseStatsSchema.optional(),
});
export type PokemonSummaryDto = z.infer<typeof PokemonSummarySchema>;

export const PaginatedPokemonsResponseSchema = z.object({
  items: z.array(PokemonSummarySchema),
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
});
export type PaginatedPokemonsResponseDto = z.infer<
  typeof PaginatedPokemonsResponseSchema
>;

export const PokemonAbilityDetailSchema = z.object({
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  isHidden: z.boolean(),
});
export type PokemonAbilityDetailDto = z.infer<typeof PokemonAbilityDetailSchema>;

export interface EvolutionChainNodeDto {
  speciesId: number;
  slug: string;
  name: string;
  spriteUrl: string | null;
  minLevel: number | null;
  trigger: string | null;
  itemSlug: string | null;
  isSynced: boolean;
  evolvesTo: EvolutionChainNodeDto[];
}

export const EvolutionChainNodeSchema: z.ZodType<EvolutionChainNodeDto> = z.lazy(
  () =>
    z.object({
      speciesId: z.number().int().positive(),
      slug: z.string(),
      name: z.string(),
      spriteUrl: z.string().nullable(),
      minLevel: z.number().int().nullable(),
      trigger: z.string().nullable(),
      itemSlug: z.string().nullable(),
      isSynced: z.boolean(),
      evolvesTo: z.array(EvolutionChainNodeSchema),
    }),
);

export const PokemonDetailSchema = PokemonSummarySchema.extend({
  heightDecimeters: z.number().int().min(0),
  weightHectograms: z.number().int().min(0),
  genus: z.string().nullable(),
  flavorText: z.string().nullable(),
  stats: PokemonBaseStatsSchema,
  abilities: z.array(PokemonAbilityDetailSchema),
  evolutionChain: EvolutionChainNodeSchema.nullable(),
});
export type PokemonDetailDto = z.infer<typeof PokemonDetailSchema>;

export const SyncCatalogResponseSchema = z.object({
  fromId: z.number().int().positive(),
  toId: z.number().int().positive(),
  syncedCount: z.number().int().min(0),
  status: z.enum(['COMPLETED']),
});
export type SyncCatalogResponseDto = z.infer<typeof SyncCatalogResponseSchema>;
