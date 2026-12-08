import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  EVENT_PUBLISHER,
  type EventPublisherPort,
  type SyncCatalogRequest,
  type SyncCatalogResponseDto,
} from '@mon-dex/shared';
import {
  CatalogExternalSyncError,
  CatalogSyncInProgressError,
} from '../../domain/exceptions/catalog.exceptions';
import {
  CATALOG_REPOSITORY,
  type CatalogRepository,
} from '../../domain/repositories/catalog.repository';
import { PokeApiHttpAdapter } from '../../infrastructure/pokeapi/pokeapi-http.adapter';

@Injectable()
export class CatalogSyncService {
  private readonly logger = new Logger(CatalogSyncService.name);
  private syncInProgress = false;

  constructor(
    @Inject(CATALOG_REPOSITORY)
    private readonly repository: CatalogRepository,
    private readonly pokeApi: PokeApiHttpAdapter,
    @Inject(EVENT_PUBLISHER)
    private readonly events: EventPublisherPort,
  ) {}

  async syncRange(request: SyncCatalogRequest): Promise<SyncCatalogResponseDto> {
    if (this.syncInProgress) {
      throw new CatalogSyncInProgressError();
    }

    this.syncInProgress = true;
    const logId = await this.repository.createSyncLog(
      request.fromId,
      request.toId,
    );
    let syncedCount = 0;

    try {
      this.pokeApi.clearBatchCache();
      const ids: number[] = [];
      for (let id = request.fromId; id <= request.toId; id += 1) {
        ids.push(id);
      }

      const persistedTypes = new Set<number>();
      const persistedAbilities = new Set<number>();
      const persistedChains = new Set<number>();

      await this.pokeApi.runWithConcurrency(ids, async (id) => {
        const bundle = await this.pokeApi.fetchPokemonBundle(id);

        for (const type of bundle.types) {
          if (!persistedTypes.has(type.id)) {
            await this.repository.upsertType(type);
            persistedTypes.add(type.id);
          }
        }

        for (const ability of bundle.abilities) {
          if (!persistedAbilities.has(ability.id)) {
            await this.repository.upsertAbility(ability);
            persistedAbilities.add(ability.id);
          }
        }

        if (
          bundle.evolutionChain &&
          !persistedChains.has(bundle.evolutionChain.id)
        ) {
          await this.repository.upsertEvolutionChain(bundle.evolutionChain);
          persistedChains.add(bundle.evolutionChain.id);
        }

        await this.repository.upsertPokemon(bundle.pokemon);
        syncedCount += 1;
      });

      await this.repository.finishSyncLog(logId, 'COMPLETED', syncedCount);
      await this.events.publish({
        eventName: 'catalog.sync.completed',
        occurredAt: new Date(),
        payload: {
          fromId: request.fromId,
          toId: request.toId,
          syncedCount,
        },
      });

      this.logger.log(
        `Catalog sync completed for range ${request.fromId}..${request.toId} (${syncedCount} synced)`,
      );

      return {
        fromId: request.fromId,
        toId: request.toId,
        syncedCount,
        status: 'COMPLETED',
      };
    } catch (error) {
      const errorCode =
        error instanceof CatalogExternalSyncError
          ? error.code
          : 'CATALOG_SYNC_FAILED';
      await this.repository.finishSyncLog(
        logId,
        'FAILED',
        syncedCount,
        errorCode,
      );
      if (error instanceof CatalogExternalSyncError) {
        throw error;
      }
      throw new CatalogExternalSyncError(
        error instanceof Error ? error.message : 'Catalog sync failed',
      );
    } finally {
      this.syncInProgress = false;
    }
  }
}
