import Image from 'next/image';
import Link from 'next/link';
import type { EvolutionChainNodeDto } from '@mon-dex/shared';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { formatPokedexNumber } from '../type-theme';

export interface EvolutionTreeProps {
  evolutionChain: EvolutionChainNodeDto | null;
  currentPokemonId: number;
  dictionary: AppDictionary;
}

function formatConditionLabel(
  node: EvolutionChainNodeDto,
  dictionary: AppDictionary,
): string | null {
  if (node.minLevel !== null) {
    return `${dictionary.detail.levelPrefix} ${node.minLevel}`;
  }
  if (node.itemSlug) {
    return node.itemSlug.replace(/-/g, ' ');
  }
  if (node.trigger) {
    return node.trigger.replace(/-/g, ' ');
  }
  return null;
}

function SyncedEvolutionNode({
  node,
  isCurrent,
}: {
  node: EvolutionChainNodeDto;
  isCurrent: boolean;
}) {
  return (
    <Link
      href={`/pokemon/${node.slug}`}
      aria-current={isCurrent ? 'page' : undefined}
      className={`flex min-w-[144px] flex-col items-center rounded-2xl border p-3 text-center transition ${
        isCurrent
          ? 'border-red-500 bg-red-50/70 ring-2 ring-red-200 dark:bg-red-950/40 dark:ring-red-900/60'
          : 'border-slate-200 bg-white hover:border-red-300 hover:shadow-sm dark:border-slate-700 dark:bg-slate-950/70 dark:hover:border-red-500'
      }`}
    >
      <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
        {formatPokedexNumber(node.speciesId)}
      </span>
      {node.spriteUrl ? (
        <Image
          unoptimized
          src={node.spriteUrl}
          alt={node.name}
          width={64}
          height={64}
          className="my-2 h-16 w-16 object-contain"
        />
      ) : (
        <div className="my-2 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          ?
        </div>
      )}
      <span className="text-sm font-bold capitalize text-slate-900 dark:text-slate-100">
        {node.name}
      </span>
    </Link>
  );
}

function UnsyncedEvolutionNode({
  node,
  dictionary,
}: {
  node: EvolutionChainNodeDto;
  dictionary: AppDictionary;
}) {
  return (
    <div
      data-testid={`unsynced-evolution-${node.speciesId}`}
      className="flex min-w-[144px] flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-slate-100/80 p-3 text-center opacity-85 dark:border-slate-700 dark:bg-slate-800/60"
    >
      <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
        {formatPokedexNumber(node.speciesId)}
      </span>
      <div className="my-2 flex h-16 w-16 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-500 dark:bg-slate-700 dark:text-slate-300">
        {formatPokedexNumber(node.speciesId)}
      </div>
      <span className="text-sm font-semibold capitalize text-slate-700 dark:text-slate-200">
        {node.name}
      </span>
      <span className="mt-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
        {dictionary.detail.unsyncedBadge}
      </span>
    </div>
  );
}

function EvolutionBranch({
  node,
  currentPokemonId,
  dictionary,
}: {
  node: EvolutionChainNodeDto;
  currentPokemonId: number;
  dictionary: AppDictionary;
}) {
  const isCurrent = node.speciesId === currentPokemonId;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {node.isSynced ? (
        <SyncedEvolutionNode node={node} isCurrent={isCurrent} />
      ) : (
        <UnsyncedEvolutionNode node={node} dictionary={dictionary} />
      )}

      {node.evolvesTo.length > 0 ? (
        <div className="flex flex-col gap-3">
          {node.evolvesTo.map((child) => {
            const condition = formatConditionLabel(child, dictionary);
            return (
              <div
                key={child.speciesId}
                className="flex flex-wrap items-center gap-3"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <span aria-hidden="true">-&gt;</span>
                  {condition ? (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 capitalize text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {condition}
                    </span>
                  ) : null}
                </div>
                <EvolutionBranch
                  node={child}
                  currentPokemonId={currentPokemonId}
                  dictionary={dictionary}
                />
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function EvolutionTree({
  evolutionChain,
  currentPokemonId,
  dictionary,
}: EvolutionTreeProps) {
  const hasBranches = Boolean(
    evolutionChain && evolutionChain.evolvesTo.length > 0,
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-slate-100">
        {dictionary.detail.evolutionHeading}
      </h2>

      {evolutionChain ? (
        <div className="space-y-3 overflow-x-auto pb-1">
          <EvolutionBranch
            node={evolutionChain}
            currentPokemonId={currentPokemonId}
            dictionary={dictionary}
          />
          {!hasBranches ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dictionary.detail.noEvolution}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {dictionary.detail.noEvolution}
        </p>
      )}
    </section>
  );
}
