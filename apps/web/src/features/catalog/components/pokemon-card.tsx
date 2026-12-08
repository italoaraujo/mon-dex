import Image from 'next/image';
import Link from 'next/link';
import type { PokemonSummaryDto } from '@mon-dex/shared';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { TeamToggleButton } from '../../team/components/team-toggle-button';
import { formatPokedexNumber, getTypeTheme } from '../type-theme';

export interface PokemonCardProps {
  pokemon: PokemonSummaryDto;
  dictionary: AppDictionary;
  inTeam?: boolean;
  isTeamFull?: boolean;
  onToggleTeam?: (pokemon: PokemonSummaryDto) => void | Promise<unknown>;
}

export function PokemonCard({
  pokemon,
  dictionary,
  inTeam,
  isTeamFull,
  onToggleTeam,
}: PokemonCardProps) {
  const primaryTheme = getTypeTheme(pokemon.types[0]?.slug);
  const imageSrc = pokemon.spriteArtwork || pokemon.spriteDefault;

  return (
    <article
      className={`flex flex-col justify-between rounded-2xl border bg-gradient-to-b p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${primaryTheme.cardBorder} ${primaryTheme.cardBg}`}
    >
      <Link href={`/pokemon/${pokemon.slug}`} className="group block">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
            {formatPokedexNumber(pokemon.id)}
          </span>
        </div>

        <div className="my-3 flex h-36 items-center justify-center rounded-xl bg-white/75 p-2 dark:bg-slate-950/60">
          <Image
            unoptimized
            src={imageSrc}
            alt={pokemon.name}
            width={136}
            height={136}
            className="h-32 w-32 object-contain transition group-hover:scale-105"
          />
        </div>

        <h2 className="text-base font-bold capitalize text-slate-900 group-hover:text-red-600 dark:text-slate-100 dark:group-hover:text-red-400">
          {pokemon.name}
        </h2>

        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={pokemon.name}>
          {pokemon.types.map((badge) => {
            const badgeTheme = getTypeTheme(badge.slug);
            return (
              <li
                key={badge.slug}
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeTheme.badge}`}
              >
                {badge.name}
              </li>
            );
          })}
        </ul>
      </Link>

      <div className="mt-4 pt-2">
        <TeamToggleButton
          pokemon={pokemon}
          dictionary={dictionary}
          inTeam={inTeam}
          isTeamFull={isTeamFull}
          onToggle={onToggleTeam}
        />
      </div>
    </article>
  );
}
