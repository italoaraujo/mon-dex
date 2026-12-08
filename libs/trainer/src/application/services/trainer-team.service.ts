import { Inject, Injectable } from '@nestjs/common';
import {
  CATALOG_POKEMON_READER,
  type CatalogPokemonReaderPort,
  EVENT_PUBLISHER,
  type EventPublisherPort,
  type SupportedLocale,
  type TeamMergeResponseDto,
  type TeamSlotDto,
  type TrainerTeamResponseDto,
} from '@mon-dex/shared';
import { TrainerTeam } from '../../domain/aggregates/trainer-team.aggregate';
import { TeamPokemonNotInCatalogError } from '../../domain/exceptions/trainer-team.exceptions';
import {
  TRAINER_TEAM_REPOSITORY,
  type TrainerTeamRepository,
} from '../../domain/repositories/trainer-team.repository';

@Injectable()
export class TrainerTeamService {
  constructor(
    @Inject(TRAINER_TEAM_REPOSITORY)
    private readonly repository: TrainerTeamRepository,
    @Inject(CATALOG_POKEMON_READER)
    private readonly catalogReader: CatalogPokemonReaderPort,
    @Inject(EVENT_PUBLISHER)
    private readonly events: EventPublisherPort,
  ) {}

  async getTeam(
    userId: string,
    locale: SupportedLocale,
  ): Promise<TrainerTeamResponseDto> {
    const existing = await this.repository.findByUserId(userId);
    if (!existing) {
      return { teamId: '', slots: [] };
    }
    return this.toResponseDto(existing, locale);
  }

  async addMember(
    userId: string,
    pokemonId: number,
    locale: SupportedLocale,
  ): Promise<TrainerTeamResponseDto> {
    const summaries = await this.catalogReader.findSummariesByIds(
      [pokemonId],
      locale,
    );
    if (!summaries.has(pokemonId)) {
      throw new TeamPokemonNotInCatalogError(pokemonId);
    }

    const team =
      (await this.repository.findByUserId(userId)) ??
      TrainerTeam.createEmpty(userId);
    team.addPokemon(pokemonId);

    await this.repository.save(team);
    await this.publishEvents(team);
    return this.toResponseDto(team, locale);
  }

  async removeMember(
    userId: string,
    pokemonId: number,
    locale: SupportedLocale,
  ): Promise<TrainerTeamResponseDto> {
    const team =
      (await this.repository.findByUserId(userId)) ??
      TrainerTeam.createEmpty(userId);
    team.removePokemon(pokemonId);

    await this.repository.save(team);
    await this.publishEvents(team);
    return this.toResponseDto(team, locale);
  }

  async reorderSlots(
    userId: string,
    orderedPokemonIds: readonly number[],
    locale: SupportedLocale,
  ): Promise<TrainerTeamResponseDto> {
    const team =
      (await this.repository.findByUserId(userId)) ??
      TrainerTeam.createEmpty(userId);
    team.reorderSlots(orderedPokemonIds);

    await this.repository.save(team);
    await this.publishEvents(team);
    return this.toResponseDto(team, locale);
  }

  async mergeGuestTeam(
    userId: string,
    guestPokemonIds: readonly number[],
    locale: SupportedLocale,
  ): Promise<TeamMergeResponseDto> {
    const existing = await this.repository.findByUserId(userId);
    const team = existing ?? TrainerTeam.createEmpty(userId);

    const candidateIds = Array.from(new Set(guestPokemonIds));
    const summaries = await this.catalogReader.findSummariesByIds(
      candidateIds,
      locale,
    );
    const validCatalogIds = new Set<number>(summaries.keys());

    const outcome = team.mergeGuestPokemon(guestPokemonIds, validCatalogIds);
    if (outcome.mergedIds.length > 0 || !existing) {
      await this.repository.save(team);
      await this.publishEvents(team);
    }

    return {
      team: await this.toResponseDto(team, locale),
      ...outcome,
    };
  }

  private async toResponseDto(
    team: TrainerTeam,
    locale: SupportedLocale,
  ): Promise<TrainerTeamResponseDto> {
    const slots = team.getSlots();
    if (slots.length === 0) {
      return { teamId: team.id, slots: [] };
    }

    const ids = slots.map((slot) => slot.pokemonId);
    const summaries = await this.catalogReader.findSummariesByIds(ids, locale);

    const hydratedSlots: TeamSlotDto[] = [];
    for (const slot of slots) {
      const summary = summaries.get(slot.pokemonId);
      if (!summary) continue;
      hydratedSlots.push({
        slotPosition: slot.position,
        pokemonId: slot.pokemonId,
        addedAt: slot.addedAt.toISOString(),
        pokemon: summary,
      });
    }

    return {
      teamId: team.id,
      slots: hydratedSlots,
    };
  }

  private async publishEvents(team: TrainerTeam): Promise<void> {
    for (const event of team.pullDomainEvents()) {
      await this.events.publish(event);
    }
  }
}
