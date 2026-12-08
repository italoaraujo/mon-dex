import { Global, Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { EVENT_PUBLISHER } from '@mon-dex/shared';
import { NestEventPublisher } from './event-publisher.service';

@Global()
@Module({
  imports: [EventEmitterModule.forRoot()],
  providers: [
    NestEventPublisher,
    {
      provide: EVENT_PUBLISHER,
      useExisting: NestEventPublisher,
    },
  ],
  exports: [EVENT_PUBLISHER],
})
export class EventPublisherModule {}
