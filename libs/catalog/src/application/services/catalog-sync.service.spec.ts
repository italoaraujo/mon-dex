import type { EventPublisherPort } from '@mon-dex/shared';
import {
  CatalogExternalSyncError,
  CatalogPokemonNotFoundError,
  CatalogSyncInProgressError,
} from '../../domain/exceptions/catalog.exceptions';
import type { CatalogRepository } from '../../domain/repositories/catalog.repository';
import type {
  FetchedPokemonBundle,
  PokeApiHttpAdapter,
} from '../../infrastructure/pokeapi/pokeapi-http.adapter';
import { CatalogQueryService } from './catalog-query.service';
import { CatalogSyncService } from './catalog-sync.service';

function makeBundle(id: number): FetchedPokemonBundle {
  return {
    pokemon: {
      id,
      slug: `pokemon-${id}`,
      heightDecimeters: 10,
      weightHectograms: 100,
      hp: 50,
      attack: 50,
      defense: 50,
      specialAttack: 50,
      specialDefense: 50,
      speed: 50,
      spriteDefault: `https://img/${id}.png`,
      spriteArtwork: `https://img/art/${id}.png`,
      evolutionChainId: null,
      translations: { en: { name: `Pokemon ${id}` } },
      types: [],
      abilities: [],
    },
    types: [],
    abilities: [],
    evolutionChain: null,
  };
}

describe('CatalogSyncService & CatalogQueryService', () => {
  it('CatalogSyncService rejects concurrent execution with CATALOG_SYNC_IN_PROGRESS', async () => {
    let releaseFirst!: () => void;
    const gate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    const repo: Partial<CatalogRepository> = {
      createSyncLog: jest.fn().mockResolvedValue('log-1'),
      finishSyncLog: jest.fn().mockResolvedValue(undefined),
      upsertPokemon: jest.fn().mockResolvedValue(undefined),
    };

    const pokeApi: Partial<PokeApiHttpAdapter> = {
      clearBatchCache: jest.fn(),
      runWithConcurrency: async (ids, worker) => {
        await gate;
        return Promise.all(ids.map((id) => worker(id)));
      },
      fetchPokemonBundle: jest.fn(async (id: number) => makeBundle(id)),
    };

    const events: EventPublisherPort = {
      publish: jest.fn().mockResolvedValue(undefined),
    };

    const service = new CatalogSyncService(
      repo as CatalogRepository,
      pokeApi as PokeApiHttpAdapter,
      events,
    );

    const firstRun = service.syncRange({ fromId: 1, toId: 2 });
    await expect(service.syncRange({ fromId: 1, toId: 2 })).rejects.toThrow(
      CatalogSyncInProgressError,
    );

    releaseFirst();
    const result = await firstRun;
    expect(result).toEqual({
      fromId: 1,
      toId: 2,
      syncedCount: 2,
      status: 'COMPLETED',
    });
  });

  it('CatalogSyncService preserves committed rows and throws CatalogExternalSyncError on upstream failure', async () => {
    const committedIds: number[] = [];

    const repo: Partial<CatalogRepository> = {
      createSyncLog: jest.fn().mockResolvedValue('log-2'),
      finishSyncLog: jest.fn().mockResolvedValue(undefined),
      upsertPokemon: jest.fn(async (input) => {
        committedIds.push(input.id);
      }),
    };

    const pokeApi: Partial<PokeApiHttpAdapter> = {
      clearBatchCache: jest.fn(),
      runWithConcurrency: async (ids, worker) => {
        const results = [];
        for (const id of ids) {
          results.push(await worker(id));
        }
        return results;
      },
      fetchPokemonBundle: jest.fn(async (id: number) => {
        if (id === 2) {
          throw new CatalogExternalSyncError('PokeAPI 503');
        }
        return makeBundle(id);
      }),
    };

    const events: EventPublisherPort = {
      publish: jest.fn().mockResolvedValue(undefined),
    };

    const service = new CatalogSyncService(
      repo as CatalogRepository,
      pokeApi as PokeApiHttpAdapter,
      events,
    );

    await expect(service.syncRange({ fromId: 1, toId: 3 })).rejects.toThrow(
      CatalogExternalSyncError,
    );

    expect(committedIds).toEqual([1]);
    expect(repo.finishSyncLog).toHaveBeenCalledWith(
      'log-2',
      'FAILED',
      1,
      'CATALOG_EXTERNAL_SYNC_ERROR',
    );
  });

  it('CatalogQueryService throws CatalogPokemonNotFoundError when pokemon does not exist', async () => {
    const repo: Partial<CatalogRepository> = {
      findByIdOrSlug: jest.fn().mockResolvedValue(null),
    };
    const queryService = new CatalogQueryService(repo as CatalogRepository);

    await expect(queryService.getByIdOrSlug('missingno', 'pt-BR')).rejects.toThrow(
      CatalogPokemonNotFoundError,
    );
  });
});
