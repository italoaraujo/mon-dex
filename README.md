# MonDex

Monorepo Nx em TypeScript para uma Pokédex completa com sincronização idempotente da PokéAPI para PostgreSQL local (`catalog`), gerenciamento de "Meu Time" (`trainer`, até 6 Pokémon em slots `1..6`) e autenticação com Better Auth (`identity`).

## Arquitetura

- `apps/api`: API NestJS (modular monolith) e CLI de sincronização (`apps/api/src/cli/sync-catalog.ts`).
- `apps/web`: Frontend Next.js App Router com i18n via cookie `MONDEX_LOCALE` (`pt-BR` e `en`) sem prefixo de idioma na URL.
- `libs/shared`: Contratos puros, schemas Zod e tipos compartilhados.
- `libs/shared-infra`: Prisma (`multiSchema`), `HttpExceptionFilter`, `SessionAuthGuard` e barramento de eventos.
- `libs/catalog`, `libs/trainer`, `libs/identity`: Bounded contexts isolados via contratos em `@mon-dex/shared`.

## Comandos principais

```bash
# Subir PostgreSQL local e aplicar migrations
docker compose up -d
npx prisma migrate deploy

# Sincronizar 1ª geração (1..151) de forma idempotente
./node_modules/.bin/nx run api:sync -- --from=1 --to=151

# Auditoria de fronteiras, lint, build e testes
npm run verify:boundaries
npm run lint
npm run build
npm test
./node_modules/.bin/nx e2e api-e2e --output-style=stream
./node_modules/.bin/playwright test --reporter=list
```
