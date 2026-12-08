import type { AuthenticatedUserDto } from '@mon-dex/shared';
import { z } from 'zod';
import { resolveBrowserApiBaseUrl } from './api-client';

export type AuthErrorCode =
  | 'AUTH_INVALID_CREDENTIALS'
  | 'AUTH_EMAIL_EXISTS'
  | 'AUTH_RATE_LIMITED'
  | 'AUTH_UNAVAILABLE';

export class AuthClientError extends Error {
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode) {
    super(code);
    this.name = 'AuthClientError';
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

const AuthResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string(),
    name: z.string(),
  }),
});

export interface SignInInput {
  email: string;
  password: string;
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

export interface AuthClientPort {
  signInWithEmail(input: SignInInput): Promise<AuthenticatedUserDto>;
  signUpWithEmail(input: SignUpInput): Promise<AuthenticatedUserDto>;
}

function mapFailureCode(status: number, rawBody: unknown): AuthErrorCode {
  if (status === 429) {
    return 'AUTH_RATE_LIMITED';
  }
  if (status === 401 || status === 403) {
    return 'AUTH_INVALID_CREDENTIALS';
  }
  if (status === 409) {
    return 'AUTH_EMAIL_EXISTS';
  }

  if (typeof rawBody === 'object' && rawBody !== null) {
    const record = rawBody as { code?: unknown };
    if (
      typeof record.code === 'string' &&
      record.code.toUpperCase().includes('USER_ALREADY_EXISTS')
    ) {
      return 'AUTH_EMAIL_EXISTS';
    }
  }

  if (status === 422) {
    return 'AUTH_EMAIL_EXISTS';
  }

  return 'AUTH_UNAVAILABLE';
}

export function createAuthClient(
  options: { baseUrl?: string; fetchImpl?: typeof fetch } = {},
): AuthClientPort {
  const baseUrl = (options.baseUrl ?? '').replace(/\/$/, '');
  const fetchFn: typeof fetch =
    options.fetchImpl ?? ((input, init) => fetch(input, init));

  async function postAuth(
    path: string,
    payload: SignInInput | SignUpInput,
  ): Promise<AuthenticatedUserDto> {
    let response: Response;
    try {
      response = await fetchFn(`${baseUrl}${path}`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
    } catch {
      throw new AuthClientError('AUTH_UNAVAILABLE');
    }

    let body: unknown = null;
    try {
      const text = await response.text();
      body = text.length > 0 ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    if (!response.ok) {
      throw new AuthClientError(mapFailureCode(response.status, body));
    }

    const parsed = AuthResponseSchema.safeParse(body);
    if (!parsed.success) {
      throw new AuthClientError('AUTH_UNAVAILABLE');
    }

    return parsed.data.user;
  }

  return {
    signInWithEmail(input: SignInInput): Promise<AuthenticatedUserDto> {
      return postAuth('/api/auth/sign-in/email', input);
    },

    signUpWithEmail(input: SignUpInput): Promise<AuthenticatedUserDto> {
      return postAuth('/api/auth/sign-up/email', input);
    },
  };
}

export const browserAuthClient = createAuthClient({
  baseUrl: resolveBrowserApiBaseUrl(),
});
