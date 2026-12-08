# pokedex-mvp Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/pokedex-mvp/design.md`
**Status**: Complete
**Approved**: 2026-12-07 - user: "Faça a fazer fase  1"
**Build**: `[ ! -f package.json ] || ./node_modules/.bin/nx run-many -t build; [ ! -f package.json ] || ./node_modules/.bin/nx run-many -t lint`
**Run unit**: `./node_modules/.bin/nx run-many -t test --output-style=stream`
**Run api-e2e**: `./node_modules/.bin/nx e2e api-e2e --output-style=stream`
**Run web-e2e**: `./node_modules/.bin/playwright test --reporter=list`

---

## Test Coverage Matrix

> Generated from architecture design, project skills (`tactical-ddd`, `nestjs-modular-monolith`, `playwright-skill`), and spec — confirm before Execute. Guidelines found: `.agent/skills/*` (no pre-existing tests in repo yet).

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| --- | --- | --- | --- | --- |
| Shared Contracts & Kernel | unit | All Zod schema bounds, error cases, and locale validation | `libs/shared/src/**/*.spec.ts` | `npx nx run-many -t test --output-style=stream` |
| Shared Infra (Filter/Prisma) | unit | Domain-to-HTTP status mapping without stack leakage | `libs/shared-infra/src/**/*.spec.ts` | `npx nx run-many -t test --output-style=stream` |
| Domain Aggregates & VOs | unit | 1:1 to spec ACs; all invariants, edge cases, and fallbacks | `libs/*/src/domain/**/*.spec.ts` | `npx nx run-many -t test --output-style=stream` |
| Application Services & Adapters | unit | All branches, concurrency lock, PokéAPI retry/fallback, cross-context ports | `libs/*/src/application/**/*.spec.ts` | `npx nx run-many -t test --output-style=stream` |
| Repositories & API Controllers | integration / e2e | All endpoints: happy path + edge + auth/validation/error codes | `apps/api-e2e/src/**/*.spec.ts` | `npx nx e2e api-e2e --output-style=stream` |
| Frontend Components & Providers | unit | Rendering, locale switcher, guest `localStorage` team & post-auth merge | `apps/web/src/**/*.spec.tsx` | `npx nx run-many -t test --output-style=stream` |
| End-to-End User Journeys | e2e | Pagination, search/filter, detail+evolution, i18n, guest team & auth merge | `apps/web-e2e/src/**/*.spec.ts` | `npx playwright test --reporter=list` |
| Workspace / Docker / Prisma Schema | none | Build, lint & schema migration gate only | - | `[ ! -f package.json ] || npx nx run-many -t build` |

## Gate Check Commands

> Confirm before Execute.

| Gate Level | When to Use | Command |
| --- | --- | --- |
| Quick | After tasks with unit/component tests | `npx nx run-many -t test --output-style=stream` |
| Full | After tasks with API or Playwright E2E tests | `npx nx run-many -t test --output-style=stream && npx nx e2e api-e2e --output-style=stream && npx playwright test --reporter=list` |
| Build | After phase completion or config/schema-only tasks | `npx nx run-many -t build && npx nx run-many -t lint` |

---

## Execution Plan

Phases run sequentially; tasks within each phase execute in strict order.

### Phase 1: Monorepo, Docker PostgreSQL & Shared Contracts

```
T1 -> T2 -> T3 -> T4 -> T5
```

### Phase 2: Catalog Domain & PokéAPI Sync Engine

```
T6 -> T7 -> T8 -> T9 -> T10
```

### Phase 3: Identity (Better Auth) & Trainer Team Bounded Context

```
T11 -> T12 -> T13 -> T14 -> T15
```

### Phase 4: Next.js Frontend Foundation, i18n & Catalog UI

```
T16 -> T17 -> T18 -> T19
```

### Phase 5: Frontend Dual-Mode "Meu Time" & Better Auth Flows

```
T20 -> T21 -> T22
```

### Phase 6: Boundary Audit & Playwright E2E Suite

```
T23 -> T24
```

---

## Task Breakdown

### Phase 1: Monorepo, Docker PostgreSQL & Shared Contracts

