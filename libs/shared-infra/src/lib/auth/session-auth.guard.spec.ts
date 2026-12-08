import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { AuthSessionReaderPort } from '@mon-dex/shared';
import { SessionAuthGuard } from './session-auth.guard';

describe('SessionAuthGuard', () => {
  it('throws UnauthorizedException when session is absent', async () => {
    const reader: AuthSessionReaderPort = {
      getSessionFromHeaders: jest.fn().mockResolvedValue(null),
    };
    const guard = new SessionAuthGuard(reader);
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({ headers: {} }),
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('attaches authUser and authSession to request when session is valid', async () => {
    const session = {
      sessionId: 'sess-1',
      user: { id: 'user-1', email: 'ash@pallet.town', name: 'Ash' },
    };
    const reader: AuthSessionReaderPort = {
      getSessionFromHeaders: jest.fn().mockResolvedValue(session),
    };
    const guard = new SessionAuthGuard(reader);
    const req: Record<string, unknown> = {
      headers: { cookie: 'better-auth.session_token=abc' },
    };
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => req,
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(req['authSession']).toEqual(session);
    expect(req['authUser']).toEqual(session.user);
  });
});
