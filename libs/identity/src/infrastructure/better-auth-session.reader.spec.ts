import type { BetterAuthLike } from './better-auth.tokens';
import { BetterAuthSessionReader } from './better-auth-session.reader';

describe('BetterAuthSessionReader', () => {
  it('returns null when Better Auth finds no active session', async () => {
    const auth = {
      api: {
        getSession: jest.fn().mockResolvedValue(null),
      },
    } as unknown as BetterAuthLike;

    const reader = new BetterAuthSessionReader(auth);
    const result = await reader.getSessionFromHeaders({});
    expect(result).toBeNull();
  });

  it('maps Better Auth session and forwards cookie headers cleanly', async () => {
    const getSession = jest.fn().mockResolvedValue({
      session: { id: 'session-123' },
      user: { id: 'user-123', email: 'misty@cerulean.gym', name: 'Misty' },
    });
    const auth = { api: { getSession } } as unknown as BetterAuthLike;

    const reader = new BetterAuthSessionReader(auth);
    const result = await reader.getSessionFromHeaders({
      cookie: ['better-auth.session_token=tok123'],
    });

    expect(result).toEqual({
      sessionId: 'session-123',
      user: {
        id: 'user-123',
        email: 'misty@cerulean.gym',
        name: 'Misty',
      },
    });
    const passedHeaders = getSession.mock.calls[0]?.[0]?.headers as Headers;
    expect(passedHeaders.get('cookie')).toBe('better-auth.session_token=tok123');
  });
});
