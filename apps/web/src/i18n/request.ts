import { cache } from 'react';
import { cookies } from 'next/headers';
import { MONDEX_LOCALE_COOKIE, resolveSupportedLocale, type SupportedLocale } from '@mon-dex/shared';
import { getDictionary } from './cookie';
import type { AppDictionary } from './dictionaries/types';

export async function getRequestLocale(): Promise<SupportedLocale> {
  const cookieStore = await cookies();
  return resolveSupportedLocale(cookieStore.get(MONDEX_LOCALE_COOKIE)?.value);
}

export const getRequestI18n = cache(
  async (): Promise<{ locale: SupportedLocale; dictionary: AppDictionary }> => {
    const locale = await getRequestLocale();
    return {
      locale,
      dictionary: getDictionary(locale),
    };
  },
);
