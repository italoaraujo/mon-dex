import {
  DEFAULT_LOCALE,
  MONDEX_LOCALE_COOKIE,
  SUPPORTED_LOCALES,
  type SupportedLocale,
  resolveSupportedLocale,
} from '@mon-dex/shared';
import { enDictionary } from './dictionaries/en';
import { ptBrDictionary } from './dictionaries/pt-BR';
import type { AppDictionary } from './dictionaries/types';

export {
  DEFAULT_LOCALE,
  MONDEX_LOCALE_COOKIE,
  SUPPORTED_LOCALES,
  resolveSupportedLocale,
  type SupportedLocale,
};

const DICTIONARIES: Record<SupportedLocale, AppDictionary> = {
  'pt-BR': ptBrDictionary,
  en: enDictionary,
};

export function getDictionary(locale: SupportedLocale): AppDictionary {
  return DICTIONARIES[locale] ?? ptBrDictionary;
}

export function parseLocaleFromCookieHeader(
  cookieHeader: string | null | undefined,
): SupportedLocale {
  if (!cookieHeader) {
    return DEFAULT_LOCALE;
  }

  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const separatorIdx = pair.indexOf('=');
    if (separatorIdx <= 0) continue;

    const name = pair.slice(0, separatorIdx).trim();
    if (name !== MONDEX_LOCALE_COOKIE) continue;

    const rawValue = pair.slice(separatorIdx + 1).trim();
    try {
      return resolveSupportedLocale(decodeURIComponent(rawValue));
    } catch {
      return DEFAULT_LOCALE;
    }
  }

  return DEFAULT_LOCALE;
}

export function serializeLocaleCookie(locale: SupportedLocale): string {
  const safeLocale = resolveSupportedLocale(locale);
  return `${MONDEX_LOCALE_COOKIE}=${encodeURIComponent(safeLocale)}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function setClientLocaleCookie(
  locale: SupportedLocale,
): SupportedLocale {
  const safeLocale = resolveSupportedLocale(locale);
  if (typeof document !== 'undefined') {
    document.cookie = serializeLocaleCookie(safeLocale);
  }
  return safeLocale;
}

export function formatTemplate(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) => {
    const replacement = vars[key];
    return replacement !== undefined ? String(replacement) : match;
  });
}