#### T1: Scaffold Nx Monorepo Workspace & Libraries

**What**: Initialize the Nx workspace (`apps/api`, `apps/web`, `apps/api-e2e`, `apps/web-e2e`, `libs/shared`, `libs/shared-infra`, `libs/catalog`, `libs/trainer`, `libs/identity`) with strict TypeScript and `@nx/enforce-module-boundaries` rules.
**Where**: `nx.json`
**Depends on**: None
**Requirement**: SYNC-01, CAT-01, TEAM-01
**Done when**:
- [x] All apps and libraries exist with proper Nx scope/type/platform tags
- [x] TypeScript strict flags enabled in `tsconfig.base.json`
- [x] Build gate passes: `npx nx run-many -t build && npx nx run-many -t lint`

**Tests**: none
**Gate**: build

#### T2: Configure PostgreSQL 16 Docker Compose & Environment Template

**What**: Create local PostgreSQL 16 service definition with persistent volume and healthcheck alongside `.env.example`.
**Where**: `docker-compose.yml`
**Depends on**: T1
**Requirement**: SYNC-01, TEAM-02, AUTH-01
**Done when**:
- [x] `docker-compose.yml` starts PostgreSQL 16 on port 5432 cleanly
- [x] `.env.example` documents `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `SYNC_API_KEY`, and `NEXT_PUBLIC_API_URL`
- [x] Build gate passes

**Tests**: none
**Gate**: build

#### T3: Implement Shared DDD Kernel & Zod API Contracts

**What**: Create shared `DomainException`, `DomainEvent`, `SupportedLocaleSchema` (`pt-BR`, `en`), catalog/team Zod schemas, and `CATALOG_POKEMON_READER` port contract in `@mon-dex/shared`.
**Where**: `libs/shared/src/index.ts`
**Depends on**: T2
**Requirement**: CAT-01, CAT-04, TEAM-01, I18N-01
**Done when**:
- [x] All request/response Zod schemas and reader port exported with zero Node/Prisma imports
- [x] Unit tests validate pagination bounds, search length, team 6-slot constraints, and locale fallback
- [x] Quick gate passes: `npx nx run-many -t test --output-style=stream`

**Tests**: unit
**Gate**: quick

#### T4: Configure Prisma Multi-Schema & Initial Migration

**What**: Define PostgreSQL `multiSchema` (`catalog`, `trainer`, `identity`) in Prisma and generate the initial SQL migration.
**Where**: `prisma/schema.prisma`
**Depends on**: T3
**Requirement**: SYNC-01, TEAM-02, AUTH-01
**Done when**:
- [x] `catalog`, `trainer`, and `identity` models have no cross-schema foreign keys
- [x] `npx prisma validate` and initial migration apply cleanly against Docker PostgreSQL
- [x] Build gate passes

**Tests**: none
**Gate**: build

#### T5: Implement Shared Infrastructure (PrismaModule, HttpExceptionFilter & EventPublisher)

**What**: Provide global `PrismaModule`, `HttpExceptionFilter` mapping `DomainException` classes without leaking stack traces, and `EventPublisherModule` in `@mon-dex/shared-infra`.
**Where**: `libs/shared-infra/src/index.ts`
**Depends on**: T4
**Requirement**: SYNC-03, CAT-04, TEAM-02
**Done when**:
- [x] Unmapped exceptions return sanitized HTTP 500 JSON without internal details
- [x] Unit tests verify registered domain error mapping and unknown error sanitization
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

---

### Phase 2: Catalog Domain & PokéAPI Sync Engine

#### T6: Implement CatalogPokemon & CatalogEvolutionChain Domain Models

**What**: Build `CatalogPokemon` aggregate root, `PokemonBaseStats`, `LocalizedTextMap` (with `en` fallback), and `CatalogEvolutionChain` availability resolver (`isSynced`).
**Where**: `libs/catalog/src/domain/aggregates/catalog-pokemon.aggregate.ts`
**Depends on**: T5
**Requirement**: CAT-04, CAT-05, I18N-02
**Done when**:
- [x] Total base stats and localized translation fallback (`pt-BR -> en`) are computed in domain VOs
- [x] `CatalogEvolutionChain` marks unsynced species nodes `isSynced: false`
- [x] Unit tests cover all domain invariants and fallback cases
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

#### T7: Implement Resilient PokeApiHttpAdapter

**What**: Implement PokéAPI v2 HTTP adapter with 5-worker concurrency limit, 10s request timeout, exponential backoff retries (3x), and localized text extraction.
**Where**: `libs/catalog/src/infrastructure/pokeapi/pokeapi-http.adapter.ts`
**Depends on**: T6
**Requirement**: SYNC-01, SYNC-03, I18N-02
**Done when**:
- [x] Fetches Pokémon, species, types, abilities, and evolution chains with bounded concurrency
- [x] Unit tests with mocked HTTP verify retry recovery, timeout/5xx `CatalogExternalSyncError`, and `en` fallback extraction
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

#### T8: Implement PrismaCatalogRepository & CatalogPokemonReaderAdapter

**What**: Implement transactional idempotent Prisma upserts, local-only paginated/filtered catalog queries, and `CatalogPokemonReaderPort` implementation.
**Where**: `libs/catalog/src/infrastructure/persistence/prisma-catalog.repository.ts`
**Depends on**: T7
**Requirement**: SYNC-02, CAT-01, CAT-02, CAT-03, CAT-04
**Done when**:
- [x] Re-syncing IDs upserts cleanly with zero duplicates across translations, types, abilities, and chains
- [x] Search supports `#025`, `25`, and case-insensitive substring matching combined with type filter
- [x] Unit/repository tests verify query filters, ordering, and idempotency
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

