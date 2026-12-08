import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  ListPokemonsQuerySchema,
  SyncCatalogRequestSchema,
  resolveSupportedLocale,
} from '@mon-dex/shared';
import { ZodValidationException } from 'nestjs-zod';
import { CatalogQueryService } from '../application/services/catalog-query.service';
import { CatalogSyncService } from '../application/services/catalog-sync.service';
import { SyncApiKeyGuard } from './guards/sync-api-key.guard';

@ApiTags('catalog')
@Controller('v1')
export class CatalogController {
  constructor(
    private readonly queryService: CatalogQueryService,
    private readonly syncService: CatalogSyncService,
  ) {}

  @Get('pokemons')
  @ApiOperation({ summary: 'List paginated Pokemon from local PostgreSQL' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'search', required: false, example: 'pika' })
  @ApiQuery({ name: 'type', required: false, example: 'electric' })
  @ApiQuery({ name: 'locale', required: false, enum: ['pt-BR', 'en'] })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 400 })
  listPokemons(@Query() rawQuery: Record<string, unknown>) {
    const parsed = ListPokemonsQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new ZodValidationException(parsed.error);
    }
    return this.queryService.list(parsed.data);
  }

  @Get('pokemons/:idOrSlug')
  @ApiOperation({ summary: 'Get Pokemon details and evolution chain from PostgreSQL' })
  @ApiParam({ name: 'idOrSlug', example: '25' })
  @ApiQuery({ name: 'locale', required: false, enum: ['pt-BR', 'en'] })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404 })
  getPokemonDetail(
    @Param('idOrSlug') idOrSlug: string,
    @Query('locale') rawLocale?: string,
  ) {
    const locale = resolveSupportedLocale(rawLocale);
    return this.queryService.getByIdOrSlug(idOrSlug, locale);
  }

  @Get('types')
  @ApiOperation({ summary: 'List all synced Pokemon types in requested locale' })
  @ApiQuery({ name: 'locale', required: false, enum: ['pt-BR', 'en'] })
  @ApiResponse({ status: 200 })
  listTypes(@Query('locale') rawLocale?: string) {
    const locale = resolveSupportedLocale(rawLocale);
    return this.queryService.listTypes(locale);
  }

  @Post('catalog/sync')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SyncApiKeyGuard)
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @ApiOperation({ summary: 'Synchronize Pokemon range from PokeAPI to PostgreSQL' })
  @ApiHeader({ name: 'X-Sync-Key', required: true })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 401 })
  @ApiResponse({ status: 409 })
  @ApiResponse({ status: 502 })
  syncCatalog(@Body() rawBody: Record<string, unknown>) {
    const parsed = SyncCatalogRequestSchema.safeParse(rawBody ?? {});
    if (!parsed.success) {
      throw new ZodValidationException(parsed.error);
    }
    return this.syncService.syncRange(parsed.data);
  }
}
