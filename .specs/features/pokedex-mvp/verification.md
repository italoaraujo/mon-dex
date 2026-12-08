# pokedex-mvp verification

**Verdict**: PASS
**Proofs**: `proofs.md` at 31a507a
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `apps/api-e2e/src/api/catalog.spec.ts` `catalog sync persists Gen 1 range idempotently` | yes (closed in 31a507a) |
| C2 | `apps/api-e2e/src/api/catalog.spec.ts` `catalog sync re-run produces zero duplicate records` | yes |
| C3 | `apps/api-e2e/src/api/catalog.spec.ts` `catalog sync rejects missing or invalid X-Sync-Key with 401` | yes |
| C4 | `apps/api-e2e/src/api/catalog.spec.ts` `POST /api/v1/catalog/sync returns 409 CATALOG_SYNC_IN_PROGRESS on concurrent request`; `libs/catalog/src/application/services/catalog-sync.service.spec.ts` `CatalogSyncService rejects concurrent execution with CATALOG_SYNC_IN_PROGRESS` | yes (closed in 31a507a) |
| C5 | `apps/api-e2e/src/api/catalog.spec.ts` `catalog sync upstream failure preserves committed PostgreSQL rows and returns sanitized HTTP 502`; `libs/catalog/src/application/services/catalog-sync.service.spec.ts` `CatalogSyncService preserves committed rows and throws CatalogExternalSyncError on upstream failure` | yes (closed in 31a507a) |
| C6 | `apps/api-e2e/src/api/catalog.spec.ts` `GET /api/v1/pokemons serves paginated catalog locally` | yes |
| C7 | `apps/api-e2e/src/api/catalog.spec.ts` `GET /api/v1/pokemons filters by name substring and number` | yes |
| C8 | `apps/api-e2e/src/api/catalog.spec.ts` `GET /api/v1/pokemons combines type filter and search query` | yes |
| C9 | `apps/api-e2e/src/api/catalog.spec.ts` `GET /api/v1/pokemons rejects out-of-bounds pagination with 400` | yes (closed in 31a507a) |
| C10 | `apps/web-e2e/src/pokedex.spec.ts` `renders paginated pokedex grid with search and type filter` | yes |
| C11 | `apps/api-e2e/src/api/catalog.spec.ts` `GET /api/v1/pokemons/:idOrSlug returns full details and evolution tree` | yes (closed in 31a507a) |
| C12 | `apps/api-e2e/src/api/catalog.spec.ts` `GET /api/v1/pokemons/:idOrSlug returns 404 for unknown pokemon` | yes |
| C13 | `libs/catalog/src/domain/aggregates/catalog-pokemon.aggregate.spec.ts` `CatalogEvolutionChain marks unsynced species nodes as non-clickable`; `apps/web/specs/pokemon-detail-view.spec.tsx` `renders synced evolution nodes as clickable links and unsynced cross-gen nodes as non-clickable badges` | yes (closed in 31a507a) |
| C14 | `apps/web-e2e/src/pokedex.spec.ts` `navigates through clickable evolution chain nodes` | yes |
| C15 | `apps/web-e2e/src/pokedex.spec.ts` `guest manages localStorage team with local status badge` | yes |
| C16 | `apps/api-e2e/src/api/identity.spec.ts` `Better Auth sign-up and sign-in set HTTP-only session cookie` | yes |
| C17 | `apps/api-e2e/src/api/trainer-team.spec.ts` `authenticated trainer team CRUD persists slots in PostgreSQL` | yes |
| C18 | `apps/api-e2e/src/api/trainer-team.spec.ts` `POST /api/v1/trainer/team/members returns 422 TEAM_FULL on 7th slot`; `apps/web/specs/team-provider.spec.tsx` `enforces max 6 slots, duplicate prevention, removal compaction, and reorder in guest localStorage`; `apps/web-e2e/src/pokedex.spec.ts` `guest manages localStorage team with local status badge` | yes (closed in 31a507a) |
| C19 | `apps/api-e2e/src/api/trainer-team.spec.ts` `POST /api/v1/trainer/team/members returns 409 TEAM_DUPLICATE_POKEMON on duplicate`; `apps/web/specs/team-provider.spec.tsx` `enforces max 6 slots, duplicate prevention, removal compaction, and reorder in guest localStorage` | yes (closed in 31a507a) |
| C20 | `apps/web-e2e/src/pokedex.spec.ts` `guest team merges automatically into PostgreSQL upon sign-up` | yes |
| C21 | `apps/web-e2e/src/pokedex.spec.ts` `switches between pt-BR and en without changing URL path` | yes |
| C22 | `libs/catalog/src/domain/aggregates/catalog-pokemon.aggregate.spec.ts` `LocalizedTextMap falls back to en when requested locale is absent` | yes |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| HTTP 502 catalog sync error leaks internal error messages to clients | Probe 1 against `POST /api/v1/catalog/sync` returned `{"statusCode":502,"code":"CATALOG_EXTERNAL_SYNC_ERROR","message":"connect ECONNREFUSED 10.0.0.5:5432 password=secret",...}` because `CatalogSyncService` (`catalog-sync.service.ts:115-117`) and `PokeApiHttpAdapter.fetchJson` (`pokeapi-http.adapter.ts:283-285`) forward raw `error.message` into `CatalogExternalSyncError`, which `HttpExceptionFilter` returns verbatim | Pass a fixed sanitized client message in `CatalogExternalSyncError` (logging raw details server-side via `Logger`) and add an `api-e2e` test for HTTP 502 sanitization and committed PostgreSQL row preservation (closing C5) | 31a507a (C5) |
| Large numeric search/ID strings overflow PostgreSQL 32-bit `INT4` in `PrismaCatalogRepository` | Probe 2 showed `PrismaCatalogRepository.findPaginated` (`prisma-catalog.repository.ts:198-201`) with `search: '999999999999'` emits `{"id":999999999999}` in the Prisma `where` clause; `findByIdOrSlug` (`prisma-catalog.repository.ts:228-231`) has the same unbounded `Number.parseInt` check | Guard numeric ID parsing with `parsedId > 0 && parsedId <= 2147483647` in both `findPaginated` and `findByIdOrSlug` so large numeric strings fall back to text search or clean 404 | 31a507a (C7, C12) |
| C1 only syncs 3 individual IDs and does not verify 1..151 range or stats/types/abilities/evolution persistence | `apps/api-e2e/src/api/catalog.spec.ts:265-283` loops `[1, 4, 25]` with `{ fromId: id, toId: id }` and asserts `catalogPokemon.count() === 3` | Test a multi-ID range sync (`fromId..toId`) in `catalog.spec.ts` (or verify 1..151 count + persisted stats, types, abilities, and evolution chains in `catalog` schema) | 31a507a (C1) |
| C4 is only tested as a service unit test, not at the HTTP `api-e2e` layer | `catalog-sync.service.spec.ts:42-86` asserts `CatalogSyncInProgressError` in memory; `apps/api-e2e/src/api/catalog.spec.ts` has no concurrent 409 test | Add an `api-e2e` test in `apps/api-e2e/src/api/catalog.spec.ts` asserting HTTP 409 and `code === 'CATALOG_SYNC_IN_PROGRESS'` on concurrent `POST /api/v1/catalog/sync` | 31a507a (C4) |
| C9 combines `page=0` and `limit=99` in one `api-e2e` request without checking `issues` | `apps/api-e2e/src/api/catalog.spec.ts:342-348` calls `?page=0&limit=99` and checks only `res.body.code === 'VALIDATION_ERROR'` | Assert `page=0` and `limit=61` in separate `api-e2e` requests (or assert `res.body.issues` contains both `page` and `limit` paths) | 31a507a (C9) |
| C11 omits assertions for `abilities`, `types`, `heightDecimeters`, `weightHectograms`, and 4 of 6 stats | `apps/api-e2e/src/api/catalog.spec.ts:350-371` asserts only `stats: { hp: 35, speed: 90, total: 320 }`, `flavorText`, and `evolutionChain` | Assert all 6 base stats + `total`, `heightDecimeters`, `weightHectograms`, localized `types`, and `abilities` (including `isHidden`) in `catalog.spec.ts` | 31a507a (C11) |
| C13, C18, and C19 proof mappings each omit the UI/guest half of their check description | C13 proof (`catalog-pokemon.aggregate.spec.ts:94-118`) tests only `isSynced: false`; C18/C19 proofs (`trainer-team.spec.ts:284-334`) test only API HTTP 422/409 while guest-mode checks live in `pokedex.spec.ts` / `team-provider.spec.tsx` | Link both the backend and frontend/unit proof tests to C13, C18, and C19 in `tasks.md` (and include `pokemon-detail-view.spec.tsx` / `team-provider.spec.tsx` proofs) | 31a507a (C13, C18, C19) |
