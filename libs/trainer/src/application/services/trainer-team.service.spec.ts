import type {
  CatalogPokemonReaderPort,
  EventPublisherPort,
  PokemonSummaryDto,
} from '@mon-dex/shared';
import { TrainerTeam } from '../../domain/aggregates/trainer-team.aggregate';
import { TeamPokemonNotInCatalogError } from '../../domain/exceptions/trainer-team.exceptions';
import type { TrainerTeamRepository } from '../../domain/repositories/trainer-team.repository';
import { TrainerTeamService } from './trainer-team.service';

function makeSummary(id: number): PokemonSummaryDto {
  return {
    id,
    slug: `pokemon-${id}`,
    name: `Pokemon ${id}`,
    spriteDefault: `https://img/${id}.png`,
    spriteArtwork: `https://img/art/${id}.png`,
    types: [{ slug: 'electric', name: 'Elétrico' }],
  };
}

describe('TrainerTeamService', () => {
  function setup(initialTeam: TrainerTeam | null = null, validIds = [1, 4, 25]) {
    let persisted = initialTeam;
    const repo: TrainerTeamRepository = {
      findByUserId: jest.fn(async () => persisted),
      save: jest.fn(async (team) => {
        persisted = team;
      }),
    };

    const catalogReader: CatalogPokemonReaderPort = {
      findSummariesByIds: jest.fn(async (ids) => {
        const map = new Map<number, PokemonSummaryDto>();
        for (const id of ids) {
          if (validIds.includes(id)) {
            map.set(id, makeSummary(id));
          }
        }
        return map;
      }),
    };

    const events: EventPublisherPort = {
      publish: jest.fn().mockResolvedValue(undefined),
    };

    const service = new TrainerTeamService(repo, catalogReader, events);
    return { service, repo, catalogReader, events };
  }

  it('returns empty slots when user has no saved team yet', async () => {
    const { service, repo } = setup(null);
    const result = await service.getTeam('user-1', 'pt-BR');

    expect(result.slots).toEqual([]);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('throws TeamPokemonNotInCatalogError (404) when adding an unknown Pokemon ID', async () => {
    const { service, repo } = setup(null, [25]);

    await expect(service.addMember('user-1', 9999, 'pt-BR')).rejects.toThrow(
      TeamPokemonNotInCatalogError,
    );
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('adds, reorders, and removes members with hydrated catalog summaries and events', async () => {
    const { service, repo, events } = setup(null, [1, 25]);

    const added1 = await service.addMember('user-1', 25, 'pt-BR');
    expect(added1.slots).toHaveLength(1);
    expect(added1.slots[0]).toMatchObject({
      slotPosition: 1,
      pokemonId: 25,
      pokemon: { name: 'Pokemon 25' },
    });

    await service.addMember('user-1', 1, 'pt-BR');
    const reordered = await service.reorderSlots('user-1', [1, 25], 'pt-BR');
    expect(reordered.slots.map((s) => [s.slotPosition, s.pokemonId])).toEqual([
      [1, 1],
      [2, 25],
    ]);

    const afterRemove = await service.removeMember('user-1', 1, 'pt-BR');
    expect(afterRemove.slots.map((s) => [s.slotPosition, s.pokemonId])).toEqual([
      [1, 25],
    ]);
    expect(repo.save).toHaveBeenCalledTimes(4);
    expect(events.publish).toHaveBeenCalled();
  });

  it('merges valid guest Pokemon into free slots and skips invalid/duplicate/overflow IDs', async () => {
    const existing = TrainerTeam.createEmpty('user-1');
    [1, 2, 3, 4].forEach((id) => existing.addPokemon(id));
    existing.pullDomainEvents();

    const { service, repo } = setup(existing, [1, 2, 3, 4, 25, 6, 7]);
    const outcome = await service.mergeGuestTeam(
      'user-1',
      [4, 25, 6, 7, 9999],
      'pt-BR',
    );

    expect(outcome.mergedIds).toEqual([25, 6]);
    expect(outcome.skippedDuplicateIds).toEqual([4]);
    expect(outcome.skippedOverflowIds).toEqual([7]);
    expect(outcome.skippedInvalidIds).toEqual([9999]);
    expect(outcome.team.slots).toHaveLength(6);
    expect(repo.save).toHaveBeenCalledTimes(1);
  });
});
