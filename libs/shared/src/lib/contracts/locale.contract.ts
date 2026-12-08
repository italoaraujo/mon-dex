import { z } from 'zod';

export const SUPPORTED_LOCALES = ['pt-BR', 'en'] as const;
export const DEFAULT_LOCALE = 'pt-BR' as const;
export const MONDEX_LOCALE_COOKIE = 'MONDEX_LOCALE' as const;

export const SupportedLocaleSchema = z.enum(SUPPORTED_LOCALES);
export type SupportedLocale = z.infer<typeof SupportedLocaleSchema>;

export function resolveSupportedLocale(
  raw: string | null | undefined,
): SupportedLocale {
  if (!raw) return DEFAULT_LOCALE;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'en' || normalized.startsWith('en-')) return 'en';
  if (normalized === 'pt' || normalized === 'pt-br') return 'pt-BR';
  return DEFAULT_LOCALE;
}
