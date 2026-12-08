# STATE

## Decisions

### AD-001
- **Decision**: Use PostgreSQL 16 (via Docker Compose) with Prisma ORM `multiSchema` (`catalog`, `trainer`, `identity` PostgreSQL schemas).
- **Reason**: Enforces physical database state isolation per bounded context (`nestjs-modular-monolith` Principle 8) while staying close to production behavior.
- **Trade-off**: Requires an active local PostgreSQL container during development and E2E runs compared to file-based SQLite.
- **Scope**: `libs/shared-infra`, `libs/catalog`, `libs/trainer`, `libs/identity`, `docker-compose.yml`.
- **Date**: 2026-12-07
- **Status**: active

### AD-002
- **Decision**: Structure bounded contexts as dedicated Nx libraries (`libs/catalog`, `libs/trainer`, `libs/identity`, `libs/shared`, `libs/shared-infra`) exposing REST + Swagger APIs validated via shared Zod schemas (`nestjs-zod`).
- **Reason**: Enforces compile/lint-time module boundaries via `@nx/enforce-module-boundaries` and keeps Zod schemas in `libs/shared` as the single source of truth for NestJS validation, OpenAPI generation, and Next.js client/server types. Splitting pure TS/Zod (`libs/shared`) from Node/NestJS/Prisma (`libs/shared-infra`) prevents Next.js bundles from importing server-only dependencies.
- **Trade-off**: Slightly more initial Nx library configuration than placing modules under `apps/api/src/modules`.
- **Scope**: Entire Nx monorepo (`apps/api`, `apps/web`, `libs/*`).
- **Date**: 2026-12-07
- **Status**: active

### AD-003
- **Decision**: Synchronize Generation 1 (Pokémon #1–#151) initially via an idempotent CLI/Nx target and a key-protected REST endpoint (`POST /api/v1/catalog/sync` with `X-Sync-Key` + rate limit), serving 100% of user reads from PostgreSQL.
- **Reason**: Eliminates runtime dependency on PokéAPI during user navigation, bounds initial setup time (~20s with controlled concurrency), and prevents public DoS/abuse of external sync calls (`security-best-practices`).
- **Trade-off**: Pokémon outside synced ranges (#152+) appear as unsynced nodes in cross-gen evolution chains until their batch is synced.
- **Scope**: `libs/catalog`, `apps/api`.
- **Date**: 2026-12-07
- **Status**: active

### AD-004
- **Decision**: Support dual-mode "Meu Time" (up to 6 unique Pokémon in slots 1–6) using `localStorage` for anonymous visitors and Better Auth (Email + Password, PostgreSQL sessions in `identity` schema) with automatic slot merge on sign-in/sign-up.
- **Reason**: Allows frictionless anonymous usage while enabling multi-device persistence for authenticated users without polluting PostgreSQL with orphan anonymous sessions.
- **Trade-off**: Frontend maintains a lightweight `TeamStorageAdapter` abstraction switching between `localStorage` (guest) and REST API (authenticated) plus a post-auth merge call.
- **Scope**: `libs/identity`, `libs/trainer`, `libs/shared`, `apps/web`.
- **Date**: 2026-12-07
- **Status**: active

### AD-005
- **Decision**: Implement multi-language support (`pt-BR` default and `en`, extensible to new locales) using clean prefix-free URLs (`/`, `/pokemon/[idOrSlug]`), cookie preference (`MONDEX_LOCALE`), and normalized per-locale PostgreSQL translation tables with automatic fallback to `en`.
- **Reason**: Keeps URLs short and allows instant language switching without route changes while storing PokéAPI localized texts cleanly when `pt-BR` entries are missing upstream.
- **Trade-off**: Locale is negotiated via cookie/`?locale=` rather than static URL path segments.
- **Scope**: `libs/catalog`, `libs/shared`, `apps/web`.
- **Date**: 2026-12-07
- **Status**: active

## Handoff

- **Feature**: pokedex-mvp (`.specs/features/pokedex-mvp`)
- **Phase / Task**: Phase 6 complete (T23-T24); running tlc-spec-driven final verification
- **Completed**: T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24
- **In-progress**: Final proof verification & independent audit
- **Next step**: Complete `check_proofs.py pokedex-mvp`, independent Verifier review, and `validate_verification.py pokedex-mvp`.
- **Blockers**: none
- **Uncommitted files**: none
- **Branch**: main
