'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { PokemonSummaryDto } from '@mon-dex/shared';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { useTeamContext } from '../../team/team-context';
import { formatPokedexNumber, getTypeTheme } from '../type-theme';

export interface FeaturedPokemonCardProps {
  pokemon: PokemonSummaryDto;
  dictionary: AppDictionary;
  shinyMode?: boolean;
  onToggleTeam?: (pokemon: PokemonSummaryDto) => void | Promise<unknown>;
}

const STAT_MAX = 160;

export function FeaturedPokemonCard({
  pokemon,
  dictionary,
  shinyMode = false,
  onToggleTeam,
}: FeaturedPokemonCardProps) {
  const team = useTeamContext();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isInTeam = team.isInTeam(pokemon.id);
  const isTeamFull = team.slotCount >= team.maxSlots;
  const imageSrc = pokemon.spriteArtwork || pokemon.spriteDefault;
  const stats = pokemon.stats ?? {
    hp: 78,
    attack: 84,
    defense: 78,
    specialAttack: 109,
    specialDefense: 85,
    speed: 100,
    total: 534,
  };

  const statRows = [
    { key: 'hp', label: dictionary.catalog.statShort.hp, value: stats.hp },
    { key: 'atk', label: dictionary.catalog.statShort.atk, value: stats.attack },
    { key: 'def', label: dictionary.catalog.statShort.def, value: stats.defense },
    {
      key: 'spAtk',
      label: dictionary.catalog.statShort.spAtk,
      value: stats.specialAttack,
    },
    {
      key: 'spDef',
      label: dictionary.catalog.statShort.spDef,
      value: stats.specialDefense,
    },
    { key: 'spd', label: dictionary.catalog.statShort.spd, value: stats.speed },
  ];

  const handleHeartClick = async () => {
    setFeedback(null);
    if (onToggleTeam) {
      await onToggleTeam(pokemon);
      return;
    }

    if (!isInTeam && isTeamFull) {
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
    <section aria-label={dictionary.catalog.pokemonOfTheDay} className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
          {dictionary.catalog.pokemonOfTheDay}
        </h2>
        <span className="text-xs font-medium text-slate-400">
          {dictionary.catalog.featuredBadge}
        </span>
      </div>

      <article className="relative overflow-hidden rounded-2xl border border-slate-700/80 bg-gradient-to-br from-[#181f2e] via-[#131926] to-[#0f1420] p-4 shadow-lg">
        <div className="grid grid-cols-12 items-center gap-2">
          <div className="col-span-7 space-y-2.5 sm:col-span-8">
            <div className="flex items-center gap-2">
              <Link
                href={`/pokemon/${pokemon.slug}`}
                className="truncate text-base font-extrabold capitalize text-white hover:text-cyan-300 sm:text-xl"
              >
                {formatPokedexNumber(pokemon.id)} • {pokemon.name}
              </Link>
              <button
                type="button"
                disabled={busy}
                aria-pressed={isInTeam}
                aria-label={
                  isInTeam
                    ? dictionary.team.removeFromTeam
                    : dictionary.team.addToTeam
                }
                onClick={handleHeartClick}
                className="shrink-0 rounded-full p-1 transition hover:bg-white/10"
              >
                <span
                  aria-hidden="true"
                  className={`text-lg leading-none ${
                    isInTeam ? 'text-rose-500' : 'text-rose-400/90'
                  }`}
                >
                  {isInTeam ? '♥' : '♡'}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {pokemon.types.map((badge) => {
                const theme = getTypeTheme(badge.slug);
                return (
                  <span
                    key={badge.slug}
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${theme.badge}`}
                  >
                    {badge.name}
                  </span>
                );
              })}
              <span className="ml-1 text-[11px] font-bold tracking-wide text-cyan-300">
                {dictionary.catalog.caughtBadge}
              </span>
            </div>

            <ul className="space-y-1.5 pt-0.5" aria-label={dictionary.detail.statsHeading}>
              {statRows.map((row) => {
                const pct = Math.min(100, Math.round((row.value / STAT_MAX) * 100));
                return (
                  <li key={row.key} className="flex items-center gap-2">
                    <span className="w-14 shrink-0 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      {row.label}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800/90">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-emerald-400 via-amber-400 to-rose-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-7 shrink-0 text-right font-mono text-[11px] font-bold text-slate-100">
                      {row.value}
                    </span>
                  </li>
                );
              })}
            </ul>

            <p className="whitespace-nowrap pt-0.5 text-[11px] text-slate-400">
              {dictionary.catalog.baseStatTotal}:{' '}
              <span className="font-semibold text-slate-200">{stats.total}</span>{' '}
              • {dictionary.catalog.evolutionLabel}:{' '}
              <span className="font-semibold text-slate-200">
                {dictionary.catalog.evolutionLevelValue}
              </span>
            </p>

            {feedback ? (
              <p role="alert" className="text-[11px] font-medium text-rose-400">
                {feedback}
              </p>
            ) : null}
          </div>

          <Link
            href={`/pokemon/${pokemon.slug}`}
            className="col-span-5 flex items-center justify-center sm:col-span-4"
          >
            <div className="relative flex h-36 w-full items-center justify-center sm:h-44">
              <Image
                unoptimized
                src={imageSrc}
                alt={pokemon.name}
                width={176}
                height={176}
                className={`h-36 w-36 object-contain drop-shadow-[0_8px_20px_rgba(249,115,22,0.28)] transition hover:scale-105 sm:h-44 sm:w-44 ${
                  shinyMode ? 'hue-rotate-15 saturate-150' : ''
                }`}
              />
              {shinyMode ? (
                <span className="absolute right-0 top-0 rounded-full border border-amber-400/60 bg-amber-950/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                  ✨
                </span>
              ) : null}
            </div>
          </Link>
        </div>
      </article>
    </section>
  );
}
