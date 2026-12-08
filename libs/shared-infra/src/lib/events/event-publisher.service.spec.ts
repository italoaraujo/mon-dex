import { EventEmitter2 } from '@nestjs/event-emitter';
import type { DomainEvent } from '@mon-dex/shared';
import { NestEventPublisher } from './event-publisher.service';

describe('NestEventPublisher', () => {
  it('dispatches DomainEvent via EventEmitter2.emitAsync', async () => {
    const emitAsync = jest.fn().mockResolvedValue([]);
    const emitter = { emitAsync } as unknown as EventEmitter2;
    const publisher = new NestEventPublisher(emitter);

    const event: DomainEvent<{ pokemonId: number }> = {
      eventName: 'trainer.team.member_added',
      occurredAt: new Date('2026-12-07T00:00:00.000Z'),
      payload: { pokemonId: 25 },
    };

    await publisher.publish(event);

    expect(emitAsync).toHaveBeenCalledTimes(1);
    expect(emitAsync).toHaveBeenCalledWith('trainer.team.member_added', event);
  });
});
