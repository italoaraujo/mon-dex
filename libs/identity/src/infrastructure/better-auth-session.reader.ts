import { Inject, Injectable } from '@nestjs/common';
import type {
  AuthSessionReaderPort,
  AuthenticatedSessionDto,
} from '@mon-dex/shared';
import {
  BETTER_AUTH_INSTANCE,
  type BetterAuthLike,
} from './better-auth.tokens';

@Injectable()
export class BetterAuthSessionReader implements AuthSessionReaderPort {
  constructor(
    @Inject(BETTER_AUTH_INSTANCE)
    private readonly auth: BetterAuthLike,
  ) {}

  async getSessionFromHeaders(
    headers: Record<string, string | string[] | undefined>,
  ): Promise<AuthenticatedSessionDto | null> {
    const webHeaders = new Headers();
    for (const [key, value] of Object.entries(headers)) {
      if (value === undefined) continue;
      if (Array.isArray(value)) {
        webHeaders.set(key, value.join('; '));
      } else {
        webHeaders.set(key, value);
      }
    }

    const result = await this.auth.api.getSession({ headers: webHeaders });
    if (!result?.session || !result?.user) {
      return null;
    }

    return {
      sessionId: result.session.id,
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
      },
    };
  }
}
