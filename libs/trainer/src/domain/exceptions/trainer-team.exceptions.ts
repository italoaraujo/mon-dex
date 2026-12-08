import { DomainException } from '@mon-dex/shared';

export class TeamFullError extends DomainException {
  constructor() {
    super('TEAM_FULL', 'Trainer team cannot exceed 6 Pokemon');
  }
}

export class DuplicateTeamPokemonError extends DomainException {
  constructor(pokemonId: number) {
    super(
      'TEAM_DUPLICATE_POKEMON',
      `Pokemon #${pokemonId} is already in your team`,
    );
  }
}

export class TeamMemberNotFoundError extends DomainException {
  constructor(pokemonId: number) {
    super(
      'TEAM_MEMBER_NOT_FOUND',
      `Pokemon #${pokemonId} is not in your team`,
    );
  }
}

export class InvalidTeamReorderError extends DomainException {
  constructor(message = 'Reorder list must match current team members exactly') {
    super('TEAM_INVALID_REORDER', message);
  }
}

export class TeamPokemonNotInCatalogError extends DomainException {
  constructor(pokemonId: number) {
    super(
      'CATALOG_POKEMON_NOT_FOUND',
      `Pokemon #${pokemonId} was not found in local catalog`,
    );
  }
}
