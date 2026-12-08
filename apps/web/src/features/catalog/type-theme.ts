import type { PokemonTypeSlug } from '@mon-dex/shared';

export interface PokemonTypeTheme {
  badge: string;
  cardBorder: string;
  cardBg: string;
  statBar: string;
}

const DEFAULT_THEME: PokemonTypeTheme = {
  badge:
    'bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
  cardBorder:
    'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700',
  cardBg: 'from-slate-50 to-white dark:from-slate-900 dark:to-slate-900/80',
  statBar: 'bg-slate-500',
};

const TYPE_THEMES: Record<PokemonTypeSlug, PokemonTypeTheme> = {
  normal: DEFAULT_THEME,
  fire: {
    badge:
      'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-800/70',
    cardBorder:
      'border-orange-200 hover:border-orange-300 dark:border-orange-900/60 dark:hover:border-orange-700/80',
    cardBg: 'from-orange-50/70 to-white dark:from-orange-950/35 dark:to-slate-900',
    statBar: 'bg-orange-500',
  },
  water: {
    badge:
      'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800/70',
    cardBorder:
      'border-sky-200 hover:border-sky-300 dark:border-sky-900/60 dark:hover:border-sky-700/80',
    cardBg: 'from-sky-50/70 to-white dark:from-sky-950/35 dark:to-slate-900',
    statBar: 'bg-sky-500',
  },
  electric: {
    badge:
      'bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/70',
    cardBorder:
      'border-amber-200 hover:border-amber-300 dark:border-amber-900/60 dark:hover:border-amber-700/80',
    cardBg: 'from-amber-50/70 to-white dark:from-amber-950/35 dark:to-slate-900',
    statBar: 'bg-amber-500',
  },
  grass: {
    badge:
      'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/70',
    cardBorder:
      'border-emerald-200 hover:border-emerald-300 dark:border-emerald-900/60 dark:hover:border-emerald-700/80',
    cardBg: 'from-emerald-50/70 to-white dark:from-emerald-950/35 dark:to-slate-900',
    statBar: 'bg-emerald-500',
  },
  ice: {
    badge:
      'bg-cyan-100 text-cyan-800 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-200 dark:border-cyan-800/70',
    cardBorder:
      'border-cyan-200 hover:border-cyan-300 dark:border-cyan-900/60 dark:hover:border-cyan-700/80',
    cardBg: 'from-cyan-50/70 to-white dark:from-cyan-950/35 dark:to-slate-900',
    statBar: 'bg-cyan-500',
  },
  fighting: {
    badge:
      'bg-red-100 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800/70',
    cardBorder:
      'border-red-200 hover:border-red-300 dark:border-red-900/60 dark:hover:border-red-700/80',
    cardBg: 'from-red-50/70 to-white dark:from-red-950/35 dark:to-slate-900',
    statBar: 'bg-red-500',
  },
  poison: {
    badge:
      'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800/70',
    cardBorder:
      'border-purple-200 hover:border-purple-300 dark:border-purple-900/60 dark:hover:border-purple-700/80',
    cardBg: 'from-purple-50/70 to-white dark:from-purple-950/35 dark:to-slate-900',
    statBar: 'bg-purple-500',
  },
  ground: {
    badge:
      'bg-yellow-100 text-yellow-900 border-yellow-200 dark:bg-yellow-950/60 dark:text-yellow-200 dark:border-yellow-800/70',
    cardBorder:
      'border-yellow-200 hover:border-yellow-300 dark:border-yellow-900/60 dark:hover:border-yellow-700/80',
    cardBg: 'from-yellow-50/70 to-white dark:from-yellow-950/35 dark:to-slate-900',
    statBar: 'bg-yellow-600',
  },
  flying: {
    badge:
      'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800/70',
    cardBorder:
      'border-indigo-200 hover:border-indigo-300 dark:border-indigo-900/60 dark:hover:border-indigo-700/80',
    cardBg: 'from-indigo-50/70 to-white dark:from-indigo-950/35 dark:to-slate-900',
    statBar: 'bg-indigo-500',
  },
  psychic: {
    badge:
      'bg-pink-100 text-pink-800 border-pink-200 dark:bg-pink-950/60 dark:text-pink-200 dark:border-pink-800/70',
    cardBorder:
      'border-pink-200 hover:border-pink-300 dark:border-pink-900/60 dark:hover:border-pink-700/80',
    cardBg: 'from-pink-50/70 to-white dark:from-pink-950/35 dark:to-slate-900',
    statBar: 'bg-pink-500',
  },
  bug: {
    badge:
      'bg-lime-100 text-lime-800 border-lime-200 dark:bg-lime-950/60 dark:text-lime-200 dark:border-lime-800/70',
    cardBorder:
      'border-lime-200 hover:border-lime-300 dark:border-lime-900/60 dark:hover:border-lime-700/80',
    cardBg: 'from-lime-50/70 to-white dark:from-lime-950/35 dark:to-slate-900',
    statBar: 'bg-lime-600',
  },
  rock: {
    badge:
      'bg-stone-200 text-stone-800 border-stone-300 dark:bg-stone-800 dark:text-stone-200 dark:border-stone-700',
    cardBorder:
      'border-stone-200 hover:border-stone-300 dark:border-stone-800 dark:hover:border-stone-700',
    cardBg: 'from-stone-100/70 to-white dark:from-stone-900/80 dark:to-slate-900',
    statBar: 'bg-stone-600',
  },
  ghost: {
    badge:
      'bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-800/70',
    cardBorder:
      'border-violet-200 hover:border-violet-300 dark:border-violet-900/60 dark:hover:border-violet-700/80',
    cardBg: 'from-violet-50/70 to-white dark:from-violet-950/35 dark:to-slate-900',
    statBar: 'bg-violet-600',
  },
  dragon: {
    badge:
      'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800/70',
    cardBorder:
      'border-blue-200 hover:border-blue-300 dark:border-blue-900/60 dark:hover:border-blue-700/80',
    cardBg: 'from-blue-50/70 to-white dark:from-blue-950/35 dark:to-slate-900',
    statBar: 'bg-blue-600',
  },
  dark: {
    badge:
      'bg-zinc-200 text-zinc-900 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700',
    cardBorder:
      'border-zinc-300 hover:border-zinc-400 dark:border-zinc-700 dark:hover:border-zinc-600',
    cardBg: 'from-zinc-100/70 to-white dark:from-zinc-900/80 dark:to-slate-900',
    statBar: 'bg-zinc-700',
  },
  steel: {
    badge:
      'bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    cardBorder:
      'border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-600',
    cardBg: 'from-slate-100/70 to-white dark:from-slate-800/80 dark:to-slate-900',
    statBar: 'bg-slate-600',
  },
  fairy: {
    badge:
      'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/70',
    cardBorder:
      'border-rose-200 hover:border-rose-300 dark:border-rose-900/60 dark:hover:border-rose-700/80',
    cardBg: 'from-rose-50/70 to-white dark:from-rose-950/35 dark:to-slate-900',
    statBar: 'bg-rose-500',
  },
};

export function formatPokedexNumber(id: number): string {
  return `#${String(id).padStart(3, '0')}`;
}

export function getTypeTheme(typeSlug: string | undefined): PokemonTypeTheme {
  if (!typeSlug) return DEFAULT_THEME;
  return (TYPE_THEMES as Record<string, PokemonTypeTheme>)[typeSlug] ?? DEFAULT_THEME;
}

export function buildCatalogUrl(
  pathname: string,
  params: { search?: string; type?: string; page?: number },
): string {
  const qs = new URLSearchParams();
  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) {
    qs.set('search', trimmedSearch);
  }
  if (params.type) {
    qs.set('type', params.type);
  }
  if (params.page && params.page > 1) {
    qs.set('page', String(params.page));
  }
  const queryString = qs.toString();
  return queryString.length > 0 ? `${pathname}?${queryString}` : pathname;
}
