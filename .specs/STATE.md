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

### AD-006 (active)
- **Decision**: Keep bilingual (`pt-BR`/`en`) and `Light/Dark` switchers accessible via Profile/header controls while matching the mobile capture's exact `MONDEX` header on `/` (`en` matches capture labels verbatim, `pt-BR` translates them).
- **Reason**: User chose "(Recommended) Manter suporte bilíngue (pt-BR/en) existente, usando os textos exatos da imagem no idioma EN e equivalentes em PT-BR" when asked about language and header controls.
- **Trade-off**: Language and theme switchers move out of the main mobile top bar into the Profile/settings area so the top bar matches `home-mobile.jpg`.
- **Scope**: `apps/web`.
- **Date**: 2026-12-08
- **Status**: active

### AD-007 (active)
- **Decision**: Use a responsive layout that matches `home-mobile.jpg` (2-column grid + bottom navigation bar) on mobile viewports and expands to a 3–4 column grid on desktop (`>= 1024px`) within the same dark cybernetic shell.
- **Reason**: User chose "(Recommended) Layout responsivo: fiel ao mobile da imagem (grid 2 colunas + barra inferior) em telas pequenas, expandindo o grid (3-4 colunas) no desktop" when asked about desktop behavior.
- **Trade-off**: Desktop viewports show more cards per row than the 2-column mobile capture.
- **Scope**: `apps/web`.
- **Date**: 2026-12-08
- **Status**: active

### AD-008 (active)
- **Decision**: On `/pokemon/[idOrSlug]`, replace the global `MONDEX` navbar with the dedicated detail header (`< POKÉDEX • #0025`, heart, shiny, `Listen Cry`) while keeping `BottomNav`; compute `2×` type weaknesses from `pokemon.types`; play PokéAPI cry audio with fallback; and show `Coming soon` on the `Moves` tab.
- **Reason**: User selected the recommended options for all three detail-page decisions (header replacement, tab behavior with `Stats` active showing Base Stats + Pokédex Entry + Evolution Chain, and real weakness calculation + PokéAPI cry audio + `BASE EXP` fallback).
- **Trade-off**: `BASE EXP` uses a deterministic fallback (`—` or estimated) and `Moves` shows `Coming soon` until move data is synced to PostgreSQL.
- **Scope**: `apps/web`.
- **Date**: 2026-12-08
- **Status**: active

### AD-009 (active)
- **Decision**: Hide `Navbar` and `BottomNav` on `/auth/*` routes (with the top `MONDEX` logo linking to `/`), open `ComingSoonModal` on `Esqueceu a senha?`, `Trainer Club`, `Google`, and `Apple` actions, and apply the cybernetic gradient-border card style to both `SignInForm` and `SignUpForm`.
- **Reason**: User selected the recommended options for all three auth layout decisions.
- **Trade-off**: Social login and password reset show a localized Coming Soon modal until OAuth/reset providers are configured in Better Auth.
- **Scope**: `apps/web`.
- **Date**: 2026-12-08
- **Status**: active

## Handoff

- **Feature**: pokedex-mvp (`.specs/features/pokedex-mvp`)
- **Phase / Task**: Phase 6 complete (T23-T24); all Verifier findings fixed and verified
- **Completed**: T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24
- **In-progress**: none
- **Next step**: Final `check_proofs.py` and `validate_verification.py --strict` closure for `pokedex-mvp`
- **Blockers**: none
- **Uncommitted files**: none
- **Branch**: main
