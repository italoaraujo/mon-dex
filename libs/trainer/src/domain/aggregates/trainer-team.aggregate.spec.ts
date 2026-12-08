import {
  DuplicateTeamPokemonError,
  InvalidTeamReorderError,
  TeamFullError,
  TeamMemberNotFoundError,
} from '../exceptions/trainer-team.exceptions';
import { TrainerTeam } from './trainer-team.aggregate';

describe('TrainerTeam Aggregate', () => {
  it('adds up to 6 unique Pokemon assigning sequential positions 1..6 and domain events', () => {
    const team = TrainerTeam.createEmpty('user-1');

    [25, 6, 1, 9, 131, 143].forEach((id) => team.addPokemon(id));

    expect(team.getSlots().map((s) => [s.position, s.pokemonId])).toEqual([
      [1, 25],
      [2, 6],
      [3, 1],
      [4, 9],
      [5, 131],
      [6, 143],
    ]);
    expect(team.pullDomainEvents()).toHaveLength(6);
  });

  it('throws TeamFullError when adding a 7th Pokemon', () => {
    const team = TrainerTeam.createEmpty('user-1');
    [1, 2, 3, 4, 5, 6].forEach((id) => team.addPokemon(id));

    expect(() => team.addPokemon(7)).toThrow(TeamFullError);
  });

  it('throws DuplicateTeamPokemonError when adding an already present Pokemon', () => {
    const team = TrainerTeam.createEmpty('user-1');
    team.addPokemon(25);

    expect(() => team.addPokemon(25)).toThrow(DuplicateTeamPokemonError);
  });

  it('removes a member and compacts remaining slot positions 1..k', () => {
    const team = TrainerTeam.createEmpty('user-1');
    team.addPokemon(25);
    team.addPokemon(6);
    team.addPokemon(1);

    team.removePokemon(6);

    expect(team.getSlots().map((s) => [s.position, s.pokemonId])).toEqual([
      [1, 25],
      [2, 1],
    ]);
    expect(() => team.removePokemon(999)).toThrow(TeamMemberNotFoundError);
  });

  it('reorders slots when given the exact set of current members and rejects invalid sets', () => {
    const team = TrainerTeam.createEmpty('user-1');
    team.addPokemon(25);
    team.addPokemon(6);
    team.addPokemon(1);

    team.reorderSlots([1, 25, 6]);
    expect(team.getSlots().map((s) => [s.position, s.pokemonId])).toEqual([
      [1, 1],
      [2, 25],
      [3, 6],
    ]);

    expect(() => team.reorderSlots([1, 25])).toThrow(InvalidTeamReorderError);
    expect(() => team.reorderSlots([1, 25, 99])).toThrow(InvalidTeamReorderError);
    expect(() => team.reorderSlots([1, 1, 25])).toThrow(InvalidTeamReorderError);
  });

  it('merges guest Pokemon into free slots up to 6, skipping duplicates, overflow, and unsynced IDs', () => {
    const team = TrainerTeam.createEmpty('user-1');
    [1, 4, 7, 25].forEach((id) => team.addPokemon(id));
    team.pullDomainEvents();

    const validCatalogIds = new Set([1, 4, 6, 7, 9, 25, 150]);
    const outcome = team.mergeGuestPokemon(
      [25, 6, 6, 9, 150, 9999],
      validCatalogIds,
    );

    expect(outcome).toEqual({
      mergedIds: [6, 9],
      skippedDuplicateIds: [25, 6],
      skippedOverflowIds: [150],
      skippedInvalidIds: [9999],
    });
    expect(team.getSlots().map((s) => [s.position, s.pokemonId])).toEqual([
      [1, 1],
      [2, 4],
      [3, 7],
      [4, 25],
      [5, 6],
      [6, 9],
    ]);
    expect(team.pullDomainEvents()).toHaveLength(1);
  });
});
