import type { DomainEvent } from '../domain/domain-exception';
import type { PokemonSummaryDto } from './catalog.contract';
import type { SupportedLocale } from './locale.contract';

export const CATALOG_POKEMON_READER = Symbol('CATALOG_POKEMON_READER');
export const EVENT_PUBLISHER = Symbol('EVENT_PUBLISHER');

export interface CatalogPokemonReaderPort {
  findSummariesByIds(
    ids: readonly number[],
    locale: SupportedLocale,
  ): Promise<ReadonlyMap<number, PokemonSummaryDto>>;
}

export interface EventPublisherPort {
  publish<TPayload>(event: DomainEvent<TPayload>): Promise<void>;
}
