export abstract class DomainException extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = this.constructor.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export interface DomainEvent<TPayload = Record<string, unknown>> {
  readonly eventName: string;
  readonly occurredAt: Date;
  readonly payload: TPayload;
}
