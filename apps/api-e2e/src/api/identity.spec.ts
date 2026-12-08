import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { IdentityModule } from '@mon-dex/identity';
import {
  EventPublisherModule,
  HttpExceptionFilter,
  PrismaModule,
  PrismaService,
} from '@mon-dex/shared-infra';
import request from 'supertest';

function asCookieArray(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.filter((v): v is string => typeof v === 'string');
  if (typeof raw === 'string') return [raw];
  return [];
}

describe('Identity Better Auth (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env['AUTH_SECURE_COOKIES'] = 'false';
    process.env['BETTER_AUTH_URL'] = 'http://127.0.0.1';
    process.env['BETTER_AUTH_SECRET'] =
      'e2e-better-auth-secret-at-least-32-chars-long';

    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule, EventPublisherModule, IdentityModule],
      providers: [
        {
          provide: APP_FILTER,
          useExisting: HttpExceptionFilter,
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();

    prisma = app.get(PrismaService);
    await prisma.identitySession.deleteMany();
    await prisma.identityAccount.deleteMany();
    await prisma.identityVerification.deleteMany();
    await prisma.identityUser.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('Better Auth sign-up and sign-in set HTTP-only session cookie', async () => {
    const email = `ash.${Date.now()}@pallet.town`;
    const password = 'PikachuPassword123!';

    const signUpRes = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .send({ name: 'Ash Ketchum', email, password })
      .expect(200);

    expect(signUpRes.body.user).toMatchObject({
      email,
      name: 'Ash Ketchum',
    });

    const signUpCookies = asCookieArray(signUpRes.headers['set-cookie']);
    expect(signUpCookies.length).toBeGreaterThan(0);
    expect(signUpCookies.some((c) => /HttpOnly/i.test(c))).toBe(true);
    expect(signUpCookies.some((c) => /;\s*Secure\b/i.test(c))).toBe(false);

    const dbUser = await prisma.identityUser.findUnique({ where: { email } });
    expect(dbUser).not.toBeNull();

    const signInRes = await request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .send({ email, password })
      .expect(200);

    const sessionCookies = asCookieArray(signInRes.headers['set-cookie']);
    expect(sessionCookies.some((c) => /HttpOnly/i.test(c))).toBe(true);

    const sessionRes = await request(app.getHttpServer())
      .get('/api/auth/get-session')
      .set('Cookie', sessionCookies)
      .expect(200);

    expect(sessionRes.body.user).toMatchObject({
      email,
      name: 'Ash Ketchum',
    });

    const dbSessions = await prisma.identitySession.count({
      where: { userId: dbUser?.id },
    });
    expect(dbSessions).toBeGreaterThanOrEqual(1);
  });

  it('rejects invalid credentials with 401 and invalidates session on sign-out', async () => {
    const email = `misty.${Date.now()}@cerulean.gym`;
    const password = 'StarmiePassword123!';

    const signUpRes = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .send({ name: 'Misty', email, password })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .send({ email, password: 'WrongPassword!' })
      .expect(401);

    const cookies = asCookieArray(signUpRes.headers['set-cookie']);
    await request(app.getHttpServer())
      .post('/api/auth/sign-out')
      .set('Cookie', cookies)
      .expect(200);

    const afterSignOut = await request(app.getHttpServer())
      .get('/api/auth/get-session')
      .set('Cookie', cookies)
      .expect(200);

    expect(afterSignOut.body).toBeNull();
  });
});
