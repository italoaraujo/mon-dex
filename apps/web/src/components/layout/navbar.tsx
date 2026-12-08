'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { AuthenticatedUserDto } from '@mon-dex/shared';
import { useTeamContext } from '../../features/team/team-context';
import {
  formatTemplate,
  getDictionary,
  type SupportedLocale,
} from '../../i18n/cookie';
import type { AppDictionary } from '../../i18n/dictionaries/types';
import { LanguageSwitcher } from './language-switcher';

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
  const team = useTeamContext();
  const [signingOut, setSigningOut] = useState(false);
  const [selectedLocale, setSelectedLocale] = useState<SupportedLocale>(locale);
  const [prevPropLocale, setPrevPropLocale] = useState<SupportedLocale>(locale);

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

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <nav
        aria-label={activeDictionary.nav.mainNavAriaLabel}
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8"
      >
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-red-600"
          >
            <span
              aria-hidden="true"
              className="inline-block h-5 w-5 rounded-full border-2 border-slate-900 bg-gradient-to-b from-red-500 via-red-500 to-white"
            />
            <span>{activeDictionary.nav.brand}</span>
          </Link>

          <div className="flex items-center gap-4 text-sm font-medium text-slate-700">
            <Link href="/" className="transition hover:text-red-600">
              {activeDictionary.nav.catalogLink}
            </Link>
            <Link
              href="/team"
              className="inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <span>{activeDictionary.nav.teamLink}</span>
              <span
                data-testid="team-slot-badge"
                className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700"
              >
                {slotsLabel}
              </span>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <LanguageSwitcher
            locale={selectedLocale}
            dictionary={activeDictionary}
            onLocaleChange={setSelectedLocale}
          />

          {effectiveUser ? (
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                {effectiveUser.name || effectiveUser.email}
              </span>
              <button
                type="button"
                disabled={signingOut}
                onClick={handleSignOut}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
              >
                {activeDictionary.nav.signOut}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Link
                href="/auth/sign-in"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-700 transition hover:bg-slate-100"
              >
                {activeDictionary.nav.signIn}
              </Link>
              <Link
                href="/auth/sign-up"
                className="rounded-lg bg-red-600 px-3 py-1.5 text-white transition hover:bg-red-700"
              >
                {activeDictionary.nav.signUp}
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
