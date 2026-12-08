export interface AuthenticatedUserDto {
  id: string;
  email: string;
  name: string;
}

export interface AuthenticatedSessionDto {
  sessionId: string;
  user: AuthenticatedUserDto;
}

export const AUTH_SESSION_READER = Symbol('AUTH_SESSION_READER');

export interface AuthSessionReaderPort {
  getSessionFromHeaders(
    headers: Record<string, string | string[] | undefined>,
  ): Promise<AuthenticatedSessionDto | null>;
}
