'use client';

import type { AppDictionary } from '../../i18n/dictionaries/types';

export interface ComingSoonModalProps {
  open: boolean;
  onClose: () => void;
  dictionary: AppDictionary;
  featureName?: string;
}

export function ComingSoonModal({
  open,
  onClose,
  dictionary,
  featureName,
}: ComingSoonModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="coming-soon-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-cyan-500/40 bg-[#121826] p-6 text-slate-100 shadow-2xl shadow-cyan-950/50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/10 text-cyan-300">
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
                d="M12 6v6l4 2m6-2a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z"
              />
            </svg>
          </span>
          <div>
            <h2 id="coming-soon-title" className="text-base font-bold text-white">
              {dictionary.nav.comingSoonTitle}
              {featureName ? ` — ${featureName}` : ''}
            </h2>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          {dictionary.nav.comingSoonDescription}
        </p>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
          >
            {dictionary.nav.closeModal}
          </button>
        </div>
      </div>
    </div>
  );
}
