import { randomUUID } from 'node:crypto';
import { type DomainEvent, MAX_TEAM_SLOTS } from '@mon-dex/shared';
import {
  DuplicateTeamPokemonError,
  InvalidTeamReorderError,
  TeamFullError,
  TeamMemberNotFoundError,
} from '../exceptions/trainer-team.exceptions';
import { TrainerTeamSlot } from '../value-objects/trainer-team-slot.vo';

export interface TeamMergeOutcome {
  mergedIds: number[];
  skippedDuplicateIds: number[];
  skippedOverflowIds: number[];
  skippedInvalidIds: number[];
}

export interface TrainerTeamSlotView {
  position: number;
  pokemonId: number;
  addedAt: Date;
}

export class TrainerTeam {
  private slots: TrainerTeamSlot[];
  private domainEvents: DomainEvent[] = [];

  private constructor(
    public readonly id: string,
    public readonly userId: string,
    slots: TrainerTeamSlot[],
  ) {
    this.slots = [...slots].sort(
      (a, b) => a.position.value - b.position.value,
    );
  }

  static createEmpty(userId: string): TrainerTeam {
    return new TrainerTeam(randomUUID(), userId, []);
  }

  static reconstitute(
    id: string,
    userId: string,
    slots: TrainerTeamSlotView[],
  ): TrainerTeam {
    return new TrainerTeam(
      id,
      userId,
      slots.map(
        (slot) =>
          new TrainerTeamSlot(slot.position, slot.pokemonId, slot.addedAt),
      ),
    );
  }

  addPokemon(pokemonId: number, now: Date = new Date()): void {
    if (this.slots.some((slot) => slot.pokemonId === pokemonId)) {
      throw new DuplicateTeamPokemonError(pokemonId);
    }
    if (this.slots.length >= MAX_TEAM_SLOTS) {
      throw new TeamFullError();
    }

    const nextPosition = this.slots.length + 1;
    this.slots.push(new TrainerTeamSlot(nextPosition, pokemonId, now));
    this.domainEvents.push({
      eventName: 'trainer.team.pokemon_added',
      occurredAt: now,
      payload: { teamId: this.id, userId: this.userId, pokemonId, nextPosition },
    });
  }

  removePokemon(pokemonId: number, now: Date = new Date()): void {
    const exists = this.slots.some((slot) => slot.pokemonId === pokemonId);
    if (!exists) {
      throw new TeamMemberNotFoundError(pokemonId);
    }

    this.slots = this.slots
      .filter((slot) => slot.pokemonId !== pokemonId)
      .map((slot, index) => slot.withPosition(index + 1));

    this.domainEvents.push({
      eventName: 'trainer.team.pokemon_removed',
      occurredAt: now,
      payload: { teamId: this.id, userId: this.userId, pokemonId },
    });
  }

  reorderSlots(
    orderedPokemonIds: readonly number[],
    now: Date = new Date(),
  ): void {
    if (orderedPokemonIds.length !== this.slots.length) {
      throw new InvalidTeamReorderError();
    }
    if (new Set(orderedPokemonIds).size !== orderedPokemonIds.length) {
      throw new InvalidTeamReorderError(
        'Reorder list cannot contain duplicate Pokemon',
      );
    }

    const byPokemonId = new Map(
      this.slots.map((slot) => [slot.pokemonId, slot]),
    );
    const reordered: TrainerTeamSlot[] = [];

    for (let index = 0; index < orderedPokemonIds.length; index += 1) {
      const pokemonId = orderedPokemonIds[index];
      const existing =
        pokemonId !== undefined ? byPokemonId.get(pokemonId) : undefined;
      if (!existing) {
        throw new InvalidTeamReorderError();
      }
      reordered.push(existing.withPosition(index + 1));
    }

    this.slots = reordered;
    this.domainEvents.push({
      eventName: 'trainer.team.reordered',
      occurredAt: now,
      payload: {
        teamId: this.id,
        userId: this.userId,
        pokemonIds: [...orderedPokemonIds],
      },
    });
  }

  mergeGuestPokemon(
    guestPokemonIds: readonly number[],
    validCatalogIds: ReadonlySet<number>,
    now: Date = new Date(),
  ): TeamMergeOutcome {
    const mergedIds: number[] = [];
    const skippedDuplicateIds: number[] = [];
    const skippedOverflowIds: number[] = [];
    const skippedInvalidIds: number[] = [];

    const presentIds = new Set(this.slots.map((slot) => slot.pokemonId));

    for (const pokemonId of guestPokemonIds) {
      if (!validCatalogIds.has(pokemonId)) {
        skippedInvalidIds.push(pokemonId);
        continue;
      }
      if (presentIds.has(pokemonId)) {
        skippedDuplicateIds.push(pokemonId);
        continue;
      }
      if (this.slots.length >= MAX_TEAM_SLOTS) {
        skippedOverflowIds.push(pokemonId);
        continue;
      }

      const nextPosition = this.slots.length + 1;
      this.slots.push(new TrainerTeamSlot(nextPosition, pokemonId, now));
      presentIds.add(pokemonId);
      mergedIds.push(pokemonId);
    }

    if (mergedIds.length > 0) {
      this.domainEvents.push({
        eventName: 'trainer.team.guest_merged',
        occurredAt: now,
        payload: { teamId: this.id, userId: this.userId, mergedIds },
      });
    }

    return {
      mergedIds,
      skippedDuplicateIds,
      skippedOverflowIds,
      skippedInvalidIds,
    };
  }

  getSlots(): TrainerTeamSlotView[] {
    return this.slots.map((slot) => ({
      position: slot.position.value,
      pokemonId: slot.pokemonId,
      addedAt: slot.addedAt,
    }));
  }

  pullDomainEvents(): DomainEvent[] {
    const events = [...this.domainEvents];
    this.domainEvents = [];
    return events;
  }
}
