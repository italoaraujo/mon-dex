import { Global, Module } from '@nestjs/common';
import { AUTH_SESSION_READER } from '@mon-dex/shared';
import { PrismaService } from '@mon-dex/shared-infra';
import { createBetterAuth } from './infrastructure/better-auth.factory';
import { BETTER_AUTH_INSTANCE } from './infrastructure/better-auth.tokens';
import { BetterAuthSessionReader } from './infrastructure/better-auth-session.reader';
import { IdentityAuthController } from './presentation/identity-auth.controller';

@Global()
@Module({
  controllers: [IdentityAuthController],
  providers: [
    {
      provide: BETTER_AUTH_INSTANCE,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => createBetterAuth(prisma),
    },
    BetterAuthSessionReader,
    {
      provide: AUTH_SESSION_READER,
      useExisting: BetterAuthSessionReader,
    },
  ],
  exports: [AUTH_SESSION_READER],
})
export class IdentityModule {}
