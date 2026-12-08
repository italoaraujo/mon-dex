# pokedex-mvp Design

**Spec**: `.specs/features/pokedex-mvp/spec.md`
**Status**: Approved

---

## Architecture Overview

Monorepo Nx estruturado em monólito modular NestJS (`apps/api`) com três Bounded Contexts isolados (`libs/catalog`, `libs/trainer`, `libs/identity`), infraestrutura compartilhada (`libs/shared-infra`), contratos isomórficos Zod/TypeScript (`libs/shared`) e frontend Next.js App Router (`apps/web`). O banco PostgreSQL 16 utiliza `multiSchema` do Prisma (`catalog`, `trainer`, `identity`) sem chaves estrangeiras entre schemas.

```mermaid
flowchart TD
    Web["apps/web (Next.js App Router)"]
    Api["apps/api (NestJS Express Host)"]
    Shared["libs/shared (Pure TS + Zod Contracts)"]
    SharedInfra["libs/shared-infra (Prisma, HttpExceptionFilter, Events)"]
    Catalog["libs/catalog (Bounded Context)"]
    Trainer["libs/trainer (Bounded Context)"]
    Identity["libs/identity (Better Auth)"]
    PG[("PostgreSQL 16 (multiSchema)")]
    PokeAPI["PokéAPI v2 (Sync Only)"]

    Web -->|REST + Cookies| Api
    Web -.->|imports| Shared
    Api --> Catalog
    Api --> Trainer
    Api --> Identity
    Api --> SharedInfra
    Catalog --> Shared
    Catalog --> SharedInfra
    Trainer --> Shared
    Trainer --> SharedInfra
    Identity --> Shared
    Identity --> SharedInfra
    Catalog -->|reads/writes schema: catalog| PG
    Trainer -->|reads/writes schema: trainer| PG
    Identity -->|reads/writes schema: identity| PG
    Catalog -->|sync batch 5-pool + backoff| PokeAPI
```

```mermaid
flowchart LR
    Trigger["CLI (nx run api:sync) ou POST /api/v1/catalog/sync"]
    Guard["SyncApiKeyGuard (timingSafeEqual)"]
    Lock["CatalogSyncService (Single-Flight Lock)"]
    Pool["PokeApiHttpAdapter (Pool 5 + Timeout 10s + Retry)"]
    Tx["PrismaCatalogRepository (Upsert Transacional)"]
    Log["catalog.sync_logs"]

    Trigger --> Guard -->|401 se inválido| Lock
    Lock -->|409 se em execução| Pool
    Pool -->|502 sanitizado se falhar após retries| Tx
    Tx --> Log
```

```mermaid
sequenceDiagram
    participant Guest as Navegador (Visitante)
    participant LS as localStorage (mondex.guestTeam.v1)
    participant Auth as Better Auth (/api/auth/*)
    participant API as TrainerTeamController (/api/v1/trainer/team)
    participant Domain as TrainerTeam Aggregate
    participant DB as PostgreSQL (schema: trainer)

    Guest->>LS: Adiciona Pokémon (#25, #6) nos slots 1..2
    Guest->>Auth: POST /api/auth/sign-up/email (ou sign-in)
    Auth-->>Guest: Set-Cookie (HTTP-only session)
    Guest->>API: POST /api/v1/trainer/team/merge { pokemonIds: [25, 6] }
    API->>Domain: mergeGuestPokemon([25, 6], validCatalogIds)
    Domain-->>API: TeamMergeOutcome (slots <= 6, zero duplicatas)
    API->>DB: Transação única upserting slots 1..N
    API-->>Guest: TeamResponseDto + MergeSummary
    Guest->>LS: Limpa mondex.guestTeam.v1 e exibe badge "Conta Sincronizada"
```

---

## Code Reuse Analysis

### Nx Module Boundary Rules

