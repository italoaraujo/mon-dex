'use client';

import { createContext, use } from 'react';
import {
  type AuthenticatedUserDto,
  MAX_TEAM_SLOTS,
  type PokemonSummaryDto,
  type TeamSlotDto,
} from '@mon-dex/shared';

export interface TeamToggleResult {
  ok: boolean;
  errorCode?: string;
}

export interface TeamMergeSummary {
  mergedCount: number;
  skippedDuplicateCount: number;
  skippedOverflowCount: number;
}

export interface TeamContextValue {
  user: AuthenticatedUserDto | null;
  slots: readonly TeamSlotDto[];
  pokemonIds: readonly number[];
  slotCount: number;
  maxSlots: number;
  isAuthenticated: boolean;
  isHydrated: boolean;
  isPending: boolean;
  lastErrorCode: string | null;
  lastMergeSummary: TeamMergeSummary | null;
  isInTeam: (pokemonId: number) => boolean;
  addPokemon: (pokemon: PokemonSummaryDto) => Promise<TeamToggleResult>;
  removePokemon: (pokemonId: number) => Promise<TeamToggleResult>;
  togglePokemon: (pokemon: PokemonSummaryDto) => Promise<TeamToggleResult>;
  reorderSlots: (
    orderedPokemonIds: readonly number[],
  ) => Promise<TeamToggleResult>;
  moveSlot: (fromIndex: number, toIndex: number) => Promise<TeamToggleResult>;
  notifyAuthenticated: (
    user: AuthenticatedUserDto,
  ) => Promise<TeamMergeSummary | null>;
  notifySignedOut: () => void;
  dismissMergeSummary: () => void;
  clearError: () => void;
}

const noopResult = async (): Promise<TeamToggleResult> => ({
  ok: false,
  errorCode: 'TEAM_PROVIDER_MISSING',
});

export const DEFAULT_TEAM_CONTEXT: TeamContextValue = {
  user: null,
  slots: [],
  pokemonIds: [],
  slotCount: 0,
  maxSlots: MAX_TEAM_SLOTS,
  isAuthenticated: false,
  isHydrated: false,
  isPending: false,
  lastErrorCode: null,
  lastMergeSummary: null,
  isInTeam: () => false,
  addPokemon: noopResult,
  removePokemon: noopResult,
  togglePokemon: noopResult,
  reorderSlots: noopResult,
  moveSlot: noopResult,
  notifyAuthenticated: async () => null,
  notifySignedOut: () => undefined,
  dismissMergeSummary: () => undefined,
  clearError: () => undefined,
};

export const TeamContext =
  createContext<TeamContextValue>(DEFAULT_TEAM_CONTEXT);

export function useTeamContext(): TeamContextValue {
  return use(TeamContext);
}