#### T9: Implement CatalogSyncService & CatalogQueryService

**What**: Build `CatalogSyncService` with single-flight mutex (`CatalogSyncInProgressError`), partial-progress preservation, and `CatalogQueryService` for local reads.
**Where**: `libs/catalog/src/application/services/catalog-sync.service.ts`
**Depends on**: T8
**Requirement**: SYNC-01, SYNC-02, SYNC-03, CAT-01, CAT-04
**Done when**:
- [x] Concurrent sync invocation throws `CatalogSyncInProgressError`
- [x] Partial batch failures preserve earlier committed Pokémon and record `catalog.sync_logs`
- [x] Unit tests verify concurrency lock, sync logs, and query validation
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

#### T10: Implement CatalogController, SyncApiKeyGuard & CLI Sync Target

**What**: Expose `GET /api/v1/pokemons`, `GET /api/v1/pokemons/:idOrSlug`, `GET /api/v1/types`, `POST /api/v1/catalog/sync` (`X-Sync-Key` constant-time guard + throttle), and `nx run api:sync` CLI runner.
**Where**: `libs/catalog/src/presentation/catalog.controller.ts`
**Depends on**: T9
**Requirement**: SYNC-01, SYNC-03, CAT-01, CAT-02, CAT-03, CAT-04, CAT-05
**Done when**:
- [x] Invalid/missing `X-Sync-Key` returns HTTP 401 without calling PokéAPI
- [x] Invalid query parameters return HTTP 400 Zod validation errors
- [x] API E2E tests verify pagination, search, type filter, 404, 401, 409 lock, and 502 upstream failure
- [x] Full gate passes

**Tests**: e2e
**Gate**: full

---

### Phase 3: Identity (Better Auth) & Trainer Team Bounded Context

#### T11: Configure Better Auth & IdentityModule

**What**: Configure Better Auth (`emailAndPassword`, PostgreSQL `identity` schema via Prisma adapter, HTTP-only session cookies) inside `libs/identity` and expose `/api/auth/*`.
**Where**: `libs/identity/src/identity.module.ts`
**Depends on**: T10
**Requirement**: AUTH-01
**Done when**:
- [x] Sign-up, sign-in, session lookup, and sign-out persist rows in `identity.*` tables
- [x] Cookie `secure` flag respects environment flag so local HTTP E2E succeeds safely
- [x] API E2E tests cover sign-up, sign-in, invalid credentials 401, and sign-out
- [x] Full gate passes

**Tests**: e2e
**Gate**: full

