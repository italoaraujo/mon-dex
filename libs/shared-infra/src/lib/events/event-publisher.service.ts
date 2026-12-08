import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { DomainEvent, EventPublisherPort } from '@mon-dex/shared';

@Injectable()
export class NestEventPublisher implements EventPublisherPort {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  async publish<TPayload>(event: DomainEvent<TPayload>): Promise<void> {
    await this.eventEmitter.emitAsync(event.eventName, event);
  }
}
