import { PokemonNotFoundView } from '../../../features/catalog/components/pokemon-not-found';
import { getRequestI18n } from '../../../i18n/request';

export default async function PokemonNotFoundPage() {
  const { dictionary } = await getRequestI18n();
  return <PokemonNotFoundView dictionary={dictionary} />;
}
