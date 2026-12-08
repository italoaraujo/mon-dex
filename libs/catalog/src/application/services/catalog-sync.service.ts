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

      const typeInFlight = new Map<number, Promise<void>>();
      const abilityInFlight = new Map<number, Promise<void>>();
      const chainInFlight = new Map<number, Promise<void>>();

      await this.pokeApi.runWithConcurrency(ids, async (id) => {
        const bundle = await this.pokeApi.fetchPokemonBundle(id);

        for (const type of bundle.types) {
          await this.upsertOnceInBatch(typeInFlight, type.id, () =>
            this.repository.upsertType(type),
          );
        }

        for (const ability of bundle.abilities) {
          await this.upsertOnceInBatch(abilityInFlight, ability.id, () =>
            this.repository.upsertAbility(ability),
          );
        }

        if (bundle.evolutionChain) {
          const chain = bundle.evolutionChain;
          await this.upsertOnceInBatch(chainInFlight, chain.id, () =>
            this.repository.upsertEvolutionChain(chain),
          );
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
      const rawMessage =
        error instanceof Error ? error.message : 'Catalog sync failed';
      this.logger.error(
        `Catalog sync failed for range ${request.fromId}..${request.toId} after ${syncedCount} synced: ${rawMessage}`,
      );
      await this.repository.finishSyncLog(
        logId,
        'FAILED',
        syncedCount,
        errorCode,
      );
      if (error instanceof CatalogExternalSyncError) {
        throw error;
      }
      throw new CatalogExternalSyncError();
    } finally {
      this.syncInProgress = false;
    }
  }

  private async upsertOnceInBatch<TKey>(
    inFlight: Map<TKey, Promise<void>>,
    key: TKey,
    task: () => Promise<void>,
  ): Promise<void> {
    let pending = inFlight.get(key);
    if (!pending) {
      pending = task();
      inFlight.set(key, pending);
    }
    await pending;
  }
}
