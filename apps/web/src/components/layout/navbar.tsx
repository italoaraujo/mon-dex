'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { AuthenticatedUserDto } from '@mon-dex/shared';
import { useTeamContext } from '../../features/team/team-context';
import {
  formatTemplate,
  getDictionary,
  type SupportedLocale,
} from '../../i18n/cookie';
import type { AppDictionary } from '../../i18n/dictionaries/types';
import { LanguageSwitcher } from './language-switcher';
import { ThemeSwitcher } from './theme-switcher';

export interface NavbarProps {
  locale: SupportedLocale;
  dictionary: AppDictionary;
  user?: AuthenticatedUserDto | null;
  slotCount?: number;
  onSignOut?: () => Promise<void> | void;
}

export function Navbar({
  locale,
  dictionary,
  user,
  slotCount,
  onSignOut,
}: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const team = useTeamContext();
  const [signingOut, setSigningOut] = useState(false);
  const [selectedLocale, setSelectedLocale] = useState<SupportedLocale>(locale);
  const [prevPropLocale, setPrevPropLocale] = useState<SupportedLocale>(locale);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  if (pathname.startsWith('/pokemon/') || pathname.startsWith('/auth/')) {
    return null;
  }

  if (locale !== prevPropLocale) {
    setPrevPropLocale(locale);
    setSelectedLocale(locale);
  }

  const activeDictionary =
    selectedLocale === locale ? dictionary : getDictionary(selectedLocale);
  const effectiveUser = user !== undefined ? user : team.user;
  const resolvedSlotCount = slotCount ?? team.slotCount;
  const slotsLabel = formatTemplate(activeDictionary.team.slotsCounter, {
    count: resolvedSlotCount,
  });

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      if (onSignOut) {
        await onSignOut();
      } else {
        await fetch('/api/auth/sign-out', {
          method: 'POST',
          credentials: 'include',
        });
        team.notifySignedOut();
        router.refresh();
      }
    } finally {
      setSigningOut(false);
    }
  };

  const trainerDisplayName =
    effectiveUser?.name || effectiveUser?.email || activeDictionary.nav.trainerLabel;

  return (
    <header className="sticky top-0 z-40 bg-[#0b0f17]/90 backdrop-blur-md">
      <nav
        aria-label={activeDictionary.nav.mainNavAriaLabel}
        className="mx-auto flex max-w-md items-center justify-between gap-2 px-3.5 py-3 sm:max-w-3xl lg:max-w-6xl lg:px-6"
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 text-xl font-extrabold uppercase tracking-wider text-white"
        >
          <span
            aria-hidden="true"
            className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-cyan-400 bg-gradient-to-b from-rose-500 via-rose-500 to-slate-900 shadow-[0_0_12px_rgba(34,211,238,0.45)]"
          >
            <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-cyan-300/90" />
            <span className="relative h-2.5 w-2.5 rounded-full border-2 border-cyan-300 bg-[#0b0f17]" />
          </span>
          <span>MONDEX</span>
        </Link>

        <div className="relative flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              aria-label={activeDictionary.nav.notificationsLabel}
              aria-expanded={notificationsOpen}
              onClick={() => {
                setNotificationsOpen((prev) => !prev);
                setProfileMenuOpen(false);
              }}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-700/80 bg-[#141b29] text-slate-200 transition hover:border-cyan-400/60 hover:text-white"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-4.5 w-4.5 h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0a3 3 0 1 1-6 0"
                />
              </svg>
              <span
                aria-hidden="true"
                className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[#141b29]"
              />
            </button>

            {notificationsOpen ? (
              <div
                role="region"
                aria-label={activeDictionary.nav.notificationsLabel}
                className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-700/80 bg-[#121826] p-3 text-xs text-slate-300 shadow-xl"
              >
                <p className="font-semibold text-white">
                  {activeDictionary.nav.notificationsLabel}
                </p>
                <p className="mt-1.5 text-slate-400">
                  {activeDictionary.nav.noNotifications}
                </p>
              </div>
            ) : null}
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="trainer-pill"
              aria-expanded={profileMenuOpen}
              onClick={() => {
                setProfileMenuOpen((prev) => !prev);
                setNotificationsOpen(false);
              }}
              className="flex items-center gap-2 rounded-full border border-cyan-500/40 bg-[#141b29] py-1 pl-1.5 pr-3 text-left transition hover:border-cyan-400"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-cyan-400/70 bg-gradient-to-br from-sky-500/30 to-indigo-600/40 text-xs font-bold text-cyan-200">
                {trainerDisplayName.slice(0, 1).toUpperCase()}
              </span>
              <span className="leading-tight">
                <span className="block max-w-[90px] truncate text-[10px] font-medium text-slate-400">
                  {trainerDisplayName}
                </span>
                <span className="block text-xs font-bold text-white">
                  {activeDictionary.nav.trainerLevel}
                </span>
              </span>
            </button>

            {profileMenuOpen ? (
              <div className="absolute right-0 mt-2 w-64 space-y-3 rounded-2xl border border-slate-700/80 bg-[#121826] p-4 text-xs text-slate-200 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <Link
                    href="/team"
                    onClick={() => setProfileMenuOpen(false)}
                    className="font-semibold text-slate-100 hover:text-cyan-300"
                  >
                    {activeDictionary.nav.teamLink}
                  </Link>
                  <span
                    data-testid="team-slot-badge"
                    className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-bold text-rose-300"
                  >
                    {slotsLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <LanguageSwitcher
                    locale={selectedLocale}
                    dictionary={activeDictionary}
                    onLocaleChange={setSelectedLocale}
                  />
                  <ThemeSwitcher dictionary={activeDictionary} />
                </div>

                {effectiveUser ? (
                  <div className="border-t border-slate-800 pt-2.5">
                    <p className="truncate text-[11px] text-slate-400">
                      {effectiveUser.name || effectiveUser.email}
                    </p>
                    <button
                      type="button"
                      disabled={signingOut}
                      onClick={handleSignOut}
                      className="mt-2 w-full rounded-lg border border-slate-700 px-3 py-1.5 text-center font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-50"
                    >
                      {activeDictionary.nav.signOut}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 border-t border-slate-800 pt-2.5 font-semibold">
                    <Link
                      href="/auth/sign-in"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex-1 rounded-lg border border-slate-700 px-3 py-1.5 text-center text-slate-200 transition hover:bg-slate-800"
                    >
                      {activeDictionary.nav.signIn}
                    </Link>
                    <Link
                      href="/auth/sign-up"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex-1 rounded-lg bg-rose-600 px-3 py-1.5 text-center text-white transition hover:bg-rose-700"
                    >
                      {activeDictionary.nav.signUp}
                    </Link>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </nav>
    </header>
  );
}
