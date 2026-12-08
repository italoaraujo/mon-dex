import { Inject, Injectable } from '@nestjs/common';
import type {
  ListPokemonsQuery,
  PaginatedPokemonsResponseDto,
  PokemonDetailDto,
  PokemonTypeBadgeDto,
  SupportedLocale,
} from '@mon-dex/shared';
import { CatalogPokemonNotFoundError } from '../../domain/exceptions/catalog.exceptions';
import {
  CATALOG_REPOSITORY,
  type CatalogRepository,
} from '../../domain/repositories/catalog.repository';

@Injectable()
export class CatalogQueryService {
  constructor(
    @Inject(CATALOG_REPOSITORY)
    private readonly repository: CatalogRepository,
  ) {}

  async list(query: ListPokemonsQuery): Promise<PaginatedPokemonsResponseDto> {
    const { items, totalItems } = await this.repository.findPaginated(query);
    return {
      items: items.map((pokemon) => pokemon.toSummaryDto(query.locale)),
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / query.limit),
    };
  }

  async getByIdOrSlug(
    idOrSlug: string,
    locale: SupportedLocale,
  ): Promise<PokemonDetailDto> {
    const found = await this.repository.findByIdOrSlug(idOrSlug);
    if (!found) {
      throw new CatalogPokemonNotFoundError(idOrSlug);
    }

    const evolutionTree = found.evolutionChain
      ? found.evolutionChain.resolveAvailability(
          found.syncedSpeciesIds,
          found.spriteBySpeciesId,
        )
      : null;

    return found.pokemon.toDetailDto(locale, evolutionTree);
  }

  listTypes(locale: SupportedLocale): Promise<PokemonTypeBadgeDto[]> {
    return this.repository.findAllTypes(locale);
  }
}
