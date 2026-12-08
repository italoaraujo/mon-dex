import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { DomainException } from '@mon-dex/shared';
import { ZodValidationException } from 'nestjs-zod';
import { z } from 'zod';
import { HttpExceptionFilter } from './http-exception.filter';

class MockDomainConflictError extends DomainException {
  constructor(id: number) {
    super('MOCK_CONFLICT', `Pokemon ${id} already exists`);
  }
}

function createMockHost(url = '/api/v1/test') {
  const sendMock = jest.fn();
  const statusMock = jest.fn().mockReturnValue({
    json: sendMock,
    send: sendMock,
  });

  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status: statusMock }),
      getRequest: () => ({ url }),
    }),
  } as unknown as ArgumentsHost;

  return { host, statusMock, sendMock };
}

describe('HttpExceptionFilter', () => {
  it('maps registered DomainException to its HTTP status and code', () => {
    const filter = new HttpExceptionFilter();
    filter.registerError(MockDomainConflictError, HttpStatus.CONFLICT);
    const { host, statusMock, sendMock } = createMockHost('/api/v1/trainer/team');

    filter.catch(new MockDomainConflictError(25), host);

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: HttpStatus.CONFLICT,
        code: 'MOCK_CONFLICT',
        message: 'Pokemon 25 already exists',
        path: '/api/v1/trainer/team',
        timestamp: expect.any(String),
      }),
    );
  });

  it('maps ZodValidationException to HTTP 400 with structured validation issues', () => {
    const filter = new HttpExceptionFilter();
    const { host, statusMock, sendMock } = createMockHost('/api/v1/pokemons');
    const result = z.object({ page: z.number().min(1) }).safeParse({ page: 0 });
    if (result.success) {
      throw new Error('Expected validation failure');
    }

    filter.catch(new ZodValidationException(result.error), host);

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: HttpStatus.BAD_REQUEST,
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        issues: expect.arrayContaining([
          expect.objectContaining({ path: ['page'] }),
        ]),
        path: '/api/v1/pokemons',
      }),
    );
  });

  it('preserves standard NestJS HttpException status and message', () => {
    const filter = new HttpExceptionFilter();
    const { host, statusMock, sendMock } = createMockHost('/api/v1/catalog/sync');

    filter.catch(new HttpException('Invalid sync key', HttpStatus.UNAUTHORIZED), host);

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.UNAUTHORIZED);
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: HttpStatus.UNAUTHORIZED,
        message: 'Invalid sync key',
        path: '/api/v1/catalog/sync',
      }),
    );
  });

  it('sanitizes unexpected errors to HTTP 500 without leaking credentials or stack traces', () => {
    const filter = new HttpExceptionFilter();
    const { host, statusMock, sendMock } = createMockHost('/api/v1/pokemons');

    filter.catch(
      new Error('FATAL: password authentication failed for user "mondex" at 127.0.0.1:5432'),
      host,
    );

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    const payload = sendMock.mock.calls[0]?.[0] as Record<string, unknown>;
    const serialized = JSON.stringify(payload);
    expect(payload).toEqual(
      expect.objectContaining({
        statusCode: 500,
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
        path: '/api/v1/pokemons',
      }),
    );
    expect(serialized).not.toContain('mondex');
    expect(serialized).not.toContain('password');
    expect(serialized).not.toContain('5432');
    expect(serialized).not.toContain('Error:');
  });
});
