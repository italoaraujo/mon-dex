import type { PokemonBaseStatsDto } from '@mon-dex/shared';
import type { AppDictionary } from '../../../i18n/dictionaries/types';

export interface StatsBarsProps {
  stats: PokemonBaseStatsDto;
  primaryTypeSlug?: string;
  dictionary: AppDictionary;
}

const MAX_BASE_STAT = 160;

export function StatsBars({
  stats,
  dictionary,
}: StatsBarsProps) {
  const rows: Array<{
    key: string;
    label: string;
    value: number;
    gradient: string;
  }> = [
    {
      key: 'hp',
      label: dictionary.catalog.statShort.hp,
      value: stats.hp,
      gradient: 'from-rose-500 to-amber-400',
    },
    {
      key: 'attack',
      label: dictionary.catalog.statShort.atk,
      value: stats.attack,
      gradient: 'from-orange-500 to-amber-400',
    },
    {
      key: 'defense',
      label: dictionary.catalog.statShort.def,
      value: stats.defense,
      gradient: 'from-amber-400 to-emerald-400',
    },
    {
      key: 'specialAttack',
      label: dictionary.catalog.statShort.spAtk,
      value: stats.specialAttack,
      gradient: 'from-emerald-400 to-cyan-400',
    },
    {
      key: 'specialDefense',
      label: dictionary.catalog.statShort.spDef,
      value: stats.specialDefense,
      gradient: 'from-sky-400 to-violet-500',
    },
    {
      key: 'speed',
      label: dictionary.catalog.statShort.spd,
      value: stats.speed,
      gradient: 'from-orange-400 to-yellow-300',
    },
  ];

  return (
    <section className="rounded-2xl border border-slate-700/80 bg-[#121826] p-3.5 shadow-md">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm">
          {dictionary.detail.statsHeading}
        </h2>
        <span className="text-xs font-semibold text-slate-300">
          {dictionary.detail.statLabels.total}: {stats.total}
        </span>
      </div>

      <dl className="space-y-1.5">
        {rows.map((row) => {
          const widthPercent = Math.min(
            100,
            Math.max(0, Math.round((row.value / MAX_BASE_STAT) * 100)),
          );
          return (
            <div
              key={row.key}
              className="grid grid-cols-[64px_1fr_34px] items-center gap-2.5 text-xs"
            >
              <dt className="font-semibold uppercase tracking-wide text-slate-400">
                {row.label}
              </dt>
              <div className="h-2 overflow-hidden rounded-full bg-slate-800/90">
                <div
                  role="progressbar"
                  aria-label={row.label}
                  aria-valuenow={row.value}
                  aria-valuemin={0}
                  aria-valuemax={255}
                  className={`h-full rounded-full bg-gradient-to-r transition-all ${row.gradient}`}
                  style={{ width: `${widthPercent}%` }}
                />
              </div>
              <dd className="text-right font-mono font-bold text-white">
                {row.value}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
