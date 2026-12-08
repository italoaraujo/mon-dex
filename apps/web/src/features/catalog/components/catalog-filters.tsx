'use client';

import { type FormEvent, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { POKEMON_TYPES, type PokemonTypeBadgeDto } from '@mon-dex/shared';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { buildCatalogUrl, getTypeTheme } from '../type-theme';

export interface CatalogFiltersProps {
  types: PokemonTypeBadgeDto[];
  initialSearch?: string;
  selectedType?: string;
  dictionary: AppDictionary;
}

export function CatalogFilters({
  types,
  initialSearch = '',
  selectedType,
  dictionary,
}: CatalogFiltersProps) {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const [searchValue, setSearchValue] = useState(initialSearch);
  const [prevInitialSearch, setPrevInitialSearch] = useState(initialSearch);

  if (initialSearch !== prevInitialSearch) {
    setPrevInitialSearch(initialSearch);
    setSearchValue(initialSearch);
  }

  useEffect(() => {
    const trimmed = searchValue.trim();
    if (trimmed === initialSearch.trim()) {
      return;
    }

    const timer = setTimeout(() => {
      router.push(
        buildCatalogUrl(pathname, {
          search: trimmed || undefined,
          type: selectedType,
          page: 1,
        }),
      );
    }, 300);

    return () => clearTimeout(timer);
  }, [searchValue, initialSearch, selectedType, pathname, router]);

  const resolvedTypes: PokemonTypeBadgeDto[] =
    types.length > 0
      ? types
      : POKEMON_TYPES.map((slug) => ({
          slug,
          name: dictionary.types[slug],
        }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    router.push(
      buildCatalogUrl(pathname, {
        search: searchValue.trim() || undefined,
        type: selectedType,
        page: 1,
      }),
    );
  };

  const handleClearSearch = () => {
    setSearchValue('');
    router.push(
      buildCatalogUrl(pathname, {
        search: undefined,
        type: selectedType,
        page: 1,
      }),
    );
  };

  const handleSelectType = (typeSlug: string | undefined) => {
    const nextType = selectedType === typeSlug ? undefined : typeSlug;
    router.push(
      buildCatalogUrl(pathname, {
        search: searchValue.trim() || undefined,
        type: nextType,
        page: 1,
      }),
    );
  };

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <label
            htmlFor="pokedex-search"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
          >
            {dictionary.catalog.searchLabel}
          </label>
          <input
            id="pokedex-search"
            type="search"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder={dictionary.catalog.searchPlaceholder}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
          />
        </div>

        {searchValue.trim().length > 0 ? (
          <div className="flex items-end">
            <button
              type="button"
              onClick={handleClearSearch}
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {dictionary.catalog.clearSearch}
            </button>
          </div>
        ) : null}
      </form>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
          {dictionary.catalog.filterByTypeLabel}
        </p>
        <div
          role="group"
          aria-label={dictionary.catalog.filterByTypeLabel}
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            aria-pressed={!selectedType}
            onClick={() => handleSelectType(undefined)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              !selectedType
                ? 'border-red-600 bg-red-600 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {dictionary.catalog.allTypesLabel}
          </button>

          {resolvedTypes.map((typeItem) => {
            const isActive = selectedType === typeItem.slug;
            const theme = getTypeTheme(typeItem.slug);
            return (
              <button
                key={typeItem.slug}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectType(typeItem.slug)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  isActive
                    ? 'border-slate-900 bg-slate-900 text-white ring-2 ring-slate-900/20 dark:border-white dark:bg-white dark:text-slate-900 dark:ring-white/20'
                    : `${theme.badge} hover:opacity-90`
                }`}
              >
                {typeItem.name}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
