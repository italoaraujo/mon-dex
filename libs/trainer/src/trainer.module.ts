import { HttpStatus, Module, OnModuleInit } from '@nestjs/common';
import { HttpExceptionFilter } from '@mon-dex/shared-infra';
import { TrainerTeamService } from './application/services/trainer-team.service';
import {
  DuplicateTeamPokemonError,
  InvalidTeamReorderError,
  TeamFullError,
  TeamMemberNotFoundError,
  TeamPokemonNotInCatalogError,
} from './domain/exceptions/trainer-team.exceptions';
import { TRAINER_TEAM_REPOSITORY } from './domain/repositories/trainer-team.repository';
import { PrismaTrainerTeamRepository } from './infrastructure/persistence/prisma-trainer-team.repository';
import { TrainerTeamController } from './presentation/trainer-team.controller';

@Module({
  controllers: [TrainerTeamController],
  providers: [
    PrismaTrainerTeamRepository,
    {
      provide: TRAINER_TEAM_REPOSITORY,
      useExisting: PrismaTrainerTeamRepository,
    },
    TrainerTeamService,
  ],
  exports: [],
})
export class TrainerModule implements OnModuleInit {
  constructor(private readonly exceptionFilter: HttpExceptionFilter) {}

  onModuleInit(): void {
    this.exceptionFilter.registerError(
      TeamFullError,
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
    this.exceptionFilter.registerError(
      DuplicateTeamPokemonError,
      HttpStatus.CONFLICT,
    );
    this.exceptionFilter.registerError(
      TeamMemberNotFoundError,
      HttpStatus.NOT_FOUND,
    );
    this.exceptionFilter.registerError(
      InvalidTeamReorderError,
      HttpStatus.BAD_REQUEST,
    );
    this.exceptionFilter.registerError(
      TeamPokemonNotInCatalogError,
      HttpStatus.NOT_FOUND,
    );
  }
}