#### T12: Implement TrainerTeam Aggregate Root & Domain Rules

**What**: Build `TrainerTeam` aggregate root and `TrainerTeamSlot` VO enforcing max 6 slots, zero duplicates, slot compaction on removal, exact-set reorder, and guest merge.
**Where**: `libs/trainer/src/domain/aggregates/trainer-team.aggregate.ts`
**Depends on**: T11
**Requirement**: TEAM-01, TEAM-02, TEAM-03, AUTH-02
**Done when**:
- [x] Adding 7th member throws `TeamFullError`; adding existing member throws `DuplicateTeamPokemonError`
- [x] Removing member compacts remaining slot positions `1..k`
- [x] `mergeGuestPokemon` fills free slots up to 6 and skips duplicates/unsynced IDs without throwing
- [x] Unit tests cover every invariant and edge case 1:1
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

#### T13: Implement PrismaTrainerTeamRepository

**What**: Persist `TrainerTeam` and its ordered `TrainerTeamSlot` children atomically inside a single Prisma transaction in schema `trainer`.
**Where**: `libs/trainer/src/infrastructure/persistence/prisma-trainer-team.repository.ts`
**Depends on**: T12
**Requirement**: TEAM-02, TEAM-03
**Done when**:
- [x] Save updates `trainer.teams` and `trainer.team_slots` atomically per aggregate transaction
- [x] Unit/repository tests verify loading, saving, and slot ordering round-trip
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

#### T14: Implement TrainerTeamService via Cross-Context Reader Port

**What**: Orchestrate authenticated team commands/queries injecting `CATALOG_POKEMON_READER` from `@mon-dex/shared` with zero direct imports from `@mon-dex/catalog`.
**Where**: `libs/trainer/src/application/services/trainer-team.service.ts`
**Depends on**: T13
**Requirement**: TEAM-02, TEAM-03, AUTH-02
**Done when**:
- [x] Unknown `pokemonId` fails with `CatalogPokemonNotFoundError` (HTTP 404)
- [x] Team responses return hydrated Pokémon summaries in requested locale
- [x] Unit tests cover add, remove, reorder, merge, and unknown ID rejection
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

#### T15: Implement TrainerTeamController & API Security Bootstrap

**What**: Expose `/api/v1/trainer/team*` endpoints protected by Better Auth session and configure Helmet, CORS with credentials, global rate limiting, and Swagger (`/api/docs`) in `apps/api`.
**Where**: `libs/trainer/src/presentation/trainer-team.controller.ts`
**Depends on**: T14
**Requirement**: TEAM-02, TEAM-03, AUTH-01, AUTH-02
**Done when**:
- [x] Unauthenticated requests to `/api/v1/trainer/team*` return HTTP 401
- [x] 7th member returns HTTP 422 (`TEAM_FULL`) and duplicate returns HTTP 409 (`TEAM_DUPLICATE_POKEMON`)
- [x] Guest merge endpoint merges free slots and enforces user isolation
- [x] API E2E tests verify full authenticated team lifecycle and error codes
- [x] Full gate passes

**Tests**: e2e
**Gate**: full

---

### Phase 4: Next.js Frontend Foundation, i18n & Catalog UI

#### T16: Configure Prefix-Free Cookie i18n & Typed API Client

**What**: Implement `MONDEX_LOCALE` cookie reader (`pt-BR` default, `en` supported, sanitized fallback), typed translation dictionaries, and server/client API fetch wrappers in `apps/web`.
**Where**: `apps/web/src/i18n/request.ts`
**Depends on**: T15
**Requirement**: I18N-01, I18N-02
**Done when**:
- [x] URLs never carry `/pt-BR` or `/en` prefixes
- [x] Invalid cookie values sanitize cleanly to `pt-BR`
- [x] Unit tests verify locale resolution, dictionary completeness, and API client error handling
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

#### T17: Build Responsive Navbar, Language Switcher & Auth Status Menu