| Projeto / Lib | Tags Nx | Pode Importar | Proibido Importar |
| --- | --- | --- | --- |
| `apps/web` | `scope:web`, `type:app`, `platform:web` | `scope:shared` | `scope:shared-infra`, `type:domain-lib` |
| `apps/api` | `scope:api`, `type:app`, `platform:node` | `scope:shared`, `scope:shared-infra`, `type:domain-lib` | `scope:web` |
| `libs/catalog` | `scope:catalog`, `type:domain-lib`, `platform:node` | `scope:shared`, `scope:shared-infra` | `scope:trainer`, `scope:identity` |
| `libs/trainer` | `scope:trainer`, `type:domain-lib`, `platform:node` | `scope:shared`, `scope:shared-infra` | `scope:catalog`, `scope:identity` |
| `libs/identity` | `scope:identity`, `type:domain-lib`, `platform:node` | `scope:shared`, `scope:shared-infra` | `scope:catalog`, `scope:trainer` |
| `libs/shared-infra` | `scope:shared-infra`, `type:infra-lib`, `platform:node` | `scope:shared` | `type:domain-lib`, `type:app` |
| `libs/shared` | `scope:shared`, `type:shared-lib`, `platform:isomorphic` | Nenhum projeto interno | Qualquer lib Node/Prisma/Nest |

### Cross-Context Integration Points

| Contrato / Sistema | Localização | Método de Integração |
| --- | --- | --- |
| `CATALOG_POKEMON_READER` | `libs/shared/src/contracts/catalog-reader.contract.ts` | Interface pura + Symbol exportado por `CatalogModule` (único export de leitura) e injetado por `TrainerTeamService` para validar e enriquecer `pokemonId` sem acoplamento direto a `libs/catalog` |
| `EVENT_PUBLISHER` | `libs/shared/src/contracts/event-publisher.contract.ts` | Publicação de Domain Events desacoplada entre módulos (`trainer.team.updated`, `catalog.sync.completed`) |
| Better Auth Session | `libs/identity/src/identity.module.ts` | `@thallesp/nestjs-better-auth` expondo rotas `/api/auth/*` e guard global opt-out (`@AllowAnonymous()` nas rotas públicas de catálogo/health) |

---

## Components

### `libs/shared` (`@mon-dex/shared`)

- **Purpose**: Contratos isomórficos, schemas Zod de requisição/resposta, dicionário de tipos suportados, Value Objects de kernel DDD (`DomainException`, `DomainEvent`) e tipos de locale (`pt-BR`, `en`).
- **Location**: `libs/shared/src/`
- **Interfaces**:
  - `SupportedLocaleSchema`: `z.enum(['pt-BR', 'en'])`
  - `ListPokemonsQuerySchema`, `SyncCatalogRequestSchema`, `TeamMemberMutationSchema`, `ReorderTeamSlotsSchema`, `MergeGuestTeamSchema`
  - `CatalogPokemonReaderPort` (`CATALOG_POKEMON_READER`)
- **Dependencies**: `zod` apenas (zero dependências Node/Nest/Prisma).

### `libs/shared-infra` (`@mon-dex/shared-infra`)

- **Purpose**: Infraestrutura compartilhada backend: `PrismaModule`/`PrismaService`, `HttpExceptionFilter` centralizado com mapeamento de `DomainException` para HTTP status, e `EventPublisherModule`.
- **Location**: `libs/shared-infra/src/`
- **Dependencies**: `@nestjs/common`, `@prisma/client`, `@nestjs/event-emitter`, `@mon-dex/shared`.

### `libs/catalog` (`@mon-dex/catalog`)

- **Purpose**: Bounded context responsável por sincronizar dados da PokéAPI para o schema `catalog` e atender todas as consultas paginadas, busca, filtro por tipo e cadeia evolutiva localmente.
- **Location**: `libs/catalog/src/`
- **Domain Aggregates & VOs**:
  - `CatalogPokemon` (Aggregate Root): `id: number`, `slug: string`, `heightDecimeters`, `weightHectograms`, `sprites: PokemonSprites`, `stats: PokemonBaseStats`, `types: CatalogPokemonTypeSlot[]`, `abilities: CatalogPokemonAbilitySlot[]`, `translations: LocalizedTextMap`, `evolutionChainId: number | null`.
  - `CatalogEvolutionChain` (Entity/Aggregate): árvore recursiva `EvolutionChainNode` com `resolveAvailability(syncedIds: ReadonlySet<number>)` garantindo `isSynced: false` para espécies não sincronizadas.
  - Domain Exceptions: `CatalogPokemonNotFoundError`, `CatalogSyncInProgressError`, `CatalogExternalSyncError`.
- **Application Services**:
  - `CatalogSyncService`: gerencia lock single-flight, orquestra `PokeApiHttpAdapter` (pool de 5 workers, timeout 10s, 3 tentativas com backoff exponencial) e persiste via `PrismaCatalogRepository`.
  - `CatalogQueryService`: executa paginação (`limit <= 60`), busca por nome/número (`#025`, `25`, `pika`), filtro por tipo e hidratação da árvore evolutiva 100% no PostgreSQL.
