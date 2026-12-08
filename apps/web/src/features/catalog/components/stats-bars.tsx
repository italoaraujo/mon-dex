import type { PokemonBaseStatsDto } from '@mon-dex/shared';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { getTypeTheme } from '../type-theme';

export interface StatsBarsProps {
  stats: PokemonBaseStatsDto;
  primaryTypeSlug?: string;
  dictionary: AppDictionary;
}

const MAX_BASE_STAT = 255;

export function StatsBars({
  stats,
  primaryTypeSlug,
  dictionary,
}: StatsBarsProps) {
  const theme = getTypeTheme(primaryTypeSlug);
  const rows: Array<{ key: string; label: string; value: number }> = [
    { key: 'hp', label: dictionary.detail.statLabels.hp, value: stats.hp },
    {
      key: 'attack',
      label: dictionary.detail.statLabels.attack,
      value: stats.attack,
    },
    {
      key: 'defense',
      label: dictionary.detail.statLabels.defense,
      value: stats.defense,
    },
    {
      key: 'specialAttack',
      label: dictionary.detail.statLabels.specialAttack,
      value: stats.specialAttack,
    },
    {
      key: 'specialDefense',
      label: dictionary.detail.statLabels.specialDefense,
      value: stats.specialDefense,
    },
    {
      key: 'speed',
      label: dictionary.detail.statLabels.speed,
      value: stats.speed,
    },
  ];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {dictionary.detail.statsHeading}
        </h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
          {dictionary.detail.statLabels.total}: {stats.total}
        </span>
      </div>

      <dl className="space-y-3">
        {rows.map((row) => {
          const widthPercent = Math.min(
            100,
            Math.max(0, Math.round((row.value / MAX_BASE_STAT) * 100)),
          );
          return (
            <div
              key={row.key}
              className="grid grid-cols-[110px_44px_1fr] items-center gap-3 text-sm"
            >
              <dt className="font-semibold text-slate-700 dark:text-slate-300">
                {row.label}
              </dt>
              <dd className="text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                {row.value}
              </dd>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  role="progressbar"
                  aria-label={row.label}
                  aria-valuenow={row.value}
                  aria-valuemin={0}
                  aria-valuemax={MAX_BASE_STAT}
                  style={{ width: `${widthPercent}%` }}
                  className={`h-full rounded-full transition-all ${theme.statBar}`}
                />
              </div>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
