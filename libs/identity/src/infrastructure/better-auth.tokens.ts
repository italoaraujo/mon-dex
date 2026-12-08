export const BETTER_AUTH_INSTANCE = Symbol('BETTER_AUTH_INSTANCE');

export interface BetterAuthLike {
  handler(request: Request): Promise<Response>;
  api: {
    getSession(input: { headers: Headers }): Promise<{
      session: { id: string };
      user: { id: string; email: string; name: string };
    } | null>;
  };
}
