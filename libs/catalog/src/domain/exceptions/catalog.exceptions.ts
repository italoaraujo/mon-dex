import { DomainException } from '@mon-dex/shared';

export const SANITIZED_CATALOG_SYNC_ERROR_MESSAGE =
  'Failed to synchronize catalog data from PokeAPI';

export class CatalogPokemonNotFoundError extends DomainException {
  constructor(identifier: string | number) {
    super(
      'CATALOG_POKEMON_NOT_FOUND',
      `Pokemon "${identifier}" was not found in local catalog`,
    );
  }
}

export class CatalogSyncInProgressError extends DomainException {
  constructor() {
    super(
      'CATALOG_SYNC_IN_PROGRESS',
      'A catalog synchronization job is already running',
    );
  }
}

export class CatalogExternalSyncError extends DomainException {
  constructor(_internalDetails?: string) {
    super('CATALOG_EXTERNAL_SYNC_ERROR', SANITIZED_CATALOG_SYNC_ERROR_MESSAGE);
    void _internalDetails;
  }
}
