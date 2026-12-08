import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import type { PrismaService } from '@mon-dex/shared-infra';

export function createBetterAuth(prisma: PrismaService) {
  const useSecureCookies =
    process.env['AUTH_SECURE_COOKIES'] !== undefined
      ? process.env['AUTH_SECURE_COOKIES'] === 'true'
      : process.env['NODE_ENV'] === 'production';

  const trustedOrigins = (
    process.env['CORS_ORIGINS'] ??
    'http://localhost:3000,http://localhost:3001,http://127.0.0.1:3000,http://127.0.0.1:3001'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return betterAuth({
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    baseURL: process.env['BETTER_AUTH_URL'] ?? 'http://localhost:3001',
    basePath: '/api/auth',
    secret:
      process.env['BETTER_AUTH_SECRET'] ??
      'mondex-local-dev-secret-key-at-least-32-chars',
    trustedOrigins,
    user: {
      modelName: 'identityUser',
    },
    session: {
      modelName: 'identitySession',
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    account: {
      modelName: 'identityAccount',
    },
    verification: {
      modelName: 'identityVerification',
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    advanced: {
      useSecureCookies,
    },
  });
}

export type BetterAuthInstance = ReturnType<typeof createBetterAuth>;
