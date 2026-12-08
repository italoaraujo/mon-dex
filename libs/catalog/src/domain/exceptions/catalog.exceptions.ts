import { DomainException } from '@mon-dex/shared';

export class CatalogPokemonNotFoundError extends DomainException {
  constructor(identifier: string | number) {
    super('CATALOG_POKEMON_NOT_FOUND', `Pokemon "${identifier}" was not found in local catalog`);
  }
}

export class CatalogSyncInProgressError extends DomainException {
  constructor() {
    super('CATALOG_SYNC_IN_PROGRESS', 'A catalog synchronization job is already running');
  }
}

export class CatalogExternalSyncError extends DomainException {
  constructor(message = 'Failed to synchronize catalog data from PokeAPI') {
    super('CATALOG_EXTERNAL_SYNC_ERROR', message);
  }
}
