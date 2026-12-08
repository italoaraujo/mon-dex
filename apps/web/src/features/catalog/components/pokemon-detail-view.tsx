import Image from 'next/image';
import Link from 'next/link';
import type { PokemonDetailDto } from '@mon-dex/shared';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { TeamToggleButton } from '../../team/components/team-toggle-button';
import { formatPokedexNumber, getTypeTheme } from '../type-theme';
import { EvolutionTree } from './evolution-tree';
import { StatsBars } from './stats-bars';

export interface PokemonDetailViewProps {
  pokemon: PokemonDetailDto;
  dictionary: AppDictionary;
  onToggleTeam?: () => void | Promise<unknown>;
}

export function PokemonDetailView({
  pokemon,
  dictionary,
  onToggleTeam,
}: PokemonDetailViewProps) {
  const primaryTypeSlug = pokemon.types[0]?.slug;
  const primaryTheme = getTypeTheme(primaryTypeSlug);
  const artworkSrc = pokemon.spriteArtwork || pokemon.spriteDefault;
  const heightMeters = `${(pokemon.heightDecimeters / 10).toFixed(1)} m`;
  const weightKg = `${(pokemon.weightHectograms / 10).toFixed(1)} kg`;
  const resolvedFlavor =
    pokemon.flavorText && pokemon.flavorText.trim().length > 0
      ? pokemon.flavorText
      : dictionary.detail.flavorFallbackNotice;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-red-600"
        >
          <span aria-hidden="true">&lt;-</span>
          <span>{dictionary.detail.backToCatalog}</span>
        </Link>
      </div>

      <section
        className={`rounded-3xl border bg-gradient-to-br p-6 shadow-sm sm:p-8 ${primaryTheme.cardBorder} ${primaryTheme.cardBg}`}
      >
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[240px_1fr]">
          <div className="flex h-56 items-center justify-center rounded-2xl bg-white/85 p-4 shadow-inner">
            <Image
              unoptimized
              src={artworkSrc}
              alt={pokemon.name}
              width={200}
              height={200}
              className="h-44 w-44 object-contain"
            />
          </div>

          <div className="space-y-4">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-slate-500">
                {dictionary.detail.pokedexEntryLabel}{' '}
                {formatPokedexNumber(pokemon.id)}
              </p>
              <h1 className="mt-1 text-3xl font-extrabold capitalize text-slate-900">
                {pokemon.name}
              </h1>
              {pokemon.genus ? (
                <p className="mt-0.5 text-sm font-medium text-slate-600">
                  {pokemon.genus}
                </p>
              ) : null}
            </div>

            <ul className="flex flex-wrap gap-2">
              {pokemon.types.map((badge) => {
                const badgeTheme = getTypeTheme(badge.slug);
                return (
                  <li
                    key={badge.slug}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${badgeTheme.badge}`}
                  >
                    {badge.name}
                  </li>
                );
              })}
            </ul>

            <p className="max-w-2xl text-sm leading-relaxed text-slate-700">
              {resolvedFlavor}
            </p>

            <div className="grid max-w-md grid-cols-2 gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-3.5 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  {dictionary.detail.heightLabel}
                </p>
                <p className="font-bold text-slate-900">{heightMeters}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  {dictionary.detail.weightLabel}
                </p>
                <p className="font-bold text-slate-900">{weightKg}</p>
              </div>
            </div>

            <div className="max-w-xs">
              <TeamToggleButton
                pokemon={pokemon}
                dictionary={dictionary}
                onToggle={onToggleTeam ? () => onToggleTeam() : undefined}
              />
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <StatsBars
          stats={pokemon.stats}
          primaryTypeSlug={primaryTypeSlug}
          dictionary={dictionary}
        />

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            {dictionary.detail.abilitiesHeading}
          </h2>
          <ul className="space-y-3">
            {pokemon.abilities.map((ability) => (
              <li
                key={ability.slug}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold capitalize text-slate-900">
                    {ability.name}
                  </span>
                  {ability.isHidden ? (
                    <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-semibold text-purple-800">
                      {dictionary.detail.hiddenAbilityBadge}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {ability.description?.trim() ||
                    dictionary.detail.noAbilityDescription}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <EvolutionTree
        evolutionChain={pokemon.evolutionChain}
        currentPokemonId={pokemon.id}
        dictionary={dictionary}
      />
    </div>
  );
}
