import { NextRequest, NextResponse } from 'next/server';
import { resolveServerApiBaseUrl } from './api-client';

const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host',
  'content-length',
]);

export async function proxyToBackend(
  request: NextRequest,
  prefix: '/api/v1' | '/api/auth',
  segments: string[],
): Promise<NextResponse> {
  const baseUrl = resolveServerApiBaseUrl();
  const suffix = segments.map((s) => encodeURIComponent(s)).join('/');
  const upstreamUrl = new URL(
    suffix.length > 0 ? `${prefix}/${suffix}` : prefix,
    baseUrl,
  );
  upstreamUrl.search = request.nextUrl.search;

  const forwardHeaders = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      forwardHeaders.set(key, value);
    }
  });

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const body = hasBody ? await request.arrayBuffer() : undefined;

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(upstreamUrl.toString(), {
      method: request.method,
      headers: forwardHeaders,
      body: body && body.byteLength > 0 ? body : undefined,
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      {
        statusCode: 503,
        code: 'BACKEND_UNAVAILABLE',
        message: 'MonDex API is unreachable',
      },
      { status: 503 },
    );
  }

  const responseHeaders = new Headers();
  upstreamResponse.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower === 'set-cookie' || HOP_BY_HOP_HEADERS.has(lower)) {
      return;
    }
    responseHeaders.set(key, value);
  });

  const setCookies =
    typeof upstreamResponse.headers.getSetCookie === 'function'
      ? upstreamResponse.headers.getSetCookie()
      : [];
  for (const cookie of setCookies) {
    responseHeaders.append('set-cookie', cookie);
  }

  const payload = await upstreamResponse.arrayBuffer();
  return new NextResponse(payload, {
    status: upstreamResponse.status,
    headers: responseHeaders,
  });
}
