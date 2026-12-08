import Link from 'next/link';
import type { AppDictionary } from '../../../i18n/dictionaries/types';

export interface PokemonNotFoundViewProps {
  dictionary: AppDictionary;
}

export function PokemonNotFoundView({ dictionary }: PokemonNotFoundViewProps) {
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <p className="font-mono text-xs font-bold uppercase tracking-widest text-red-600 dark:text-red-400">
        404
      </p>
      <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
        {dictionary.detail.notFoundTitle}
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        {dictionary.detail.notFoundDescription}
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
      >
        {dictionary.detail.backToCatalog}
      </Link>
    </section>
  );
}
