import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { CatalogModule } from '@mon-dex/catalog';
import { IdentityModule } from '@mon-dex/identity';
import {
  EventPublisherModule,
  HttpExceptionFilter,
  PrismaModule,
} from '@mon-dex/shared-infra';
import { TrainerModule } from '@mon-dex/trainer';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    PrismaModule,
    EventPublisherModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    IdentityModule,
    CatalogModule,
    TrainerModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_FILTER,
      useExisting: HttpExceptionFilter,
    },
  ],
})
export class AppModule {}