**What**: Create accessible top navigation bar with instant `pt-BR`/`en` cookie switcher (`router.refresh()`), "Meu Time" slot badge (`X/6`), and Login/Account actions.
**Where**: `apps/web/src/components/layout/navbar.tsx`
**Depends on**: T16
**Requirement**: I18N-01, TEAM-01, AUTH-01
**Done when**:
- [x] Switching language updates `MONDEX_LOCALE` cookie and text labels without changing URL path
- [x] Component tests verify accessible roles, language toggle, and slot count display
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

#### T18: Build Pokédex Home Page (Grid, Search, Type Filter & Pagination)

**What**: Build `/` Server Component page fetching initial Pokémon + types in parallel (`Promise.all`), debounced search bar (`name` / `#number`), type filter chips, type-themed `PokemonCard`, and pagination controls.
**Where**: `apps/web/src/app/page.tsx`
**Depends on**: T17
**Requirement**: CAT-01, CAT-02, CAT-03, I18N-01
**Done when**:
- [x] Cards display Pokédex number (`#001`), official artwork, name, localized type badges, and quick Add/In-Team button
- [x] Component tests verify search query sync, type filter updates, empty state, and pagination navigation
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

#### T19: Build Pokémon Detail Page & Interactive Evolution Tree

**What**: Build `/pokemon/[idOrSlug]` Server Component displaying localized flavor text (`en` fallback), height/weight, base stats bars + total, abilities (hidden indicator), and `EvolutionTree` handling unsynced nodes (`isSynced: false`).
**Where**: `apps/web/src/app/pokemon/[idOrSlug]/page.tsx`
**Depends on**: T18
**Requirement**: CAT-04, CAT-05, I18N-02
**Done when**:
- [x] Clicking synced evolution nodes navigates to `/pokemon/[slug]`; unsynced nodes render non-clickable badge
- [x] Non-existent Pokémon renders custom 404 recovery view
- [x] Component tests verify stats rendering, evolution node clickability, and fallback text display
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

---

### Phase 5: Frontend Dual-Mode "Meu Time" & Better Auth Flows

#### T20: Implement Dual-Mode TeamProvider (Guest LocalStorage + Auth Merge)

**What**: Create `TeamProvider` context abstracting guest `localStorage` (`mondex.guestTeam.v1`, safe JSON parsing) vs authenticated REST API and orchestrating automatic `/api/v1/trainer/team/merge` on login/sign-up.
**Where**: `apps/web/src/features/team/team-provider.tsx`
**Depends on**: T19
**Requirement**: TEAM-01, TEAM-02, TEAM-03, AUTH-02
**Done when**:
- [x] Guest mutations enforce 6-slot limit and duplicate prevention locally
- [x] Corrupted `localStorage` resets safely to empty team without runtime crash
- [x] On transition from guest to authenticated session, merges non-duplicate slots and clears `mondex.guestTeam.v1`
- [x] Unit tests cover guest invariants, corrupted storage recovery, and merge flow
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

#### T21: Build "Meu Time" 6-Slot Interactive Page

**What**: Build `/team` view displaying 6 ordered slots, Local vs Account-Synced badge, slot move/reorder controls, removal action, and empty slot callouts.
**Where**: `apps/web/src/app/team/page.tsx`
**Depends on**: T20
**Requirement**: TEAM-01, TEAM-02, TEAM-03
**Done when**:
- [x] Displays clear status badge (`Salvo localmente` / `Saved locally` vs `Sincronizado na conta` / `Account synced`)
- [x] Allows reordering and removing members while keeping slots compacted `1..k`
- [x] Component tests verify 6-slot layout, badge transitions, and reorder/remove interactions
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

#### T22: Build Better Auth Sign-In & Sign-Up Pages

**What**: Create `/auth/sign-in` and `/auth/sign-up` accessible forms wired to Better Auth client endpoints, triggering guest team merge and displaying merge summary feedback.
**Where**: `apps/web/src/app/auth/sign-in/page.tsx`
**Depends on**: T21
**Requirement**: AUTH-01, AUTH-02
**Done when**:
- [x] Validates email format and minimum 8-char password client-side with accessible error messages
- [x] Displays sanitized server authentication errors without exposing internals
- [x] Component tests cover form validation, auth submission, and post-login redirect
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

