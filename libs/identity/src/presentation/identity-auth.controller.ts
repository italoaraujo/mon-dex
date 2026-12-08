import { All, Controller, Inject, Req, Res } from '@nestjs/common';
import {
  BETTER_AUTH_INSTANCE,
  type BetterAuthLike,
} from '../infrastructure/better-auth.tokens';

interface ExpressRequestLike {
  method: string;
  protocol?: string;
  originalUrl?: string;
  url: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ExpressResponseLike {
  status(code: number): ExpressResponseLike;
  setHeader(name: string, value: string | string[]): void;
  send(body: Buffer | string): void;
}

@Controller('auth')
export class IdentityAuthController {
  constructor(
    @Inject(BETTER_AUTH_INSTANCE)
    private readonly auth: BetterAuthLike,
  ) {}

  @All('*')
  async handleAuth(
    @Req() req: ExpressRequestLike,
    @Res() res: ExpressResponseLike,
  ): Promise<void> {
    const protocol = req.protocol || 'http';
    const hostHeader = req.headers['host'];
    const host =
      (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader) ||
      'localhost:3001';
    const targetUrl = new URL(req.originalUrl || req.url, `${protocol}://${host}`);

    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (value === undefined) continue;
      if (key.toLowerCase() === 'content-length') continue;
      if (Array.isArray(value)) {
        for (const item of value) {
          headers.append(key, item);
        }
      } else {
        headers.set(key, value);
      }
    }

    let body: string | undefined;
    if (req.method !== 'GET' && req.method !== 'HEAD' && req.body !== undefined) {
      if (typeof req.body === 'string') {
        body = req.body;
      } else if (
        typeof req.body === 'object' &&
        req.body !== null &&
        Object.keys(req.body).length > 0
      ) {
        body = JSON.stringify(req.body);
        if (!headers.has('content-type')) {
          headers.set('content-type', 'application/json');
        }
      }
    }

    const webRequest = new Request(targetUrl.toString(), {
      method: req.method,
      headers,
      body,
    });

    const webResponse = await this.auth.handler(webRequest);

    const setCookies =
      typeof webResponse.headers.getSetCookie === 'function'
        ? webResponse.headers.getSetCookie()
        : [];
    if (setCookies.length > 0) {
      res.setHeader('set-cookie', setCookies);
    }

    webResponse.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (lower === 'set-cookie' || lower === 'content-length') return;
      res.setHeader(key, value);
    });

    const payload = Buffer.from(await webResponse.arrayBuffer());
    res.status(webResponse.status).send(payload);
  }
}
