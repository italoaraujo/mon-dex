'use client';

import { usePathname, useRouter } from 'next/navigation';
import { formatTemplate } from '../../../i18n/cookie';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import { buildCatalogUrl } from '../type-theme';

export interface CatalogPaginationProps {
  page: number;
  totalPages: number;
  search?: string;
  type?: string;
  dictionary: AppDictionary;
}

export function CatalogPagination({
  page,
  totalPages,
  search,
  type,
  dictionary,
}: CatalogPaginationProps) {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const safeTotalPages = Math.max(1, totalPages);

  const navigateTo = (targetPage: number) => {
    router.push(
      buildCatalogUrl(pathname, {
        search,
        type,
        page: targetPage,
      }),
    );
  };

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
        {formatTemplate(dictionary.catalog.pageIndicator, {
          page,
          totalPages: safeTotalPages,
        })}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => navigateTo(page - 1)}
          className="rounded-xl border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {dictionary.catalog.previousPage}
        </button>

        <button
          type="button"
          disabled={page >= safeTotalPages}
          onClick={() => navigateTo(page + 1)}
          className="rounded-xl border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {dictionary.catalog.nextPage}
        </button>
      </div>
    </nav>
  );
}
