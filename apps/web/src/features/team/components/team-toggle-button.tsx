'use client';

import type { PokemonSummaryDto } from '@mon-dex/shared';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { useTeamContext } from '../team-context';

export interface TeamToggleButtonProps {
  pokemon: PokemonSummaryDto;
  dictionary: AppDictionary;
  inTeam?: boolean;
  isTeamFull?: boolean;
  onToggle?: (pokemon: PokemonSummaryDto) => void | Promise<unknown>;
}

export function TeamToggleButton({
  pokemon,
  dictionary,
  inTeam,
  isTeamFull,
  onToggle,
}: TeamToggleButtonProps) {
  const team = useTeamContext();
  const resolvedInTeam = inTeam ?? team.isInTeam(pokemon.id);
  const resolvedIsFull = isTeamFull ?? team.slotCount >= team.maxSlots;
  const isDisabled = !resolvedInTeam && resolvedIsFull;

  const label = resolvedInTeam
    ? dictionary.team.inTeam
    : resolvedIsFull
      ? dictionary.team.teamFull
      : dictionary.team.addToTeam;

  const handleClick = () => {
    if (onToggle) {
      void onToggle(pokemon);
      return;
    }
    void team.togglePokemon(pokemon);
  };

  return (
    <button
      type="button"
      aria-pressed={resolvedInTeam}
      disabled={isDisabled || team.isPending}
      onClick={handleClick}
      className={`w-full rounded-xl px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
        resolvedInTeam
          ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
          : 'border border-slate-200 bg-white text-slate-800 hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-red-500 dark:hover:bg-red-950/40 dark:hover:text-red-300'
      }`}
    >
      {label}
    </button>
  );
}
