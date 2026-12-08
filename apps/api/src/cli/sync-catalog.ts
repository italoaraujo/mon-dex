import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { CatalogModule, CatalogSyncService } from '@mon-dex/catalog';
import { SyncCatalogRequestSchema } from '@mon-dex/shared';
import { AppModule } from '../app/app.module';

function parseArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
}

async function run(): Promise<void> {
  const logger = new Logger('CatalogSyncCLI');
  const parsed = SyncCatalogRequestSchema.parse({
    fromId: parseArg('from') ?? 1,
    toId: parseArg('to') ?? 151,
  });

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'warn', 'error'],
  });

  try {
    const syncService = app
      .select(CatalogModule)
      .get(CatalogSyncService, { strict: true });
    const result = await syncService.syncRange(parsed);
    logger.log(
      `Synced ${result.syncedCount} Pokemon (${result.fromId}..${result.toId})`,
    );
  } finally {
    await app.close();
  }
}

run().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
