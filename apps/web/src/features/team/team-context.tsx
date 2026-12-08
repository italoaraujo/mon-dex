'use client';

import { createContext, use } from 'react';
import { MAX_TEAM_SLOTS, type PokemonSummaryDto } from '@mon-dex/shared';

export interface TeamToggleResult {
  ok: boolean;
  errorCode?: string;
}

export interface TeamContextValue {
  pokemonIds: readonly number[];
  slotCount: number;
  maxSlots: number;
  isAuthenticated: boolean;
  isPending: boolean;
  isInTeam: (pokemonId: number) => boolean;
  togglePokemon: (pokemon: PokemonSummaryDto) => Promise<TeamToggleResult>;
}

const DEFAULT_TEAM_CONTEXT: TeamContextValue = {
  pokemonIds: [],
  slotCount: 0,
  maxSlots: MAX_TEAM_SLOTS,
  isAuthenticated: false,
  isPending: false,
  isInTeam: () => false,
  togglePokemon: async () => ({ ok: false, errorCode: 'TEAM_PROVIDER_MISSING' }),
};

export const TeamContext = createContext<TeamContextValue>(DEFAULT_TEAM_CONTEXT);

export function useTeamContext(): TeamContextValue {
  return use(TeamContext);
}
