import { MAX_TEAM_SLOTS } from '@mon-dex/shared';

export class TeamSlotPosition {
  public readonly value: number;

  constructor(value: number) {
    if (!Number.isInteger(value) || value < 1 || value > MAX_TEAM_SLOTS) {
      throw new Error(
        `Slot position must be an integer between 1 and ${MAX_TEAM_SLOTS}`,
      );
    }
    this.value = value;
  }
}

export class TrainerTeamSlot {
  public readonly position: TeamSlotPosition;
  public readonly pokemonId: number;
  public readonly addedAt: Date;

  constructor(position: number, pokemonId: number, addedAt: Date) {
    if (!Number.isInteger(pokemonId) || pokemonId <= 0) {
      throw new Error('pokemonId must be a positive integer');
    }
    this.position = new TeamSlotPosition(position);
    this.pokemonId = pokemonId;
    this.addedAt = addedAt;
  }

  withPosition(nextPosition: number): TrainerTeamSlot {
    return new TrainerTeamSlot(nextPosition, this.pokemonId, this.addedAt);
  }
}
