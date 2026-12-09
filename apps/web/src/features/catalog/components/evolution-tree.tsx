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
      className={`flex shrink-0 items-center gap-2 rounded-xl border px-2.5 py-2 transition ${
        isCurrent
          ? 'border-amber-400/80 bg-amber-950/30 shadow-[0_0_12px_rgba(251,191,36,0.2)]'
          : 'border-slate-700/80 bg-[#0d121d] hover:border-cyan-400/70'
      }`}
    >
      {node.spriteUrl ? (
        <Image
          unoptimized
          src={node.spriteUrl}
          alt={node.name}
          width={40}
          height={40}
          className="h-10 w-10 shrink-0 object-contain"
        />
      ) : (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-800 text-[10px] font-bold text-slate-400">
          ?
        </div>
      )}
      <div className="min-w-0 text-left leading-tight">
        <span className="block font-mono text-[10px] font-semibold text-slate-400">
          {formatPokedexNumber(node.speciesId)}
        </span>
        <span className="block truncate text-xs font-bold capitalize text-white">
          {node.name}
        </span>
      </div>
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
      className="flex shrink-0 items-center gap-2 rounded-xl border border-dashed border-slate-700/80 bg-[#0d121d]/70 px-2.5 py-2 opacity-85"
    >
      {node.spriteUrl ? (
        <Image
          unoptimized
          src={node.spriteUrl}
          alt={node.name}
          width={40}
          height={40}
          className="h-10 w-10 shrink-0 object-contain opacity-75"
        />
      ) : (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-800 text-[10px] font-bold text-slate-400">
          {formatPokedexNumber(node.speciesId)}
        </div>
      )}
      <div className="min-w-0 text-left leading-tight">
        <span className="block font-mono text-[10px] font-semibold text-slate-400">
          {formatPokedexNumber(node.speciesId)}
        </span>
        <span className="block truncate text-xs font-semibold capitalize text-slate-200">
          {node.name}
        </span>
        <span className="mt-0.5 inline-block rounded-full bg-amber-950/70 px-1.5 py-0.5 text-[9px] font-semibold text-amber-300">
          {dictionary.detail.unsyncedBadge}
        </span>
      </div>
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
    <div className="flex items-center gap-2">
      {node.isSynced ? (
        <SyncedEvolutionNode node={node} isCurrent={isCurrent} />
      ) : (
        <UnsyncedEvolutionNode node={node} dictionary={dictionary} />
      )}

      {node.evolvesTo.length > 0 ? (
        <div className="flex flex-col gap-2">
          {node.evolvesTo.map((child) => {
            const condition = formatConditionLabel(child, dictionary);
            return (
              <div
                key={child.speciesId}
                className="flex items-center gap-2"
              >
                <div className="flex shrink-0 flex-col items-center text-center text-[10px] leading-tight text-slate-400">
                  <span aria-hidden="true" className="text-xs text-slate-300">
                    →
                  </span>
                  {condition ? (
                    <span className="max-w-[72px] truncate capitalize">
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
    <section className="rounded-2xl border border-slate-700/80 bg-[#121826] p-4 shadow-md">
      <h2 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm">
        {dictionary.detail.evolutionChainHeading}
      </h2>

      {evolutionChain ? (
        <div className="no-scrollbar space-y-2 overflow-x-auto pb-1">
          <EvolutionBranch
            node={evolutionChain}
            currentPokemonId={currentPokemonId}
            dictionary={dictionary}
          />
          {!hasBranches ? (
            <p className="text-xs text-slate-400">
              {dictionary.detail.noEvolution}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-xs text-slate-400">
          {dictionary.detail.noEvolution}
        </p>
      )}
    </section>
  );
}
