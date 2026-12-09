'use client';

import { type FormEvent, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { POKEMON_TYPES, type PokemonTypeBadgeDto } from '@mon-dex/shared';
import { ComingSoonModal } from '../../../components/layout/coming-soon-modal';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { buildCatalogUrl, getTypeTheme } from '../type-theme';

const PRIORITY_TYPE_ORDER = [
  'fire',
  'water',
  'electric',
  'grass',
  'ghost',
  'dark',
  'dragon',
];

const TYPE_ICONS: Record<string, string> = {
  fire: '🔥',
  water: '💧',
  electric: '⚡',
  grass: '🌿',
  ghost: '👻',
  dark: '🌙',
  dragon: '🐉',
  ice: '❄️',
  fighting: '🥊',
  poison: '☠️',
  ground: '⛰️',
  flying: '🪽',
  psychic: '🔮',
  bug: '🐛',
  rock: '🪨',
  steel: '⚙️',
  fairy: '✨',
  normal: '⭐',
};

export interface CatalogFiltersProps {
  types: PokemonTypeBadgeDto[];
  initialSearch?: string;
  selectedType?: string;
  dictionary: AppDictionary;
  shinyMode?: boolean;
  onToggleShiny?: () => void;
}

export function CatalogFilters({
  types,
  initialSearch = '',
  selectedType,
  dictionary,
  shinyMode = false,
  onToggleShiny,
}: CatalogFiltersProps) {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const [searchValue, setSearchValue] = useState(initialSearch);
  const [prevInitialSearch, setPrevInitialSearch] = useState(initialSearch);
  const [comingSoonFeature, setComingSoonFeature] = useState<string | null>(
    null,
  );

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

  const baseTypes: PokemonTypeBadgeDto[] =
    types.length > 0
      ? types
      : POKEMON_TYPES.map((slug) => ({
          slug,
          name: dictionary.types[slug],
        }));

  const resolvedTypes = [...baseTypes].sort((a, b) => {
    const idxA = PRIORITY_TYPE_ORDER.indexOf(a.slug);
    const idxB = PRIORITY_TYPE_ORDER.indexOf(b.slug);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return 0;
  });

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
    <>
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <form onSubmit={handleSubmit} className="relative flex-1 min-w-0">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-4 w-4"
              >
                <circle cx="11" cy="11" r="7" />
                <path strokeLinecap="round" d="m20 20-3.5-3.5" />
              </svg>
            </span>

            <input
              id="pokedex-search"
              type="search"
              aria-label={dictionary.catalog.searchLabel}
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder={dictionary.catalog.searchPlaceholder}
              className="w-full rounded-xl border border-slate-700/80 bg-[#121826] py-2.5 pl-8 pr-8 text-[11px] text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 sm:pl-9 sm:pr-12 sm:text-sm"
            />

            <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
              {searchValue.trim().length > 0 ? (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label={dictionary.catalog.clearSearch}
                  className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  ✕
                </button>
              ) : null}

              <button
                type="button"
                aria-label={dictionary.catalog.voiceSearchLabel}
                onClick={() =>
                  setComingSoonFeature(dictionary.catalog.voiceSearchLabel)
                }
                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-800 hover:text-cyan-300"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  className="h-4 w-4"
                >
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path
                    strokeLinecap="round"
                    d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8"
                  />
                </svg>
              </button>
            </div>
          </form>

          <button
            type="button"
            onClick={() => setComingSoonFeature(dictionary.catalog.scanButton)}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-700/80 bg-[#121826] px-2.5 py-2.5 text-[11px] font-bold tracking-wider text-slate-100 transition hover:border-cyan-400/70 hover:text-white sm:gap-1.5 sm:px-3 sm:text-xs"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-4 w-4 text-cyan-300"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M4 16v2a2 2 0 0 0 2 2h2M16 20h2a2 2 0 0 0 2-2v-2"
              />
              <circle cx="12" cy="12" r="2.5" />
            </svg>
            <span>{dictionary.catalog.scanButton}</span>
          </button>
        </div>

        <div
          role="group"
          aria-label={dictionary.catalog.filterByTypeLabel}
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
        >
          {resolvedTypes.map((typeItem) => {
            const isActive = selectedType === typeItem.slug;
            const theme = getTypeTheme(typeItem.slug);
            const icon = TYPE_ICONS[typeItem.slug] ?? '•';
            return (
              <button
                key={typeItem.slug}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectType(typeItem.slug)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                  isActive
                    ? 'border-white bg-white/15 text-white ring-1 ring-white/50'
                    : theme.pill
                }`}
              >
                <span aria-hidden="true" className="text-[11px]">
                  {icon}
                </span>
                <span>{typeItem.name}</span>
              </button>
            );
          })}

          <button
            type="button"
            aria-pressed={shinyMode}
            onClick={onToggleShiny}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
              shinyMode
                ? 'border-amber-300 bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/60'
                : 'border-amber-500/60 bg-amber-950/40 text-amber-200 hover:border-amber-400'
            }`}
          >
            <span aria-hidden="true" className="text-[11px]">
              ✨
            </span>
            <span>{dictionary.catalog.shinyFilter}</span>
          </button>
        </div>
      </section>

      <ComingSoonModal
        open={comingSoonFeature !== null}
        onClose={() => setComingSoonFeature(null)}
        dictionary={dictionary}
        featureName={comingSoonFeature ?? undefined}
      />
    </>
  );
}
