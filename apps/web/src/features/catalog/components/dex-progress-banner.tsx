import type { AppDictionary } from '../../../i18n/dictionaries/types';

export interface DexProgressBannerProps {
  dictionary: AppDictionary;
}

export function DexProgressBanner({ dictionary }: DexProgressBannerProps) {
  return (
    <section
      aria-label={dictionary.catalog.dexProgress}
      className="rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-500 to-rose-500 p-[1.5px] shadow-[0_0_20px_rgba(34,211,238,0.16)]"
    >
      <div className="rounded-[15px] bg-[#101622] px-4 py-2.5">
        <p className="text-xs font-semibold tracking-wide text-slate-100 sm:text-sm">
          {dictionary.catalog.dexProgress}
        </p>
        <div
          aria-hidden="true"
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800"
        >
          <div className="h-full w-[63%] rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-rose-500" />
        </div>
      </div>
    </section>
  );
}
