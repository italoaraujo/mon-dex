import { Global, HttpStatus, Module, OnModuleInit } from '@nestjs/common';
import { CATALOG_POKEMON_READER } from '@mon-dex/shared';
import { HttpExceptionFilter } from '@mon-dex/shared-infra';
import { CatalogQueryService } from './application/services/catalog-query.service';
import { CatalogSyncService } from './application/services/catalog-sync.service';
import {
  CatalogExternalSyncError,
  CatalogPokemonNotFoundError,
  CatalogSyncInProgressError,
} from './domain/exceptions/catalog.exceptions';
import { CATALOG_REPOSITORY } from './domain/repositories/catalog.repository';
import {
  CatalogPokemonReaderAdapter,
  PrismaCatalogRepository,
} from './infrastructure/persistence/prisma-catalog.repository';
import { PokeApiHttpAdapter } from './infrastructure/pokeapi/pokeapi-http.adapter';
import { CatalogController } from './presentation/catalog.controller';
import { SyncApiKeyGuard } from './presentation/guards/sync-api-key.guard';

@Global()
@Module({
  controllers: [CatalogController],
  providers: [
    PokeApiHttpAdapter,
    PrismaCatalogRepository,
    {
      provide: CATALOG_REPOSITORY,
      useExisting: PrismaCatalogRepository,
    },
    CatalogPokemonReaderAdapter,
    {
      provide: CATALOG_POKEMON_READER,
      useExisting: CatalogPokemonReaderAdapter,
    },
    CatalogSyncService,
    CatalogQueryService,
    SyncApiKeyGuard,
  ],
  exports: [CATALOG_POKEMON_READER],
})
export class CatalogModule implements OnModuleInit {
  constructor(private readonly exceptionFilter: HttpExceptionFilter) {}

  onModuleInit(): void {
    this.exceptionFilter.registerError(
      CatalogPokemonNotFoundError,
      HttpStatus.NOT_FOUND,
    );
    this.exceptionFilter.registerError(
      CatalogSyncInProgressError,
      HttpStatus.CONFLICT,
    );
    this.exceptionFilter.registerError(
      CatalogExternalSyncError,
      HttpStatus.BAD_GATEWAY,
    );
  }
}