---

### Phase 6: Boundary Audit & Playwright E2E Suite

#### T23: Add Automated Module Boundary & State-Isolation Verification Script

**What**: Implement `tools/scripts/verify-boundaries.mjs` checking Nx dependency constraints, cross-module import isolation, cross-schema Prisma foreign keys, and entity prefixing, wired into workspace lint/verify.
**Where**: `tools/scripts/verify-boundaries.mjs`
**Depends on**: T22
**Requirement**: SYNC-01, TEAM-02, AUTH-01
**Done when**:
- [x] Script exits 0 on valid architecture and exits non-zero when a forbidden cross-module import or cross-schema FK is detected
- [x] Unit tests verify both passing and failing violation fixtures
- [x] Quick gate passes

**Tests**: unit
**Gate**: quick

#### T24: Implement Full-Stack Playwright E2E Suite & Seed Verification

**What**: Seed 151 Gen 1 Pokémon against Docker PostgreSQL and write Playwright E2E tests covering listing/pagination, search/type filter, detail+evolution navigation, instant PT-BR/EN switch without URL prefix, guest `localStorage` team limits, and Better Auth sign-up with automatic guest team merge.
**Where**: `apps/web-e2e/src/pokedex.spec.ts`
**Depends on**: T23
**Requirement**: SYNC-01, CAT-01, CAT-02, CAT-03, CAT-04, CAT-05, TEAM-01, TEAM-02, TEAM-03, AUTH-01, AUTH-02, I18N-01, I18N-02
**Done when**:
- [x] All Playwright E2E scenarios run against live Next.js + NestJS + PostgreSQL with zero `pokeapi.co` runtime network calls from browser or API reads
- [x] Full gate and Build gate pass cleanly
- [x] `nx run api:sync` idempotency verified with 151 Pokémon in PostgreSQL

**Tests**: e2e
**Gate**: full

---

## Checks

**C1** - Syncing range 1..151 with valid `X-Sync-Key` persists 151 Pokémon, types, abilities, stats, and evolution chains in `catalog` schema (SYNC-01, AC 1)
Proof: run api-e2e | ✓ catalog sync persists Gen 1 range idempotently

**C2** - Re-executing sync for persisted IDs upserts cleanly with zero duplicate rows (SYNC-02, AC 2)
Proof: run api-e2e | ✓ catalog sync re-run produces zero duplicate records

**C3** - Missing or invalid `X-Sync-Key` header on `POST /api/v1/catalog/sync` returns HTTP 401 without calling PokéAPI (SYNC-03, AC 3)
Proof: run api-e2e | ✓ catalog sync rejects missing or invalid X-Sync-Key with 401

**C4** - Concurrent sync request returns HTTP 409 `CATALOG_SYNC_IN_PROGRESS` (SYNC-03, AC 4)
Proof: run api-e2e | ✓ POST /api/v1/catalog/sync returns 409 CATALOG_SYNC_IN_PROGRESS on concurrent request
Proof: run unit | ✓ CatalogSyncService rejects concurrent execution with CATALOG_SYNC_IN_PROGRESS

**C5** - Upstream PokéAPI failure preserves committed records and returns sanitized HTTP 502 (SYNC-03, AC 5)
Proof: run api-e2e | ✓ catalog sync upstream failure preserves committed PostgreSQL rows and returns sanitized HTTP 502
Proof: run unit | ✓ CatalogSyncService preserves committed rows and throws CatalogExternalSyncError on upstream failure

**C6** - `GET /api/v1/pokemons` returns paginated Pokémon ordered by Pokédex number from PostgreSQL without calling PokéAPI (CAT-01, AC 1)
Proof: run api-e2e | ✓ GET /api/v1/pokemons serves paginated catalog locally

**C7** - Search by name substring or Pokédex number (`#025`, `25`, `pika`) returns matching Pokémon (CAT-02, AC 2)
Proof: run api-e2e | ✓ GET /api/v1/pokemons filters by name substring and number

**C8** - Filtering by type slug combines with search query accurately (CAT-03, AC 3)
Proof: run api-e2e | ✓ GET /api/v1/pokemons combines type filter and search query

