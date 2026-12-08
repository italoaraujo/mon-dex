import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';

export function resolveAllowedCorsOrigins(): string[] {
  const raw =
    process.env['CORS_ORIGIN'] ??
    process.env['WEB_ORIGIN'] ??
    'http://localhost:3000';
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

export function configureApiApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.use(helmet());
  app.enableCors({
    origin: resolveAllowedCorsOrigins(),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Sync-Key'],
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('MonDex API')
    .setDescription('MonDex Pokédex Modular Monolith API')
    .setVersion('1.0')
    .addCookieAuth('better-auth.session_token')
    .addApiKey({ type: 'apiKey', name: 'X-Sync-Key', in: 'header' }, 'sync-key')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);
}
