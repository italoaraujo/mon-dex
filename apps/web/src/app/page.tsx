import {
  type ListPokemonsQuery,
  ListPokemonsQuerySchema,
  PokemonTypeSlugSchema,
  type SupportedLocale,
} from '@mon-dex/shared';
import { CatalogView } from '../features/catalog/components/catalog-view';
import { getRequestI18n } from '../i18n/request';
import { serverApiClient } from '../lib/api/api-client';

function firstSearchValue(
  raw: string | string[] | undefined,
): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

function sanitizeHomeQuery(
  rawSearchParams: Record<string, string | string[] | undefined>,
  locale: SupportedLocale,
): ListPokemonsQuery {
  const pageParsed = ListPokemonsQuerySchema.shape.page.safeParse(
    firstSearchValue(rawSearchParams['page']),
  );
  const searchRaw = firstSearchValue(rawSearchParams['search']);
  const searchParsed = ListPokemonsQuerySchema.shape.search.safeParse(searchRaw);
  const typeParsed = PokemonTypeSlugSchema.safeParse(
    firstSearchValue(rawSearchParams['type']),
  );

  return {
    page: pageParsed.success ? pageParsed.data : 1,
    limit: 20,
    search: searchParsed.success
      ? searchParsed.data
      : searchRaw?.trim().slice(0, 80) || undefined,
    type: typeParsed.success ? typeParsed.data : undefined,
    locale,
  };
}

export interface HomePageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const [{ locale, dictionary }, resolvedParams] = await Promise.all([
    getRequestI18n(),
    searchParams ?? Promise.resolve({}),
  ]);

  const query = sanitizeHomeQuery(resolvedParams, locale);

  try {
    const [catalog, types] = await Promise.all([
      serverApiClient.listPokemons(query, { cache: 'no-store' }),
      serverApiClient.listTypes(locale, { cache: 'no-store' }),
    ]);

    return (
      <CatalogView
        catalog={catalog}
        types={types}
        search={query.search}
        type={query.type}
        dictionary={dictionary}
      />
    );
  } catch {
    return (
      <CatalogView
        catalog={null}
        types={[]}
        search={query.search}
        type={query.type}
        dictionary={dictionary}
        loadError={true}
      />
    );
  }
}
