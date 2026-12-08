import type { TrainerTeam } from '../aggregates/trainer-team.aggregate';

export const TRAINER_TEAM_REPOSITORY = Symbol('TRAINER_TEAM_REPOSITORY');

export interface TrainerTeamRepository {
  findByUserId(userId: string): Promise<TrainerTeam | null>;
  save(team: TrainerTeam): Promise<void>;
}
