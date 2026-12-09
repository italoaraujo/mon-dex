import type { PokemonTypeSlug } from '@mon-dex/shared';

export interface PokemonTypeTheme {
  badge: string;
  pill: string;
  cardBorder: string;
  cardBg: string;
  statBar: string;
}

const DEFAULT_THEME: PokemonTypeTheme = {
  badge: 'bg-slate-700/80 text-slate-100 border-slate-500/40',
  pill: 'border-slate-600/60 bg-slate-900/80 text-slate-200 hover:border-slate-400',
  cardBorder: 'border-slate-700/70 hover:border-slate-500/80',
  cardBg: 'from-[#171d2b] via-[#131926] to-[#0f1420]',
  statBar: 'bg-slate-400',
};

const TYPE_THEMES: Record<PokemonTypeSlug, PokemonTypeTheme> = {
  normal: DEFAULT_THEME,
  fire: {
    badge: 'bg-orange-600/90 text-white border-orange-400/50',
    pill: 'border-orange-500/60 bg-orange-950/50 text-orange-200 hover:border-orange-400',
    cardBorder: 'border-orange-500/40 hover:border-orange-400/70',
    cardBg: 'from-[#281812] via-[#1b1416] to-[#111622]',
    statBar: 'bg-orange-500',
  },
  water: {
    badge: 'bg-sky-600/90 text-white border-sky-400/50',
    pill: 'border-sky-500/60 bg-sky-950/50 text-sky-200 hover:border-sky-400',
    cardBorder: 'border-sky-500/40 hover:border-sky-400/70',
    cardBg: 'from-[#0f2336] via-[#111b2a] to-[#0f1420]',
    statBar: 'bg-sky-500',
  },
  electric: {
    badge: 'bg-amber-600/90 text-amber-50 border-amber-400/50',
    pill: 'border-amber-500/60 bg-amber-950/50 text-amber-200 hover:border-amber-400',
    cardBorder: 'border-amber-500/40 hover:border-amber-400/70',
    cardBg: 'from-[#282210] via-[#1b1914] to-[#111622]',
    statBar: 'bg-amber-400',
  },
  grass: {
    badge: 'bg-emerald-600/90 text-white border-emerald-400/50',
    pill: 'border-emerald-500/60 bg-emerald-950/50 text-emerald-200 hover:border-emerald-400',
    cardBorder: 'border-emerald-500/40 hover:border-emerald-400/70',
    cardBg: 'from-[#0e261f] via-[#111d1c] to-[#0f1420]',
    statBar: 'bg-emerald-500',
  },
  ice: {
    badge: 'bg-cyan-600/90 text-white border-cyan-400/50',
    pill: 'border-cyan-500/60 bg-cyan-950/50 text-cyan-200 hover:border-cyan-400',
    cardBorder: 'border-cyan-500/40 hover:border-cyan-400/70',
    cardBg: 'from-[#0e2630] via-[#111d26] to-[#0f1420]',
    statBar: 'bg-cyan-400',
  },
  fighting: {
    badge: 'bg-red-600/90 text-white border-red-400/50',
    pill: 'border-red-500/60 bg-red-950/50 text-red-200 hover:border-red-400',
    cardBorder: 'border-red-500/40 hover:border-red-400/70',
    cardBg: 'from-[#2b1318] via-[#1d131a] to-[#111622]',
    statBar: 'bg-red-500',
  },
  poison: {
    badge: 'bg-purple-600/90 text-white border-purple-400/50',
    pill: 'border-purple-500/60 bg-purple-950/50 text-purple-200 hover:border-purple-400',
    cardBorder: 'border-purple-500/40 hover:border-purple-400/70',
    cardBg: 'from-[#221533] via-[#181426] to-[#111622]',
    statBar: 'bg-purple-500',
  },
  ground: {
    badge: 'bg-yellow-700/90 text-yellow-50 border-yellow-500/50',
    pill: 'border-yellow-500/60 bg-yellow-950/50 text-yellow-200 hover:border-yellow-400',
    cardBorder: 'border-yellow-600/40 hover:border-yellow-400/70',
    cardBg: 'from-[#282012] via-[#1b1815] to-[#111622]',
    statBar: 'bg-yellow-500',
  },
  flying: {
    badge: 'bg-indigo-600/90 text-white border-indigo-400/50',
    pill: 'border-indigo-500/60 bg-indigo-950/50 text-indigo-200 hover:border-indigo-400',
    cardBorder: 'border-indigo-500/40 hover:border-indigo-400/70',
    cardBg: 'from-[#171d36] via-[#131727] to-[#0f1420]',
    statBar: 'bg-indigo-400',
  },
  psychic: {
    badge: 'bg-pink-600/90 text-white border-pink-400/50',
    pill: 'border-pink-500/60 bg-pink-950/50 text-pink-200 hover:border-pink-400',
    cardBorder: 'border-pink-500/40 hover:border-pink-400/70',
    cardBg: 'from-[#2c1324] via-[#1d1320] to-[#111622]',
    statBar: 'bg-pink-500',
  },
  bug: {
    badge: 'bg-lime-600/90 text-lime-50 border-lime-400/50',
    pill: 'border-lime-500/60 bg-lime-950/50 text-lime-200 hover:border-lime-400',
    cardBorder: 'border-lime-500/40 hover:border-lime-400/70',
    cardBg: 'from-[#1d2812] via-[#161c15] to-[#111622]',
    statBar: 'bg-lime-500',
  },
  rock: {
    badge: 'bg-stone-600/90 text-stone-100 border-stone-400/50',
    pill: 'border-stone-500/60 bg-stone-900/70 text-stone-200 hover:border-stone-400',
    cardBorder: 'border-stone-500/40 hover:border-stone-400/70',
    cardBg: 'from-[#23201b] via-[#191819] to-[#111622]',
    statBar: 'bg-stone-400',
  },
  ghost: {
    badge: 'bg-violet-600/90 text-white border-violet-400/50',
    pill: 'border-violet-500/60 bg-violet-950/50 text-violet-200 hover:border-violet-400',
    cardBorder: 'border-violet-500/40 hover:border-violet-400/70',
    cardBg: 'from-[#1e1635] via-[#161426] to-[#0f1420]',
    statBar: 'bg-violet-500',
  },
  dragon: {
    badge: 'bg-blue-700/90 text-white border-blue-400/50',
    pill: 'border-blue-500/60 bg-blue-950/50 text-blue-200 hover:border-blue-400',
    cardBorder: 'border-blue-500/40 hover:border-blue-400/70',
    cardBg: 'from-[#141c38] via-[#121628] to-[#0f1420]',
    statBar: 'bg-blue-500',
  },
  dark: {
    badge: 'bg-slate-700/90 text-slate-100 border-slate-500/50',
    pill: 'border-slate-500/60 bg-slate-900/70 text-slate-200 hover:border-slate-400',
    cardBorder: 'border-slate-500/40 hover:border-slate-400/70',
    cardBg: 'from-[#171d29] via-[#121722] to-[#0d111a]',
    statBar: 'bg-slate-400',
  },
  steel: {
    badge: 'bg-slate-600/90 text-slate-100 border-slate-400/50',
    pill: 'border-slate-400/60 bg-slate-900/70 text-slate-200 hover:border-slate-300',
    cardBorder: 'border-slate-400/40 hover:border-slate-300/70',
    cardBg: 'from-[#1b222e] via-[#141923] to-[#0f1420]',
    statBar: 'bg-slate-400',
  },
  fairy: {
    badge: 'bg-rose-600/90 text-white border-rose-400/50',
    pill: 'border-rose-500/60 bg-rose-950/50 text-rose-200 hover:border-rose-400',
    cardBorder: 'border-rose-500/40 hover:border-rose-400/70',
    cardBg: 'from-[#2d1522] via-[#1d141d] to-[#111622]',
    statBar: 'bg-rose-500',
  },
};

