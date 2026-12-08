import Link from 'next/link';
import type {
  PaginatedPokemonsResponseDto,
  PokemonSummaryDto,
  PokemonTypeBadgeDto,
} from '@mon-dex/shared';
import { formatTemplate } from '../../../i18n/cookie';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { CatalogFilters } from './catalog-filters';
import { CatalogPagination } from './catalog-pagination';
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
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-red-200/70 bg-gradient-to-r from-red-600 to-rose-600 p-6 text-white shadow-sm">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {dictionary.catalog.heroTitle}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-red-50 sm:text-base">
          {dictionary.catalog.heroSubtitle}
        </p>
      </section>

      <CatalogFilters
        types={types}
        initialSearch={search}
        selectedType={type}
        dictionary={dictionary}
      />

      {loadError || !catalog ? (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center dark:border-amber-800/70 dark:bg-amber-950/40">
          <h2 className="text-lg font-bold text-amber-900 dark:text-amber-200">
            {dictionary.catalog.errorTitle}
          </h2>
          <p className="mt-2 text-sm text-amber-800 dark:text-amber-300">
            {dictionary.catalog.errorDescription}
          </p>
        </section>
      ) : catalog.items.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {dictionary.catalog.emptyTitle}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {dictionary.catalog.emptyDescription}
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
          >
            {dictionary.catalog.resetFilters}
          </Link>
        </section>
      ) : (
        <div className="space-y-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {formatTemplate(dictionary.catalog.resultsSummary, {
              shown: catalog.items.length,
              total: catalog.totalItems,
            })}
          </p>

          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {catalog.items.map((pokemon) => (
              <li key={pokemon.id}>
                <PokemonCard
                  pokemon={pokemon}
                  dictionary={dictionary}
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