- **Presentation**:
  - `CatalogController` (`GET /api/v1/pokemons`, `GET /api/v1/pokemons/:idOrSlug`, `GET /api/v1/types`, `POST /api/v1/catalog/sync` com `SyncApiKeyGuard` + `@Throttle`).

### `libs/trainer` (`@mon-dex/trainer`)

- **Purpose**: Bounded context de "Meu Time" do treinador autenticado, protegendo invariantes de domínio de até 6 slots únicos em PostgreSQL (`schema: trainer`).
- **Location**: `libs/trainer/src/`
- **Domain Aggregate Root**:
  - `TrainerTeam`: encapsula `private slots: TrainerTeamSlot[]` com métodos de intenção:
    - `addPokemon(pokemonId: number, now?: Date): void` (lança `TeamFullError` se 6 slots, `DuplicateTeamPokemonError` se já presente)
    - `removePokemon(pokemonId: number): void` (lança `TeamMemberNotFoundError` e compacta posições `1..k`)
    - `reorderSlots(orderedPokemonIds: number[]): void` (valida conjunto exato de membros e renumera `1..k`)
    - `mergeGuestPokemon(guestPokemonIds: number[], validCatalogIds: ReadonlySet<number>, now?: Date): TeamMergeOutcome` (deduplica, ignora IDs inválidos/já presentes e preenche slots livres até 6)
- **Presentation**:
  - `TrainerTeamController` (`GET /api/v1/trainer/team`, `POST /api/v1/trainer/team/members`, `DELETE /api/v1/trainer/team/members/:pokemonId`, `PUT /api/v1/trainer/team/slots`, `POST /api/v1/trainer/team/merge`).

### `libs/identity` (`@mon-dex/identity`)

- **Purpose**: Configuração de autenticação Better Auth (E-mail + Senha) persistida no schema `identity` do PostgreSQL com cookies HTTP-only.
- **Location**: `libs/identity/src/`
- **Interfaces**:
  - `IdentityModule` encapsulando `AuthModule.forRootAsync(...)` via `@thallesp/nestjs-better-auth`.
  - `IdentityUser` e sessões gerenciadas pelo `prismaAdapter(prisma, { provider: 'postgresql' })`.

### `apps/web` (`Next.js App Router`)

- **Purpose**: Interface moderna responsiva em `pt-BR` e `en` sem prefixo de idioma na URL, combinando Server Components para catálogo/detalhes e Client Islands para filtros, "Meu Time" dual-mode e autenticação.
- **Location**: `apps/web/src/`
- **Key Modules**:
  - `i18n/`: leitura de `MONDEX_LOCALE` cookie (default `pt-BR`) e dicionários tipados `pt-BR.json` / `en.json`.
  - `features/team/team-provider.tsx`: adaptador dual-mode (`localStorage` key `mondex.guestTeam.v1` para visitante vs REST `/api/v1/trainer/team` para autenticado) e disparo automático de `/api/v1/trainer/team/merge` após login/cadastro.
  - Compound Components: `PokemonCard`, `EvolutionTree`, `TeamSlotGrid`, `StatsBars` seguindo `react-composition-patterns` e `react-best-practices`.

---

## Data Models (Prisma `multiSchema`)

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["multiSchema"]
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  schemas  = ["catalog", "trainer", "identity"]
}

// --- SCHEMA: catalog ---
model CatalogType {
  id           Int                      @id
  slug         String                   @unique
  translations CatalogTypeTranslation[]
  pokemons     CatalogPokemonType[]
  @@map("types")
  @@schema("catalog")
}

model CatalogTypeTranslation {
  typeId Int
  locale String
  name   String
  type   CatalogType @relation(fields: [typeId], references: [id], onDelete: Cascade)
  @@id([typeId, locale])
  @@map("type_translations")
  @@schema("catalog")
}

model CatalogAbility {
  id           Int                         @id
  slug         String                      @unique
  translations CatalogAbilityTranslation[]
  pokemons     CatalogPokemonAbility[]
  @@map("abilities")
  @@schema("catalog")
}

model CatalogAbilityTranslation {
  abilityId   Int
  locale      String
  name        String
  description String?
  ability     CatalogAbility @relation(fields: [abilityId], references: [id], onDelete: Cascade)
  @@id([abilityId, locale])
  @@map("ability_translations")
  @@schema("catalog")
}

