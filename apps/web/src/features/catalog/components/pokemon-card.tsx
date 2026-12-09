'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { PokemonBaseStatsDto, PokemonSummaryDto } from '@mon-dex/shared';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { useTeamContext } from '../../team/team-context';
import { formatPokedexNumber, getTypeTheme } from '../type-theme';

export interface PokemonCardProps {
  pokemon: PokemonSummaryDto;
  dictionary: AppDictionary;
  inTeam?: boolean;
  isTeamFull?: boolean;
  shinyMode?: boolean;
  onToggleTeam?: (pokemon: PokemonSummaryDto) => void | Promise<unknown>;
}

function getSecondaryStat(
  stats: PokemonBaseStatsDto,
  dictionary: AppDictionary,
): { label: string; value: number } {
  const candidates = [
    { label: dictionary.catalog.statShort.spd, value: stats.speed },
    { label: dictionary.catalog.statShort.atk, value: stats.attack },
    { label: dictionary.catalog.statShort.def, value: stats.defense },
  ];
  return candidates.reduce((best, curr) =>
    curr.value > best.value ? curr : best,
  );
}

export function PokemonCard({
  pokemon,
  dictionary,
  inTeam,
  isTeamFull,
  shinyMode = false,
  onToggleTeam,
}: PokemonCardProps) {
  const team = useTeamContext();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const primaryTheme = getTypeTheme(pokemon.types[0]?.slug);
  const imageSrc = pokemon.spriteArtwork || pokemon.spriteDefault;
  const activeInTeam = inTeam ?? team.isInTeam(pokemon.id);
  const teamIsFull = isTeamFull ?? team.slotCount >= team.maxSlots;

  const secondaryStat = pokemon.stats
    ? getSecondaryStat(pokemon.stats, dictionary)
    : null;

  const handleHeartClick = async () => {
    setFeedback(null);
    if (onToggleTeam) {
      await onToggleTeam(pokemon);
      return;
    }

    if (!activeInTeam && teamIsFull) {
      setFeedback(dictionary.team.errorTeamFull);
      return;
    }

    setBusy(true);
    try {
      const result = await team.togglePokemon(pokemon);
      if (!result.ok && result.errorCode === 'TEAM_FULL') {
        setFeedback(dictionary.team.errorTeamFull);
      } else if (!result.ok && result.errorCode) {
        setFeedback(dictionary.team.errorGeneric);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <article
      className={`relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${primaryTheme.cardBorder} ${primaryTheme.cardBg}`}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="font-mono text-[11px] font-semibold text-slate-400">
          {formatPokedexNumber(pokemon.id)}
        </span>

        <button
          type="button"
          disabled={busy}
          aria-pressed={activeInTeam}
          aria-label={
            activeInTeam ? dictionary.team.inTeam : dictionary.team.addToTeam
          }
          onClick={handleHeartClick}
          className="shrink-0 rounded-full p-0.5 leading-none transition hover:bg-white/10"
        >
          <span
            aria-hidden="true"
            className={`text-base leading-none ${
              activeInTeam ? 'text-rose-500' : 'text-slate-400 hover:text-rose-400'
            }`}
          >
            {activeInTeam ? '♥' : '♡'}
          </span>
        </button>
      </div>

      <Link
        href={`/pokemon/${pokemon.slug}`}
        className="group relative mt-0.5 block min-h-[74px]"
      >
        <div className="relative z-10 pr-12 sm:pr-20">
          <h3 className="text-[13px] font-bold capitalize leading-tight text-white group-hover:text-cyan-300 sm:text-base">
            {pokemon.name}
          </h3>

          <ul className="mt-1 flex flex-wrap gap-1" aria-label={pokemon.name}>
            <li
              className={`inline-block rounded-full border px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-wide sm:px-2 sm:text-[9px] ${primaryTheme.badge}`}
            >
              {pokemon.types.map((t) => t.name).join(' • ')}
            </li>
          </ul>
        </div>

        <div className="pointer-events-none absolute bottom-0 right-0 flex h-14 w-14 items-center justify-center sm:h-20 sm:w-20">
          <Image
            unoptimized
            src={imageSrc}
            alt={pokemon.name}
            width={80}
            height={80}
            className={`h-14 w-14 object-contain transition group-hover:scale-105 sm:h-20 sm:w-20 ${
              shinyMode ? 'hue-rotate-15 saturate-150' : ''
            }`}
          />
          {shinyMode ? (
            <span className="absolute right-0 top-0 text-[10px]" aria-hidden="true">
              ✨
            </span>
          ) : null}
        </div>

        {pokemon.stats && secondaryStat ? (
          <p className="relative z-10 mt-2.5 whitespace-nowrap font-mono text-[9.5px] font-medium text-slate-300 sm:text-[10px]">
            {dictionary.catalog.statShort.hp}{' '}
            <span className="font-bold text-white">{pokemon.stats.hp}</span> •{' '}
            {secondaryStat.label}{' '}
            <span className="font-bold text-white">{secondaryStat.value}</span>
          </p>
        ) : null}
      </Link>

      {feedback ? (
        <p role="alert" className="mt-1 text-[10px] font-medium text-rose-400">
          {feedback}
        </p>
      ) : null}
    </article>
  );
}
