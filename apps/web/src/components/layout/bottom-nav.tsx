'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { AppDictionary } from '../../i18n/dictionaries/types';
import { useTeamContext } from '../../features/team/team-context';
import { ComingSoonModal } from './coming-soon-modal';

export interface BottomNavProps {
  dictionary: AppDictionary;
}

export function BottomNav({ dictionary }: BottomNavProps) {
  const pathname = usePathname() || '/';
  const team = useTeamContext();
  const [scannerOpen, setScannerOpen] = useState(false);

  if (pathname.startsWith('/auth/')) {
    return null;
  }

  const isHomeOrDex = pathname === '/' || pathname.startsWith('/pokemon');
  const isTeams = pathname.startsWith('/team');
  const isProfile = pathname.startsWith('/auth');
  const profileHref = team.user ? '/team' : '/auth/sign-in';

  return (
    <>
      <nav
        aria-label={dictionary.nav.mainNavAriaLabel}
        data-testid="bottom-nav"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800/90 bg-[#0d121d]/95 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-md items-end justify-around px-2 pb-2 pt-1.5 sm:max-w-2xl">
          <Link
            href="/"
            className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-medium transition ${
              pathname === '/'
                ? 'text-slate-300 hover:text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z"
              />
            </svg>
            <span>{dictionary.nav.bottomNav.home}</span>
          </Link>

          <Link
            href="/"
            aria-current={isHomeOrDex ? 'page' : undefined}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-semibold transition ${
              isHomeOrDex ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span
              className={`inline-flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                isHomeOrDex
                  ? 'border-rose-400 bg-gradient-to-b from-rose-500 via-rose-500 to-slate-100 shadow-sm shadow-rose-500/40'
                  : 'border-slate-500 bg-slate-800'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-slate-950" />
            </span>
            <span>{dictionary.nav.bottomNav.mondex}</span>
          </Link>

          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="group -mt-5 flex flex-col items-center gap-1 px-2 text-[11px] font-medium text-slate-300 transition hover:text-white"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-cyan-400 via-sky-500 to-rose-500 p-[2px] shadow-lg shadow-cyan-500/25 transition group-hover:scale-105">
              <span className="flex h-full w-full items-center justify-center rounded-full bg-[#111827] text-slate-100">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  className="h-5 w-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M4 16v2a2 2 0 0 0 2 2h2M16 20h2a2 2 0 0 0 2-2v-2"
                  />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </span>
            </span>
            <span>{dictionary.nav.bottomNav.scanner}</span>
          </button>

          <Link
            href="/team"
            aria-current={isTeams ? 'page' : undefined}
            className={`relative flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-medium transition ${
              isTeams ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 3 4 6.5v5.8c0 4.6 3.4 8.7 8 9.7 4.6-1 8-5.1 8-9.7V6.5L12 3Z"
              />
            </svg>
            {team.slotCount > 0 ? (
              <span className="absolute right-2 top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                {team.slotCount}
              </span>
            ) : null}
            <span>{dictionary.nav.bottomNav.teams}</span>
          </Link>

          <Link
            href={profileHref}
            aria-current={isProfile ? 'page' : undefined}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-medium transition ${
              isProfile ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-5 w-5"
            >
              <rect x="3" y="5" width="18" height="14" rx="2.5" />
              <circle cx="9" cy="11" r="2" />
              <path strokeLinecap="round" d="M14 10h4M14 14h3M6.5 16a3 3 0 0 1 5 0" />
            </svg>
            <span>{dictionary.nav.bottomNav.profile}</span>
          </Link>
        </div>
      </nav>

      <ComingSoonModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        dictionary={dictionary}
        featureName={dictionary.nav.bottomNav.scanner}
      />
    </>
  );
}
