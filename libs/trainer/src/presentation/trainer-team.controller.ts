import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  AddTeamMemberSchema,
  type AuthenticatedUserDto,
  MergeGuestTeamSchema,
  PokemonIdSchema,
  ReorderTeamSlotsSchema,
  resolveSupportedLocale,
} from '@mon-dex/shared';
import { CurrentUser, SessionAuthGuard } from '@mon-dex/shared-infra';
import { ZodValidationException } from 'nestjs-zod';
import { TrainerTeamService } from '../application/services/trainer-team.service';

@ApiTags('trainer-team')
@ApiCookieAuth()
@UseGuards(SessionAuthGuard)
@Controller('v1/trainer/team')
export class TrainerTeamController {
  constructor(private readonly teamService: TrainerTeamService) {}

  @Get()
  @ApiOperation({ summary: 'Get authenticated trainer team (up to 6 Pokemon)' })
  @ApiQuery({ name: 'locale', required: false, enum: ['pt-BR', 'en'] })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 401 })
  getTeam(
    @CurrentUser() user: AuthenticatedUserDto,
    @Query('locale') rawLocale?: string,
  ) {
    return this.teamService.getTeam(user.id, resolveSupportedLocale(rawLocale));
  }

  @Post('members')
  @ApiOperation({ summary: 'Add a Pokemon to the authenticated trainer team' })
  @ApiQuery({ name: 'locale', required: false, enum: ['pt-BR', 'en'] })
  @ApiResponse({ status: 201 })
  @ApiResponse({ status: 400 })
  @ApiResponse({ status: 401 })
  @ApiResponse({ status: 404 })
  @ApiResponse({ status: 409 })
  @ApiResponse({ status: 422 })
  addMember(
    @CurrentUser() user: AuthenticatedUserDto,
    @Body() rawBody: unknown,
    @Query('locale') rawLocale?: string,
  ) {
    const parsed = AddTeamMemberSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ZodValidationException(parsed.error);
    }

    return this.teamService.addMember(
      user.id,
      parsed.data.pokemonId,
      resolveSupportedLocale(rawLocale),
    );
  }

  @Delete('members/:pokemonId')
  @ApiOperation({ summary: 'Remove a Pokemon from the authenticated trainer team' })
  @ApiParam({ name: 'pokemonId', example: 25 })
  @ApiQuery({ name: 'locale', required: false, enum: ['pt-BR', 'en'] })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 400 })
  @ApiResponse({ status: 401 })
  @ApiResponse({ status: 404 })
  removeMember(
    @CurrentUser() user: AuthenticatedUserDto,
    @Param('pokemonId') rawPokemonId: string,
    @Query('locale') rawLocale?: string,
  ) {
    const parsed = PokemonIdSchema.safeParse(rawPokemonId);
    if (!parsed.success) {
      throw new ZodValidationException(parsed.error);
    }

    return this.teamService.removeMember(
      user.id,
      parsed.data,
      resolveSupportedLocale(rawLocale),
    );
  }

  @Put('slots')
  @ApiOperation({ summary: 'Reorder authenticated trainer team slots' })
  @ApiQuery({ name: 'locale', required: false, enum: ['pt-BR', 'en'] })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 400 })
  @ApiResponse({ status: 401 })
  reorderSlots(
    @CurrentUser() user: AuthenticatedUserDto,
    @Body() rawBody: unknown,
    @Query('locale') rawLocale?: string,
  ) {
    const parsed = ReorderTeamSlotsSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ZodValidationException(parsed.error);
    }

    return this.teamService.reorderSlots(
      user.id,
      parsed.data.pokemonIds,
      resolveSupportedLocale(rawLocale),
    );
  }

  @Post('merge')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Merge guest localStorage team IDs into authenticated trainer team',
  })
  @ApiQuery({ name: 'locale', required: false, enum: ['pt-BR', 'en'] })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 400 })
  @ApiResponse({ status: 401 })
  mergeGuestTeam(
    @CurrentUser() user: AuthenticatedUserDto,
    @Body() rawBody: unknown,
    @Query('locale') rawLocale?: string,
  ) {
    const parsed = MergeGuestTeamSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ZodValidationException(parsed.error);
    }

    return this.teamService.mergeGuestTeam(
      user.id,
      parsed.data.pokemonIds,
      resolveSupportedLocale(rawLocale),
    );
  }
}
