import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  AUTH_SESSION_READER,
  type AuthSessionReaderPort,
  type AuthenticatedSessionDto,
  type AuthenticatedUserDto,
} from '@mon-dex/shared';

export interface AuthenticatedRequest {
  headers?: Record<string, string | string[] | undefined>;
  authSession?: AuthenticatedSessionDto;
  authUser?: AuthenticatedUserDto;
}

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    @Inject(AUTH_SESSION_READER)
    private readonly sessionReader: AuthSessionReaderPort,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const session = await this.sessionReader.getSessionFromHeaders(
      request.headers ?? {},
    );
    if (!session) {
      throw new UnauthorizedException('Authentication required');
    }

    request.authSession = session;
    request.authUser = session.user;
    return true;
  }
}
