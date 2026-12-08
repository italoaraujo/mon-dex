import type { PrismaService } from '@mon-dex/shared-infra';
import { TrainerTeam } from '../../domain/aggregates/trainer-team.aggregate';
import { PrismaTrainerTeamRepository } from './prisma-trainer-team.repository';

describe('PrismaTrainerTeamRepository', () => {
  it('returns null when user has no persisted team', async () => {
    const prisma = {
      trainerTeam: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const repo = new PrismaTrainerTeamRepository(prisma);
    await expect(repo.findByUserId('user-1')).resolves.toBeNull();
  });

  it('reconstitutes TrainerTeam with slots ordered by slotPosition asc', async () => {
    const addedAt = new Date('2026-12-08T00:00:00.000Z');
    const findUnique = jest.fn().mockResolvedValue({
      id: 'team-1',
      userId: 'user-1',
      slots: [
        { slotPosition: 1, pokemonId: 25, addedAt },
        { slotPosition: 2, pokemonId: 6, addedAt },
      ],
    });
    const prisma = { trainerTeam: { findUnique } } as unknown as PrismaService;

    const repo = new PrismaTrainerTeamRepository(prisma);
    const team = await repo.findByUserId('user-1');

    expect(findUnique).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      include: { slots: { orderBy: { slotPosition: 'asc' } } },
    });
    expect(team?.id).toBe('team-1');
    expect(team?.getSlots()).toEqual([
      { position: 1, pokemonId: 25, addedAt },
      { position: 2, pokemonId: 6, addedAt },
    ]);
  });

  it('persists team and slots atomically inside a single Prisma transaction', async () => {
    const tx = {
      trainerTeam: {
        upsert: jest.fn().mockResolvedValue({ id: 'team-1' }),
      },
      trainerTeamSlot: {
        deleteMany: jest.fn().mockResolvedValue({}),
        createMany: jest.fn().mockResolvedValue({}),
      },
    };
    const prisma = {
      $transaction: jest.fn(async (cb: (client: typeof tx) => Promise<void>) =>
        cb(tx),
      ),
    } as unknown as PrismaService;

    const team = TrainerTeam.createEmpty('user-1');
    team.addPokemon(25);
    team.addPokemon(1);

    const repo = new PrismaTrainerTeamRepository(prisma);
    await repo.save(team);

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.trainerTeam.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1' } }),
    );
    expect(tx.trainerTeamSlot.deleteMany).toHaveBeenCalledWith({
      where: { teamId: 'team-1' },
    });
    expect(tx.trainerTeamSlot.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          teamId: 'team-1',
          pokemonId: 25,
          slotPosition: 1,
        }),
        expect.objectContaining({
          teamId: 'team-1',
          pokemonId: 1,
          slotPosition: 2,
        }),
      ],
    });
  });
});
