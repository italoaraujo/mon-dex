'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { PokemonDetailDto } from '@mon-dex/shared';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { useTeamContext } from '../../team/team-context';
import {
  formatPokedexNumber,
  getTypeTheme,
  getTypeWeaknesses,
} from '../type-theme';
import { EvolutionTree } from './evolution-tree';
import { StatsBars } from './stats-bars';

export interface PokemonDetailViewProps {
  pokemon: PokemonDetailDto;
  dictionary: AppDictionary;
  onToggleTeam?: () => void | Promise<unknown>;
}

type DetailTab = 'overview' | 'stats' | 'evolution' | 'moves';

export function PokemonDetailView({
  pokemon,
  dictionary,
  onToggleTeam,
}: PokemonDetailViewProps) {
  const team = useTeamContext();
  const [activeTab, setActiveTab] = useState<DetailTab>('stats');
  const [shinyMode, setShinyMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [teamFeedback, setTeamFeedback] = useState<string | null>(null);

  const primaryTypeSlug = pokemon.types[0]?.slug;
  const primaryTheme = getTypeTheme(primaryTypeSlug);
  const artworkSrc = pokemon.spriteArtwork || pokemon.spriteDefault;
  const heightMeters = `${(pokemon.heightDecimeters / 10).toFixed(1)} m`;
  const weightKg = `${(pokemon.weightHectograms / 10).toFixed(1)} kg`;
  const resolvedFlavor =
    pokemon.flavorText && pokemon.flavorText.trim().length > 0
      ? pokemon.flavorText
      : dictionary.detail.flavorFallbackNotice;

  const isInTeam = team.isInTeam(pokemon.id);
  const isTeamFull = team.slotCount >= team.maxSlots;
  const weaknesses = getTypeWeaknesses(pokemon.types.map((t) => t.slug));
  const paddedId = formatPokedexNumber(pokemon.id);

  const handleHeartClick = async () => {
    setTeamFeedback(null);
    if (onToggleTeam) {
      await onToggleTeam();
      return;
    }

    if (!isInTeam && isTeamFull) {
      setTeamFeedback(dictionary.team.errorTeamFull);
      return;
    }

    setBusy(true);
    try {
      const result = await team.togglePokemon(pokemon);
      if (!result.ok && result.errorCode === 'TEAM_FULL') {
        setTeamFeedback(dictionary.team.errorTeamFull);
      } else if (!result.ok && result.errorCode) {
        setTeamFeedback(dictionary.team.errorGeneric);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleListenCry = () => {
    try {
      if (typeof Audio === 'undefined') {
        return;
      }
      const audio = new Audio(
        `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${pokemon.id}.ogg`,
      );
      void Promise.resolve(audio.play()).catch(() => undefined);
    } catch {
      // Ignore audio errors in unsupported or headless environments.
    }
  };

  const tabs: Array<{ id: DetailTab; label: string }> = [
    { id: 'overview', label: dictionary.detail.tabs.overview },
    { id: 'stats', label: dictionary.detail.tabs.stats },
    { id: 'evolution', label: dictionary.detail.tabs.evolution },
    { id: 'moves', label: dictionary.detail.tabs.moves },
  ];

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2 py-1">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/"
            aria-label={dictionary.detail.backToCatalog}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-700/80 bg-[#121826] text-slate-200 transition hover:border-cyan-400 hover:text-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              className="h-4 w-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m15 18-6-6 6-6"
              />
            </svg>
          </Link>

          <div className="min-w-0 leading-tight">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {dictionary.detail.pokedexShort} • {paddedId}
            </p>
            <p className="truncate text-sm font-extrabold uppercase tracking-wide text-white">
              {paddedId} • {pokemon.name}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={busy}
            aria-pressed={isInTeam}
            aria-label={
              isInTeam ? dictionary.team.inTeam : dictionary.team.addToTeam
            }
            onClick={handleHeartClick}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-700/80 bg-[#121826] transition hover:border-rose-400"
          >
            <span
              aria-hidden="true"
              className={`text-base leading-none ${
                isInTeam ? 'text-rose-500' : 'text-rose-400'
              }`}
            >
              ♥
            </span>
          </button>

          <button
            type="button"
            aria-pressed={shinyMode}
            aria-label={dictionary.catalog.shinyFilter}
            onClick={() => setShinyMode((prev) => !prev)}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition ${
              shinyMode
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-slate-700/80 bg-[#121826] text-amber-300 hover:border-amber-400'
            }`}
          >
            <span aria-hidden="true" className="text-sm">
              ✨
            </span>
          </button>

          <button
            type="button"
            onClick={handleListenCry}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-[#121826] px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-cyan-400"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-3.5 w-3.5 text-cyan-300"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11 5 6 9H3v6h3l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7m2.8-9.8a9 9 0 0 1 0 12.6"
              />
            </svg>
            <span>{dictionary.detail.listenCry}</span>
          </button>
        </div>
      </header>

      <section className="rounded-2xl bg-gradient-to-br from-amber-400/75 via-emerald-400/40 to-cyan-400/75 p-[1.5px] shadow-[0_0_24px_rgba(34,211,238,0.12)]">
        <div
          className={`relative overflow-hidden rounded-[15px] bg-gradient-to-br p-4 ${primaryTheme.cardBg}`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-24 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 bg-white/[0.02]"
          />

          <div className="relative flex h-44 items-center justify-center">
            <Image
              unoptimized
              src={artworkSrc}
              alt={pokemon.name}
              width={176}
              height={176}
              className={`h-40 w-40 object-contain drop-shadow-[0_0_24px_rgba(250,204,21,0.32)] transition ${
                shinyMode ? 'hue-rotate-15 saturate-150' : ''
              }`}
            />
            {shinyMode ? (
              <span className="absolute right-2 top-2 rounded-full border border-amber-400/60 bg-amber-950/80 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                ✨
              </span>
            ) : null}
          </div>

          <div className="mt-1 flex items-start justify-between gap-2">
            <div>
              <h1 className="text-2xl font-extrabold capitalize tracking-tight text-white">
                {paddedId} • {pokemon.name}
              </h1>
              {pokemon.genus ? (
                <p className="mt-0.5 text-xs font-medium text-slate-300">
                  {pokemon.genus}
                </p>
              ) : null}
            </div>

            <button
              type="button"
              disabled={busy}
              aria-label={dictionary.team.addToTeam}
              onClick={handleHeartClick}
              className="mt-1 rounded-full p-1 text-lg leading-none transition hover:bg-white/10"
            >
              <span
                aria-hidden="true"
                className={isInTeam ? 'text-rose-500' : 'text-slate-300'}
              >
                {isInTeam ? '♥' : '♡'}
              </span>
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {pokemon.types.map((badge) => {
              const badgeTheme = getTypeTheme(badge.slug);
              return (
                <span
                  key={badge.slug}
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badgeTheme.badge}`}
                >
                  ⚡ {badge.name}
                </span>
              );
            })}

            <span className="rounded-full border border-cyan-400/50 bg-cyan-950/50 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-cyan-300">
              {dictionary.catalog.caughtBadge}
            </span>

            <span
              aria-hidden="true"
              className="ml-1 flex items-center gap-1.5 text-sm font-bold"
            >
              <span className="text-sky-400">♂</span>
              <span className="text-rose-400">♀</span>
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <div className="rounded-full border border-slate-600/60 bg-[#0d121d]/75 px-3 py-1 text-[11px] text-slate-300">
              <span className="uppercase text-slate-400">
                {dictionary.detail.heightLabel}:{' '}
              </span>
              <span className="font-bold text-white">{heightMeters}</span>
            </div>
            <div className="rounded-full border border-slate-600/60 bg-[#0d121d]/75 px-3 py-1 text-[11px] text-slate-300">
              <span className="uppercase text-slate-400">
                {dictionary.detail.weightLabel}:{' '}
              </span>
              <span className="font-bold text-white">{weightKg}</span>
            </div>
            <div className="rounded-full border border-slate-600/60 bg-[#0d121d]/75 px-3 py-1 text-[11px] text-slate-300">
              <span className="uppercase text-slate-400">
                {dictionary.detail.baseExpLabel}:{' '}
              </span>
              <span className="font-bold text-white">—</span>
            </div>
          </div>

          {teamFeedback ? (
            <p role="alert" className="mt-2 text-xs font-medium text-rose-400">
              {teamFeedback}
            </p>
          ) : null}
        </div>
      </section>

      <div
        role="tablist"
        aria-label={dictionary.detail.pokedexEntryLabel}
        className="grid grid-cols-4 rounded-xl border border-slate-800 bg-[#121826] p-1"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                isActive
                  ? 'border-b-2 border-cyan-400 bg-slate-800/80 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'moves' ? (
        <section className="rounded-2xl border border-slate-700/80 bg-[#121826] p-6 text-center">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
            {dictionary.nav.comingSoonTitle}
          </h2>
          <p className="mt-2 text-xs text-slate-300">
            {dictionary.nav.comingSoonDescription}
          </p>
        </section>
      ) : null}

      {activeTab === 'stats' || activeTab === 'overview' ? (
        <StatsBars
          stats={pokemon.stats}
          primaryTypeSlug={primaryTypeSlug}
          dictionary={dictionary}
        />
      ) : null}

      {activeTab === 'stats' || activeTab === 'overview' ? (
        <section className="rounded-2xl border border-slate-700/80 bg-[#121826] p-4 shadow-md">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm">
            {dictionary.detail.pokedexEntryLabel}
          </h2>

          <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
            {resolvedFlavor}
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-800 pt-3 sm:grid-cols-2">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {dictionary.detail.abilitiesHeading}
              </h3>
              <ul className="mt-2 flex flex-wrap gap-4">
                {pokemon.abilities.map((ability) => (
                  <li key={ability.slug} className="leading-tight">
                    <span className="block text-xs font-bold capitalize text-white">
                      {ability.name}
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      {ability.isHidden
                        ? dictionary.detail.hiddenAbilityBadge
                        : dictionary.detail.primaryAbilityBadge}
                    </span>
                    {!ability.description ? (
                      <span className="sr-only">
                        {dictionary.detail.noAbilityDescription}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {dictionary.detail.weaknessHeading}
              </h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {weaknesses.map((weakness) => {
                  const wTheme = getTypeTheme(weakness.slug);
                  return (
                    <li
                      key={weakness.slug}
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${wTheme.badge}`}
                    >
                      {dictionary.types[weakness.slug]} ({weakness.multiplier}×)
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>
      ) : null}

      {activeTab === 'stats' ||
      activeTab === 'overview' ||
      activeTab === 'evolution' ? (
        <EvolutionTree
          evolutionChain={pokemon.evolutionChain}
          currentPokemonId={pokemon.id}
          dictionary={dictionary}
        />
      ) : null}
    </div>
  );
}
