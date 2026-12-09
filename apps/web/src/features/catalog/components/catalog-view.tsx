'use client';

import { useState } from 'react';
import Link from 'next/link';
import type {
  PaginatedPokemonsResponseDto,
  PokemonSummaryDto,
  PokemonTypeBadgeDto,
} from '@mon-dex/shared';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { CatalogFilters } from './catalog-filters';
import { CatalogPagination } from './catalog-pagination';
import { DexProgressBanner } from './dex-progress-banner';
import { FeaturedPokemonCard } from './featured-pokemon-card';
import { PokemonCard } from './pokemon-card';

export interface CatalogViewProps {
  catalog: PaginatedPokemonsResponseDto | null;
  types: PokemonTypeBadgeDto[];
  search?: string;
  type?: string;
  dictionary: AppDictionary;
  loadError?: boolean;
  onToggleTeam?: (pokemon: PokemonSummaryDto) => void | Promise<unknown>;
}

export function CatalogView({
  catalog,
  types,
  search,
  type,
  dictionary,
  loadError = false,
  onToggleTeam,
}: CatalogViewProps) {
  const [shinyMode, setShinyMode] = useState(false);

  const showFeatured =
    !loadError &&
    catalog !== null &&
    catalog.items.length > 0 &&
    !search &&
    !type &&
    catalog.page === 1;

  const featuredPokemon = showFeatured
    ? (catalog.items.find((item) => item.id === 6) ?? catalog.items[0])
    : null;

  return (
    <div className="space-y-4">
      <DexProgressBanner dictionary={dictionary} />

      <CatalogFilters
        types={types}
        initialSearch={search}
        selectedType={type}
        dictionary={dictionary}
        shinyMode={shinyMode}
        onToggleShiny={() => setShinyMode((prev) => !prev)}
      />

      {featuredPokemon ? (
        <FeaturedPokemonCard
          pokemon={featuredPokemon}
          dictionary={dictionary}
          shinyMode={shinyMode}
          onToggleTeam={onToggleTeam}
        />
      ) : null}

      {loadError || !catalog ? (
        <section className="rounded-2xl border border-amber-500/40 bg-[#141926] p-8 text-center">
          <h2 className="text-lg font-bold text-amber-300">
            {dictionary.catalog.errorTitle}
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            {dictionary.catalog.errorDescription}
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
          >
            {dictionary.catalog.retry}
          </Link>
        </section>
      ) : catalog.items.length === 0 ? (
        <section className="rounded-2xl border border-slate-700/80 bg-[#121826] p-10 text-center">
          <h2 className="text-lg font-bold text-white">
            {dictionary.catalog.emptyTitle}
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            {dictionary.catalog.emptyDescription}
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
          >
            {dictionary.catalog.resetFilters}
          </Link>
        </section>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
              {dictionary.catalog.browsePokemon}
            </h2>
            <Link
              href="/"
              className="text-xs font-semibold text-cyan-300 transition hover:text-cyan-200"
            >
              {dictionary.catalog.viewAll} →
            </Link>
          </div>

          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
            {catalog.items.map((pokemon) => (
              <li key={pokemon.id} className="min-w-0">
                <PokemonCard
                  pokemon={pokemon}
                  dictionary={dictionary}
                  shinyMode={shinyMode}
                  onToggleTeam={onToggleTeam}
                />
              </li>
            ))}
          </ul>

          <CatalogPagination
            page={catalog.page}
            totalPages={catalog.totalPages}
            search={search}
            type={type}
            dictionary={dictionary}
          />
        </div>
      )}
    </div>
  );
}