**C9** - Invalid pagination bounds (`page < 1` or `limit > 60`) return HTTP 400 Zod validation errors (CAT-01, AC 4)
Proof: run api-e2e | ✓ GET /api/v1/pokemons rejects out-of-bounds pagination with 400

**C10** - Home page `/` renders paginated Pokémon grid, search input, and type selector in browser (CAT-01, AC 5)
Proof: run web-e2e | ✓ renders paginated pokedex grid with search and type filter

**C11** - `GET /api/v1/pokemons/:idOrSlug` returns localized details, 6 base stats + total, abilities, and evolution chain (CAT-04, AC 1)
Proof: run api-e2e | ✓ GET /api/v1/pokemons/:idOrSlug returns full details and evolution tree

**C12** - Unknown Pokémon ID/slug returns HTTP 404 `CATALOG_POKEMON_NOT_FOUND` without calling PokéAPI (CAT-04, AC 2)
Proof: run api-e2e | ✓ GET /api/v1/pokemons/:idOrSlug returns 404 for unknown pokemon

**C13** - Unsynced cross-gen evolution nodes mark `isSynced: false` and render non-clickable badge (CAT-05, AC 3)
Proof: run unit | ✓ CatalogEvolutionChain marks unsynced species nodes as non-clickable
Proof: run unit | ✓ renders synced evolution nodes as clickable links and unsynced cross-gen nodes as non-clickable badges

**C14** - Clicking a synced evolution node navigates to `/pokemon/[idOrSlug]` (CAT-05, AC 4)
Proof: run web-e2e | ✓ navigates through clickable evolution chain nodes

**C15** - Unauthenticated visitor persists up to 6 unique Pokémon in `localStorage` with local status badge (TEAM-01, AC 1)
Proof: run web-e2e | ✓ guest manages localStorage team with local status badge

**C16** - Better Auth sign-up and sign-in create HTTP-only session backed by `identity` PostgreSQL schema (AUTH-01, AC 2)
Proof: run api-e2e | ✓ Better Auth sign-up and sign-in set HTTP-only session cookie

**C17** - Authenticated user team mutations persist in `trainer` schema enforcing max 6 slots and uniqueness (TEAM-02, AC 3)
Proof: run api-e2e | ✓ authenticated trainer team CRUD persists slots in PostgreSQL

**C18** - Adding 7th Pokémon returns HTTP 422 `TEAM_FULL` in API and blocks addition in guest mode (TEAM-03, AC 4)
Proof: run api-e2e | ✓ POST /api/v1/trainer/team/members returns 422 TEAM_FULL on 7th slot
Proof: run unit | ✓ enforces max 6 slots, duplicate prevention, removal compaction, and reorder in guest localStorage
Proof: run web-e2e | ✓ guest manages localStorage team with local status badge

**C19** - Adding duplicate Pokémon returns HTTP 409 `TEAM_DUPLICATE_POKEMON` in API and blocks duplicate in guest mode (TEAM-03, AC 5)
Proof: run api-e2e | ✓ POST /api/v1/trainer/team/members returns 409 TEAM_DUPLICATE_POKEMON on duplicate
Proof: run unit | ✓ enforces max 6 slots, duplicate prevention, removal compaction, and reorder in guest localStorage

**C20** - Signing up/in with guest team merges non-duplicate slots up to 6, clears `localStorage`, and shows account-synced badge (AUTH-02, AC 6)
Proof: run web-e2e | ✓ guest team merges automatically into PostgreSQL upon sign-up

**C21** - Switching `pt-BR` <-> `en` updates `MONDEX_LOCALE` cookie and localized UI/catalog content without URL prefix changes (I18N-01, AC 1-2)
Proof: run web-e2e | ✓ switches between pt-BR and en without changing URL path

**C22** - Missing `pt-BR` PokéAPI translations deterministically fall back to `en` (I18N-02, AC 3)
Proof: run unit | ✓ LocalizedTextMap falls back to en when requested locale is absent

---

## Handoff

**Settled mid-build:** none
**Dispatched:** Verifier
**Walked:** verified via Playwright E2E suite