export function formatPokedexNumber(id: number): string {
  return `#${String(id).padStart(4, '0')}`;
}

export function getTypeTheme(typeSlug: string | undefined): PokemonTypeTheme {
  if (!typeSlug) return DEFAULT_THEME;
  return (TYPE_THEMES as Record<string, PokemonTypeTheme>)[typeSlug] ?? DEFAULT_THEME;
}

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

export function getTypeIcon(typeSlug: string | undefined): string {
  if (!typeSlug) return '•';
  return TYPE_ICONS[typeSlug] ?? '•';
}

const DEFENSIVE_WEAKNESSES: Record<PokemonTypeSlug, Partial<Record<PokemonTypeSlug, number>>> = {
  normal: { fighting: 2, ghost: 0 },
  fire: { water: 2, ground: 2, rock: 2, fire: 0.5, grass: 0.5, ice: 0.5, bug: 0.5, steel: 0.5, fairy: 0.5 },
  water: { electric: 2, grass: 2, fire: 0.5, water: 0.5, ice: 0.5, steel: 0.5 },
  electric: { ground: 2, electric: 0.5, flying: 0.5, steel: 0.5 },
  grass: { fire: 2, ice: 2, poison: 2, flying: 2, bug: 2, water: 0.5, electric: 0.5, grass: 0.5, ground: 0.5 },
  ice: { fire: 2, fighting: 2, rock: 2, steel: 2, ice: 0.5 },
  fighting: { flying: 2, psychic: 2, fairy: 2, bug: 0.5, rock: 0.5, dark: 0.5 },
  poison: { ground: 2, psychic: 2, grass: 0.5, fighting: 0.5, poison: 0.5, bug: 0.5, fairy: 0.5 },
  ground: { water: 2, grass: 2, ice: 2, poison: 0.5, rock: 0.5, electric: 0 },
  flying: { electric: 2, ice: 2, rock: 2, grass: 0.5, fighting: 0.5, bug: 0.5, ground: 0 },
  psychic: { bug: 2, ghost: 2, dark: 2, fighting: 0.5, psychic: 0.5 },
  bug: { fire: 2, flying: 2, rock: 2, grass: 0.5, fighting: 0.5, ground: 0.5 },
  rock: { water: 2, grass: 2, fighting: 2, ground: 2, steel: 2, normal: 0.5, fire: 0.5, poison: 0.5, flying: 0.5 },
  ghost: { ghost: 2, dark: 2, poison: 0.5, bug: 0.5, normal: 0, fighting: 0 },
  dragon: { ice: 2, dragon: 2, fairy: 2, fire: 0.5, water: 0.5, electric: 0.5, grass: 0.5 },
  dark: { fighting: 2, bug: 2, fairy: 2, ghost: 0.5, dark: 0.5, psychic: 0 },
  steel: { fire: 2, fighting: 2, ground: 2, normal: 0.5, grass: 0.5, ice: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 0.5, dragon: 0.5, steel: 0.5, fairy: 0.5, poison: 0 },
  fairy: { poison: 2, steel: 2, fighting: 0.5, bug: 0.5, dark: 0.5, dragon: 0 },
};

export interface TypeWeakness {
  slug: PokemonTypeSlug;
  multiplier: number;
}

export function getTypeWeaknesses(typeSlugs: readonly string[]): TypeWeakness[] {
  const allTypes = Object.keys(DEFENSIVE_WEAKNESSES) as PokemonTypeSlug[];
  const weaknesses: TypeWeakness[] = [];

  for (const attacker of allTypes) {
    let multiplier = 1;
    for (const defender of typeSlugs) {
      const chart = (DEFENSIVE_WEAKNESSES as Record<string, Partial<Record<PokemonTypeSlug, number>>>)[defender];
      if (chart && chart[attacker] !== undefined) {
        multiplier *= chart[attacker]!;
      }
    }
    if (multiplier > 1) {
      weaknesses.push({ slug: attacker, multiplier });
    }
  }

  return weaknesses.sort((a, b) => b.multiplier - a.multiplier);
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