model CatalogEvolutionChain {
  id       Int              @id
  treeJson Json
  pokemons CatalogPokemon[]
  @@map("evolution_chains")
  @@schema("catalog")
}

model CatalogPokemon {
  id               Int                         @id
  slug             String                      @unique
  heightDecimeters Int
  weightHectograms Int
  hp               Int
  attack           Int
  defense          Int
  specialAttack    Int
  specialDefense   Int
  speed            Int
  spriteDefault    String
  spriteArtwork    String
  evolutionChainId Int?
  evolutionChain   CatalogEvolutionChain?      @relation(fields: [evolutionChainId], references: [id])
  translations     CatalogPokemonTranslation[]
  types            CatalogPokemonType[]
  abilities        CatalogPokemonAbility[]
  updatedAt        DateTime                    @updatedAt

  @@index([slug])
  @@map("pokemons")
  @@schema("catalog")
}

model CatalogPokemonTranslation {
  pokemonId  Int
  locale     String
  name       String
  genus      String?
  flavorText String?
  pokemon    CatalogPokemon @relation(fields: [pokemonId], references: [id], onDelete: Cascade)

  @@id([pokemonId, locale])
  @@index([locale, name])
  @@map("pokemon_translations")
  @@schema("catalog")
}

model CatalogPokemonType {
  pokemonId Int
  typeId    Int
  slot      Int
  pokemon   CatalogPokemon @relation(fields: [pokemonId], references: [id], onDelete: Cascade)
  type      CatalogType    @relation(fields: [typeId], references: [id], onDelete: Cascade)
  @@id([pokemonId, typeId])
  @@index([typeId])
  @@map("pokemon_types")
  @@schema("catalog")
}

model CatalogPokemonAbility {
  pokemonId Int
  abilityId Int
  isHidden  Boolean        @default(false)
  slot      Int
  pokemon   CatalogPokemon @relation(fields: [pokemonId], references: [id], onDelete: Cascade)
  ability   CatalogAbility @relation(fields: [abilityId], references: [id], onDelete: Cascade)
  @@id([pokemonId, abilityId])
  @@map("pokemon_abilities")
  @@schema("catalog")
}

model CatalogSyncLog {
  id          String   @id @default(uuid())
  fromId      Int
  toId        Int
  status      String
  syncedCount Int      @default(0)
  errorCode   String?
  startedAt   DateTime @default(now())
  finishedAt  DateTime?
  @@map("sync_logs")
  @@schema("catalog")
}

// --- SCHEMA: trainer (Referência por ID apenas — sem FK cross-schema!) ---
model TrainerTeam {
  id        String            @id @default(uuid())
  userId    String            @unique
  slots     TrainerTeamSlot[]
  createdAt DateTime          @default(now())
  updatedAt DateTime          @updatedAt
  @@map("teams")
  @@schema("trainer")
}

model TrainerTeamSlot {
  id           String      @id @default(uuid())
  teamId       String
  pokemonId    Int
  slotPosition Int
  addedAt      DateTime    @default(now())
  team         TrainerTeam @relation(fields: [teamId], references: [id], onDelete: Cascade)
  @@unique([teamId, slotPosition])
  @@unique([teamId, pokemonId])
  @@map("team_slots")
  @@schema("trainer")
}

// --- SCHEMA: identity (Better Auth) ---
model IdentityUser {
  id            String            @id
  name          String
  email         String            @unique
  emailVerified Boolean           @default(false)
  image         String?
  createdAt     DateTime          @default(now())
  updatedAt     DateTime          @updatedAt
  sessions      IdentitySession[]
  accounts      IdentityAccount[]
  @@map("users")
  @@schema("identity")
}

model IdentitySession {
  id        String       @id
  expiresAt DateTime
  token     String       @unique
  createdAt DateTime     @default(now())
  updatedAt DateTime     @updatedAt
  ipAddress String?
  userAgent String?
  userId    String
  user      IdentityUser @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@map("sessions")
  @@schema("identity")
}

model IdentityAccount {
  id                    String       @id
  accountId             String
  providerId            String
  userId                String
  user                  IdentityUser @relation(fields: [userId], references: [id], onDelete: Cascade)
  accessToken           String?
  refreshToken          String?
  idToken               String?
  accessTokenExpiresAt  DateTime?
  refreshTokenExpiresAt DateTime?
  scope                 String?
  password              String?
  createdAt             DateTime     @default(now())
  updatedAt             DateTime     @updatedAt
  @@map("accounts")
  @@schema("identity")
}

