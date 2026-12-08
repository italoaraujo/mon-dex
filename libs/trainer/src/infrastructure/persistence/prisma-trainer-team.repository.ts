import { Injectable } from '@nestjs/common';
import { PrismaService } from '@mon-dex/shared-infra';
import { TrainerTeam } from '../../domain/aggregates/trainer-team.aggregate';
import type { TrainerTeamRepository } from '../../domain/repositories/trainer-team.repository';

@Injectable()
export class PrismaTrainerTeamRepository implements TrainerTeamRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByUserId(userId: string): Promise<TrainerTeam | null> {
    const row = await this.prisma.trainerTeam.findUnique({
      where: { userId },
      include: {
        slots: {
          orderBy: { slotPosition: 'asc' },
        },
      },
    });

    if (!row) return null;

    return TrainerTeam.reconstitute(
      row.id,
      row.userId,
      row.slots.map((slot) => ({
        position: slot.slotPosition,
        pokemonId: slot.pokemonId,
        addedAt: slot.addedAt,
      })),
    );
  }

  async save(team: TrainerTeam): Promise<void> {
    const slots = team.getSlots();

    await this.prisma.$transaction(async (tx) => {
      const persisted = await tx.trainerTeam.upsert({
        where: { userId: team.userId },
        update: { updatedAt: new Date() },
        create: { id: team.id, userId: team.userId },
      });

      await tx.trainerTeamSlot.deleteMany({
        where: { teamId: persisted.id },
      });

      if (slots.length > 0) {
        await tx.trainerTeamSlot.createMany({
          data: slots.map((slot) => ({
            teamId: persisted.id,
            pokemonId: slot.pokemonId,
            slotPosition: slot.position,
            addedAt: slot.addedAt,
          })),
        });
      }
    });
  }
}
