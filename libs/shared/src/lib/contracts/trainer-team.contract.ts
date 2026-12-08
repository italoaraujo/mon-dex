import { z } from 'zod';
import { PokemonSummarySchema } from './catalog.contract';

export const MAX_TEAM_SLOTS = 6 as const;
export const GUEST_TEAM_STORAGE_KEY = 'mondex.guestTeam.v1' as const;

export const PokemonIdSchema = z.coerce.number().int().positive();

export const AddTeamMemberSchema = z.object({
  pokemonId: PokemonIdSchema,
});
export type AddTeamMemberRequest = z.infer<typeof AddTeamMemberSchema>;

export const ReorderTeamSlotsSchema = z.object({
  pokemonIds: z
    .array(PokemonIdSchema)
    .min(1)
    .max(MAX_TEAM_SLOTS)
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'pokemonIds cannot contain duplicate entries',
    }),
});
export type ReorderTeamSlotsRequest = z.infer<typeof ReorderTeamSlotsSchema>;

export const MergeGuestTeamSchema = z.object({
  pokemonIds: z.array(PokemonIdSchema).max(MAX_TEAM_SLOTS),
});
export type MergeGuestTeamRequest = z.infer<typeof MergeGuestTeamSchema>;

export const TeamSlotDtoSchema = z.object({
  slotPosition: z.number().int().min(1).max(MAX_TEAM_SLOTS),
  pokemonId: PokemonIdSchema,
  addedAt: z.string(),
  pokemon: PokemonSummarySchema,
});
export type TeamSlotDto = z.infer<typeof TeamSlotDtoSchema>;

export const TrainerTeamResponseSchema = z.object({
  teamId: z.string(),
  slots: z.array(TeamSlotDtoSchema).max(MAX_TEAM_SLOTS),
});
export type TrainerTeamResponseDto = z.infer<typeof TrainerTeamResponseSchema>;

export const TeamMergeResponseSchema = z.object({
  team: TrainerTeamResponseSchema,
  mergedIds: z.array(PokemonIdSchema),
  skippedDuplicateIds: z.array(PokemonIdSchema),
  skippedOverflowIds: z.array(PokemonIdSchema),
  skippedInvalidIds: z.array(PokemonIdSchema),
});
export type TeamMergeResponseDto = z.infer<typeof TeamMergeResponseSchema>;

export function parseGuestTeamStorage(raw: string | null | undefined): number[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<number>();
    const result: number[] = [];
    for (const item of parsed) {
      if (typeof item !== 'number' || !Number.isInteger(item) || item <= 0) {
        continue;
      }
      if (seen.has(item)) continue;
      seen.add(item);
      result.push(item);
      if (result.length >= MAX_TEAM_SLOTS) break;
    }
    return result;
  } catch {
    return [];
  }
}
