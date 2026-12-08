import { POKEMON_TYPES } from '@mon-dex/shared';
import {
  formatTemplate,
  getDictionary,
  parseLocaleFromCookieHeader,
  serializeLocaleCookie,
} from './cookie';
import { enDictionary } from './dictionaries/en';
import { ptBrDictionary } from './dictionaries/pt-BR';

const mockCookiesGet = jest.fn();

jest.mock('next/headers', () => ({
  cookies: jest.fn(async () => ({
    get: mockCookiesGet,
  })),
}));

import { getRequestI18n, getRequestLocale } from './request';

function collectKeys(obj: object, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null) {
      keys.push(...collectKeys(value, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

describe('Web Prefix-Free Cookie i18n', () => {
  beforeEach(() => {
    mockCookiesGet.mockReset();
  });

  it('defaults to pt-BR when MONDEX_LOCALE cookie is absent or invalid', async () => {
    mockCookiesGet.mockReturnValue(undefined);
    expect(await getRequestLocale()).toBe('pt-BR');

    mockCookiesGet.mockReturnValue({ value: 'fr-FR' });
    expect(await getRequestLocale()).toBe('pt-BR');
  });

  it('resolves en locale and corresponding dictionary cleanly', async () => {
    mockCookiesGet.mockReturnValue({ value: 'en' });
    const result = await getRequestI18n();

    expect(result.locale).toBe('en');
    expect(result.dictionary.nav.teamLink).toBe('My Team');
  });

  it('parses cookie headers and sanitizes malformed encoding without crashing', () => {
    expect(parseLocaleFromCookieHeader('foo=bar; MONDEX_LOCALE=en')).toBe('en');
    expect(parseLocaleFromCookieHeader('MONDEX_LOCALE=%E0%A4%A')).toBe('pt-BR');
    expect(parseLocaleFromCookieHeader('MONDEX_LOCALE=es-ES')).toBe('pt-BR');
    expect(serializeLocaleCookie('en')).toContain('MONDEX_LOCALE=en');
    expect(serializeLocaleCookie('pt-BR')).toContain('MONDEX_LOCALE=pt-BR');
    expect(formatTemplate('Showing {shown} of {total}', { shown: 5, total: 151 })).toBe(
      'Showing 5 of 151',
    );
  });

  it('keeps pt-BR and en dictionaries completely aligned across all keys and 18 types', () => {
    expect(collectKeys(ptBrDictionary)).toEqual(collectKeys(enDictionary));
    for (const typeSlug of POKEMON_TYPES) {
      expect(getDictionary('pt-BR').types[typeSlug]).toBeTruthy();
      expect(getDictionary('en').types[typeSlug]).toBeTruthy();
    }
  });
});