model IdentityVerification {
  id         String   @id
  identifier String
  value      String
  expiresAt  DateTime
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  @@map("verifications")
  @@schema("identity")
}
```

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| `CatalogPokemonNotFoundError` | `HttpExceptionFilter` mapeia para `HTTP 404` com `{ code: 'CATALOG_POKEMON_NOT_FOUND' }` | Tela exibe estado 404 amigável com botão de voltar à Pokédex |
| `CatalogSyncInProgressError` | `HttpExceptionFilter` mapeia para `HTTP 409` (`CATALOG_SYNC_IN_PROGRESS`) | Operador recebe feedback claro sem corromper o lote ativo |
| `CatalogExternalSyncError` (PokéAPI 429/5xx/timeout) | Retry com backoff exponencial (3x); falha preservando registros anteriores e retorna `HTTP 502` sanitizado | Sem exposição de stack trace ou URL interna |
| `TeamFullError` / `DuplicateTeamPokemonError` | `HttpExceptionFilter` mapeia para `HTTP 422` (`TEAM_FULL`) e `HTTP 409` (`TEAM_DUPLICATE_POKEMON`) | UI exibe alerta contextual traduzido (`pt-BR` / `en`) sem quebrar estado |
| Cookie `MONDEX_LOCALE` inválido ou ausente | Middleware/utilitário sanitiza contra lista de locales suportados e cai para `pt-BR` | Nunca lança erro 500 por cookie adulterado |
| `localStorage` corrompido no visitante | `try/catch` + `TeamStorageSchema.safeParse()` redefine para `[]` | Experiência resiliente mesmo com storage alterado manualmente |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| Rate limit / instabilidade da PokéAPI durante carga inicial de 151 Pokémon | `libs/catalog/src/infrastructure/pokeapi/pokeapi-http.adapter.ts` | Falha parcial no seed inicial | Pool limitado a 5 requisições paralelas, timeout de 10s, retry com backoff exponencial e cache em memória de tipos/habilidades/cadeias repetidos no mesmo lote |
| Dados em `pt-BR` ausentes na PokéAPI para diversos Pokémon/habilidades | `libs/catalog/src/domain/aggregates/catalog-pokemon.aggregate.ts` | Campos vazios ao navegar em português | Persistir traduções `en` sempre junto ao lote e aplicar fallback determinístico `requestedLocale -> 'en'` + dicionário local de tipos/stats |
| Conflito entre cookie `Secure` do Better Auth e desenvolvimento HTTP local (`http://localhost:3000`) | `libs/identity/src/auth.config.ts` | Login falha em E2E/dev sem HTTPS | Configurar `useSecureCookies: process.env.NODE_ENV === 'production'` (ou flag `AUTH_SECURE_COOKIES`), mantendo `HttpOnly` e `SameSite=Lax` sempre ativos |
| Nós de evolução cross-generation (#152+ como Pichu, Crobat, Steelix, Espeon) | `libs/catalog/src/domain/aggregates/catalog-evolution-chain.entity.ts` | Links quebrados (404) ao clicar na árvore evolutiva | Enriquecer nós da cadeia evolutiva com flag `isSynced: boolean`; nós fora do catálogo local renderizam badge não clicável |
| Vazamento de `@prisma/client` ou NestJS no bundle client do Next.js | `libs/shared` vs `libs/shared-infra` | Erro de build no `apps/web` | Isolar contratos puros/Zod em `libs/shared` e impor `@nx/enforce-module-boundaries` proibindo `apps/web` de importar `scope:shared-infra` ou libs backend |

---

## Tech Decisions (only non-obvious ones)

| Decision | Choice | Rationale |
| --- | --- | --- |
| HTTP Adapter do NestJS | Express (`@nestjs/platform-express`) | Integração direta e sem adaptações extras para middleware/cookies do `@thallesp/nestjs-better-auth` |
| Validação + Contratos | `nestjs-zod` + `zod` em `libs/shared` | Elimina duplicação entre DTOs `class-validator` no NestJS e schemas Zod no Next.js |
| Prefixo de rotas API | `/api/v1/*` (exceto `/api/auth/*` do Better Auth e `/api/docs`) | Permite versionamento limpo da API REST mantendo padrão padrão do Better Auth |
