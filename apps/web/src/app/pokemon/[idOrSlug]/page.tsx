import { notFound } from 'next/navigation';
import { PokemonDetailView } from '../../../features/catalog/components/pokemon-detail-view';
import { getRequestI18n } from '../../../i18n/request';
import { serverApiClient } from '../../../lib/api/api-client';
import { ApiClientError } from '../../../lib/api/api-error';

export interface PokemonDetailPageProps {
  params: Promise<{ idOrSlug: string }>;
}

export default async function PokemonDetailPage({
  params,
}: PokemonDetailPageProps) {
  const [{ idOrSlug }, { locale, dictionary }] = await Promise.all([
    params,
    getRequestI18n(),
  ]);

  try {
    const pokemon = await serverApiClient.getPokemonDetail(idOrSlug, locale, {
      cache: 'no-store',
    });
    return <PokemonDetailView pokemon={pokemon} dictionary={dictionary} />;
  } catch (error) {
    if (ApiClientError.isNotFound(error)) {
      notFound();
    }

    return (
      <section className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
        <h1 className="text-lg font-bold text-amber-900">
          {dictionary.catalog.errorTitle}
        </h1>
        <p className="mt-2 text-sm text-amber-800">
          {dictionary.catalog.errorDescription}
        </p>
      </section>
    );
  }
}
