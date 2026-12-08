'use client';

import Image from 'next/image';
import Link from 'next/link';
import { formatTemplate } from '../../../i18n/cookie';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { formatPokedexNumber, getTypeTheme } from '../../catalog/type-theme';
import { useTeamContext } from '../team-context';

export interface TeamPageViewProps {
  dictionary: AppDictionary;
}

function resolveTeamErrorMessage(
  errorCode: string,
  dictionary: AppDictionary,
): string {
  if (errorCode === 'TEAM_FULL') return dictionary.team.errorTeamFull;
  if (errorCode === 'TEAM_DUPLICATE_POKEMON') {
    return dictionary.team.errorDuplicate;
  }
  return dictionary.team.errorGeneric;
}

export function TeamPageView({ dictionary }: TeamPageViewProps) {
  const team = useTeamContext();
  const slotIndexes = Array.from({ length: team.maxSlots }, (_, idx) => idx);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
              {dictionary.team.title}
            </h1>
            <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700 dark:bg-red-950/70 dark:text-red-300">
              {formatTemplate(dictionary.team.slotsCounter, {
                count: team.slotCount,
              })}
            </span>
            <span
              data-testid="team-status-badge"
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                team.isAuthenticated
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
              }`}
            >
              {team.isAuthenticated
                ? dictionary.team.accountSyncedBadge
                : dictionary.team.savedLocallyBadge}
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {dictionary.team.subtitle}
          </p>
          {!team.isAuthenticated ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dictionary.team.guestHint}{' '}
              <Link
                href="/auth/sign-up"
                className="font-semibold text-red-600 underline hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
              >
                {dictionary.team.guestSignInCta}
              </Link>
            </p>
          ) : null}
        </div>
      </section>

      {team.lastMergeSummary ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <div>
            <span className="font-semibold">
              {formatTemplate(dictionary.team.mergeSuccessBanner, {
                count: team.lastMergeSummary.mergedCount,
              })}
            </span>
            {team.lastMergeSummary.skippedDuplicateCount > 0 ||
            team.lastMergeSummary.skippedOverflowCount > 0 ? (
              <span className="ml-2 text-xs text-emerald-800">
                {formatTemplate(dictionary.team.mergeSkippedNotice, {
                  duplicates: team.lastMergeSummary.skippedDuplicateCount,
                  overflow: team.lastMergeSummary.skippedOverflowCount,
                })}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={team.dismissMergeSummary}
            className="rounded-lg border border-emerald-300 px-2.5 py-1 text-xs font-semibold hover:bg-emerald-100"
          >
            {dictionary.team.dismissBanner}
          </button>
        </div>
      ) : null}

      {team.lastErrorCode ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <span>{resolveTeamErrorMessage(team.lastErrorCode, dictionary)}</span>
          <button
            type="button"
            onClick={team.clearError}
            className="rounded-lg border border-red-300 px-2.5 py-1 text-xs font-semibold hover:bg-red-100"
          >
            {dictionary.team.dismissBanner}
          </button>
        </div>
      ) : null}

      <ol className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {slotIndexes.map((index) => {
          const slotPosition = index + 1;
          const slot = team.slots[index];
          const slotHeading = formatTemplate(dictionary.team.slotLabel, {
            position: slotPosition,
          });

          if (!slot) {
            return (
              <li
                key={`empty-slot-${slotPosition}`}
                data-testid={`team-slot-${slotPosition}`}
                className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-100/60 p-6 text-center dark:border-slate-700 dark:bg-slate-900/50"
              >
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {slotHeading}
                </span>
                <p className="mt-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
                  {dictionary.team.emptySlotTitle}
                </p>
                <Link
                  href="/"
                  className="mt-4 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-red-300 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-red-500 dark:hover:text-red-300"
                >
                  {dictionary.team.emptySlotCta}
                </Link>
              </li>
            );
          }

          const primaryTheme = getTypeTheme(slot.pokemon.types[0]?.slug);
          const imageSrc =
            slot.pokemon.spriteArtwork || slot.pokemon.spriteDefault;

          return (
            <li
              key={`slot-${slot.pokemonId}`}
              data-testid={`team-slot-${slotPosition}`}
              className={`flex min-h-[240px] flex-col justify-between rounded-2xl border bg-gradient-to-b p-5 shadow-sm ${primaryTheme.cardBorder} ${primaryTheme.cardBg}`}
            >
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                  <span>{slotHeading}</span>
                  <span className="font-mono">
                    {formatPokedexNumber(slot.pokemonId)}
                  </span>
                </div>

                <Link
                  href={`/pokemon/${slot.pokemon.slug}`}
                  className="group mt-3 flex flex-col items-center text-center"
                >
                  <div className="flex h-28 w-28 items-center justify-center rounded-xl bg-white/80 p-2 dark:bg-slate-950/60">
                    {imageSrc ? (
                      <Image
                        unoptimized
                        src={imageSrc}
                        alt={slot.pokemon.name}
                        width={96}
                        height={96}
                        className="h-24 w-24 object-contain transition group-hover:scale-105"
                      />
                    ) : (
                      <span className="font-mono text-xs font-bold text-slate-400">
                        {formatPokedexNumber(slot.pokemonId)}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2.5 text-base font-bold capitalize text-slate-900 group-hover:text-red-600 dark:text-slate-100 dark:group-hover:text-red-400">
                    {slot.pokemon.name}
                  </h2>

                  <ul className="mt-1.5 flex flex-wrap justify-center gap-1.5">
                    {slot.pokemon.types.map((badge) => (
                      <li
                        key={badge.slug}
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getTypeTheme(badge.slug).badge}`}
                      >
                        {badge.name}
                      </li>
                    ))}
                  </ul>
                </Link>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-700/70">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`${dictionary.team.movePrevious} ${slot.pokemon.name}`}
                    disabled={index === 0 || team.isPending}
                    onClick={() => void team.moveSlot(index, index - 1)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {dictionary.team.movePrevious}
                  </button>
                  <button
                    type="button"
                    aria-label={`${dictionary.team.moveNext} ${slot.pokemon.name}`}
                    disabled={index >= team.slots.length - 1 || team.isPending}
                    onClick={() => void team.moveSlot(index, index + 1)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {dictionary.team.moveNext}
                  </button>
                </div>

                <button
                  type="button"
                  aria-label={`${dictionary.team.removeFromTeam} ${slot.pokemon.name}`}
                  disabled={team.isPending}
                  onClick={() => void team.removePokemon(slot.pokemonId)}
                  className="rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-40 dark:border-red-900/70 dark:bg-slate-800 dark:text-red-300 dark:hover:bg-red-950/50"
                >
                  {dictionary.team.removeFromTeam}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
