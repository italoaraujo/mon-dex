import type { PokemonTypeSlug } from '@mon-dex/shared';

export interface PokemonTypeTheme {
  badge: string;
  cardBorder: string;
  cardBg: string;
  statBar: string;
}

const DEFAULT_THEME: PokemonTypeTheme = {
  badge: 'bg-slate-200 text-slate-800 border-slate-300',
  cardBorder: 'border-slate-200 hover:border-slate-300',
  cardBg: 'from-slate-50 to-white',
  statBar: 'bg-slate-500',
};

const TYPE_THEMES: Record<PokemonTypeSlug, PokemonTypeTheme> = {
  normal: DEFAULT_THEME,
  fire: {
    badge: 'bg-orange-100 text-orange-800 border-orange-200',
    cardBorder: 'border-orange-200 hover:border-orange-300',
    cardBg: 'from-orange-50/70 to-white',
    statBar: 'bg-orange-500',
  },
  water: {
    badge: 'bg-sky-100 text-sky-800 border-sky-200',
    cardBorder: 'border-sky-200 hover:border-sky-300',
    cardBg: 'from-sky-50/70 to-white',
    statBar: 'bg-sky-500',
  },
  electric: {
    badge: 'bg-amber-100 text-amber-900 border-amber-200',
    cardBorder: 'border-amber-200 hover:border-amber-300',
    cardBg: 'from-amber-50/70 to-white',
    statBar: 'bg-amber-500',
  },
  grass: {
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    cardBorder: 'border-emerald-200 hover:border-emerald-300',
    cardBg: 'from-emerald-50/70 to-white',
    statBar: 'bg-emerald-500',
  },
  ice: {
    badge: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    cardBorder: 'border-cyan-200 hover:border-cyan-300',
    cardBg: 'from-cyan-50/70 to-white',
    statBar: 'bg-cyan-500',
  },
  fighting: {
    badge: 'bg-red-100 text-red-800 border-red-200',
    cardBorder: 'border-red-200 hover:border-red-300',
    cardBg: 'from-red-50/70 to-white',
    statBar: 'bg-red-500',
  },
  poison: {
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    cardBorder: 'border-purple-200 hover:border-purple-300',
    cardBg: 'from-purple-50/70 to-white',
    statBar: 'bg-purple-500',
  },
  ground: {
    badge: 'bg-yellow-100 text-yellow-900 border-yellow-200',
    cardBorder: 'border-yellow-200 hover:border-yellow-300',
    cardBg: 'from-yellow-50/70 to-white',
    statBar: 'bg-yellow-600',
  },
  flying: {
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    cardBorder: 'border-indigo-200 hover:border-indigo-300',
    cardBg: 'from-indigo-50/70 to-white',
    statBar: 'bg-indigo-500',
  },
  psychic: {
    badge: 'bg-pink-100 text-pink-800 border-pink-200',
    cardBorder: 'border-pink-200 hover:border-pink-300',
    cardBg: 'from-pink-50/70 to-white',
    statBar: 'bg-pink-500',
  },
  bug: {
    badge: 'bg-lime-100 text-lime-800 border-lime-200',
    cardBorder: 'border-lime-200 hover:border-lime-300',
    cardBg: 'from-lime-50/70 to-white',
    statBar: 'bg-lime-600',
  },
  rock: {
    badge: 'bg-stone-200 text-stone-800 border-stone-300',
    cardBorder: 'border-stone-200 hover:border-stone-300',
    cardBg: 'from-stone-100/70 to-white',
    statBar: 'bg-stone-600',
  },
  ghost: {
    badge: 'bg-violet-100 text-violet-800 border-violet-200',
    cardBorder: 'border-violet-200 hover:border-violet-300',
    cardBg: 'from-violet-50/70 to-white',
    statBar: 'bg-violet-600',
  },
  dragon: {
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    cardBorder: 'border-blue-200 hover:border-blue-300',
    cardBg: 'from-blue-50/70 to-white',
    statBar: 'bg-blue-600',
  },
  dark: {
    badge: 'bg-zinc-200 text-zinc-900 border-zinc-300',
    cardBorder: 'border-zinc-300 hover:border-zinc-400',
    cardBg: 'from-zinc-100/70 to-white',
    statBar: 'bg-zinc-700',
  },
  steel: {
    badge: 'bg-slate-200 text-slate-800 border-slate-300',
    cardBorder: 'border-slate-300 hover:border-slate-400',
    cardBg: 'from-slate-100/70 to-white',
    statBar: 'bg-slate-600',
  },
  fairy: {
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    cardBorder: 'border-rose-200 hover:border-rose-300',
    cardBg: 'from-rose-50/70 to-white',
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
