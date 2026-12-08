import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';

interface RequestWithHeaders {
  headers?: Record<string, string | string[] | undefined>;
}

@Injectable()
export class SyncApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithHeaders>();
    const rawHeader = request.headers?.['x-sync-key'];
    const providedKey = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
    const expectedKey = process.env['SYNC_API_KEY'];

    if (!providedKey || !expectedKey) {
      throw new UnauthorizedException('Invalid or missing X-Sync-Key');
    }

    const providedBuffer = Buffer.from(providedKey, 'utf8');
    const expectedBuffer = Buffer.from(expectedKey, 'utf8');

    if (
      providedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(providedBuffer, expectedBuffer)
    ) {
      throw new UnauthorizedException('Invalid or missing X-Sync-Key');
    }

    return true;
  }
}
