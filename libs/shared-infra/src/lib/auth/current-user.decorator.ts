import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthenticatedUserDto } from '@mon-dex/shared';
import type { AuthenticatedRequest } from './session-auth.guard';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUserDto => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.authUser) {
      throw new Error('CurrentUser used without SessionAuthGuard');
    }
    return request.authUser;
  },
);
