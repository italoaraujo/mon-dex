'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { type SupportedLocale, setClientLocaleCookie } from '../../i18n/cookie';
import type { AppDictionary } from '../../i18n/dictionaries/types';

export interface LanguageSwitcherProps {
  locale: SupportedLocale;
  dictionary: AppDictionary;
  onLocaleChange?: (nextLocale: SupportedLocale) => void;
}

export function LanguageSwitcher({
  locale,
  dictionary,
  onLocaleChange,
}: LanguageSwitcherProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedLocale, setSelectedLocale] = useState<SupportedLocale>(locale);
  const [prevPropLocale, setPrevPropLocale] = useState<SupportedLocale>(locale);

  if (locale !== prevPropLocale) {
    setPrevPropLocale(locale);
    setSelectedLocale(locale);
  }

  const activeLocale = onLocaleChange ? locale : selectedLocale;

  const handleSwitch = (targetLocale: SupportedLocale) => {
    if (targetLocale === activeLocale) return;

    const applied = setClientLocaleCookie(targetLocale);
    setSelectedLocale(applied);
    onLocaleChange?.(applied);

    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <div
      role="group"
      aria-label={dictionary.nav.languageLabel}
      className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
    >
      <button
        type="button"
        aria-pressed={activeLocale === 'pt-BR'}
        disabled={isPending}
        onClick={() => handleSwitch('pt-BR')}
        className={`rounded-md px-2.5 py-1 transition ${
          activeLocale === 'pt-BR'
            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
        }`}
      >
        {dictionary.nav.ptBrButton}
      </button>
      <button
        type="button"
        aria-pressed={activeLocale === 'en'}
        disabled={isPending}
        onClick={() => handleSwitch('en')}
        className={`rounded-md px-2.5 py-1 transition ${
          activeLocale === 'en'
            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
        }`}
      >
        {dictionary.nav.enButton}
      </button>
    </div>
  );
}
