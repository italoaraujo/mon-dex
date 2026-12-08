# pokedex-mvp proofs

**HEAD**: 31a507a
**Tree**: clean
**Shell**: /bin/sh
**Result**: 30 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run api-e2e / ✓ catalog sync persists Gen 1 range idempotently` | pass |
| C2 | `run api-e2e / ✓ catalog sync re-run produces zero duplicate records` | pass |
| C3 | `run api-e2e / ✓ catalog sync rejects missing or invalid X-Sync-Key with 401` | pass |
| C4 | `run api-e2e / ✓ POST /api/v1/catalog/sync returns 409 CATALOG_SYNC_IN_PROGRESS on concurrent request` | pass |
| C4 | `run unit / ✓ CatalogSyncService rejects concurrent execution with CATALOG_SYNC_IN_PROGRESS` | pass |
| C5 | `run api-e2e / ✓ catalog sync upstream failure preserves committed PostgreSQL rows and returns sanitized HTTP 5` | pass |
| C5 | `run unit / ✓ CatalogSyncService preserves committed rows and throws CatalogExternalSyncError on upstream failu` | pass |
| C6 | `run api-e2e / ✓ GET /api/v1/pokemons serves paginated catalog locally` | pass |
| C7 | `run api-e2e / ✓ GET /api/v1/pokemons filters by name substring and number` | pass |
| C8 | `run api-e2e / ✓ GET /api/v1/pokemons combines type filter and search query` | pass |
| C9 | `run api-e2e / ✓ GET /api/v1/pokemons rejects out-of-bounds pagination with 400` | pass |
| C10 | `run web-e2e / ✓ renders paginated pokedex grid with search and type filter` | pass |
| C11 | `run api-e2e / ✓ GET /api/v1/pokemons/:idOrSlug returns full details and evolution tree` | pass |
| C12 | `run api-e2e / ✓ GET /api/v1/pokemons/:idOrSlug returns 404 for unknown pokemon` | pass |
| C13 | `run unit / ✓ CatalogEvolutionChain marks unsynced species nodes as non-clickable` | pass |
| C13 | `run unit / ✓ renders synced evolution nodes as clickable links and unsynced cross-gen nodes as non-clickable b` | pass |
| C14 | `run web-e2e / ✓ navigates through clickable evolution chain nodes` | pass |
| C15 | `run web-e2e / ✓ guest manages localStorage team with local status badge` | pass |
| C16 | `run api-e2e / ✓ Better Auth sign-up and sign-in set HTTP-only session cookie` | pass |
| C17 | `run api-e2e / ✓ authenticated trainer team CRUD persists slots in PostgreSQL` | pass |
| C18 | `run api-e2e / ✓ POST /api/v1/trainer/team/members returns 422 TEAM_FULL on 7th slot` | pass |
| C18 | `run unit / ✓ enforces max 6 slots, duplicate prevention, removal compaction, and reorder in guest localStorage` | pass |
| C18 | `run web-e2e / ✓ guest manages localStorage team with local status badge` | pass |
| C19 | `run api-e2e / ✓ POST /api/v1/trainer/team/members returns 409 TEAM_DUPLICATE_POKEMON on duplicate` | pass |
| C19 | `run unit / ✓ enforces max 6 slots, duplicate prevention, removal compaction, and reorder in guest localStorage` | pass |
| C20 | `run web-e2e / ✓ guest team merges automatically into PostgreSQL upon sign-up` | pass |
| C21 | `run web-e2e / ✓ switches between pt-BR and en without changing URL path` | pass |
| C22 | `run unit / ✓ LocalizedTextMap falls back to en when requested locale is absent` | pass |
| Build | `[ ! -f package.json ] // ./node_modules/.bin/nx run-many -t build` | pass |
| Build | `[ ! -f package.json ] // ./node_modules/.bin/nx run-many -t lint` | pass |

## Output

`Run api-e2e` - exit 0

```
api-e2e:   Trainer Team & API Security (e2e)
api-e2e:     ✓ applies Helmet headers, CORS credentials, rate limit headers, Swagger docs, and rejects unauthenticated requests with 401 (138 ms)
api-e2e:     ✓ authenticated trainer team CRUD persists slots in PostgreSQL (394 ms)
api-e2e:     ✓ POST /api/v1/trainer/team/members returns 422 TEAM_FULL on 7th slot (464 ms)
api-e2e:     ✓ POST /api/v1/trainer/team/members returns 409 TEAM_DUPLICATE_POKEMON on duplicate (204 ms)
api-e2e:     ✓ POST /api/v1/trainer/team/merge fills free slots and preserves multi-user isolation (466 ms)
api-e2e:  PASS   api-e2e  apps/api-e2e/src/api/identity.spec.ts
api-e2e:   Identity Better Auth (e2e)
api-e2e:     ✓ Better Auth sign-up and sign-in set HTTP-only session cookie (250 ms)
api-e2e:     ✓ rejects invalid credentials with 401 and invalidates session on sign-out (289 ms)
api-e2e: Test Suites: 3 passed, 3 total
api-e2e: Tests:       18 passed, 18 total
api-e2e: Snapshots:   0 total
api-e2e: Time:        12.23 s
api-e2e: Ran all test suites.
```

`Run unit` - exit 0

```
catalog:     ✓ retries transient 429/503 responses and recovers with backoff (23 ms)
catalog:     ✓ throws CatalogExternalSyncError after exhausting retries on 5xx errors (36 ms)
catalog:     ✓ fetches pokemon bundle with localized extraction and fallback to en (9 ms)
catalog:     ✓ bounds concurrent batch requests to configured worker pool size (36 ms)
catalog: [Nest] 59760  - 12/08/2026, 12:13:58 PM   ERROR [CatalogSyncService] Catalog sync failed for range 1..3 after 1 synced: Failed to synchronize catalog data from PokeAPI
catalog:  PASS   catalog  src/application/services/catalog-sync.service.spec.ts (11.687 s)
catalog:   CatalogSyncService & CatalogQueryService
catalog:     ✓ CatalogSyncService rejects concurrent execution with CATALOG_SYNC_IN_PROGRESS (24 ms)
catalog:     ✓ CatalogSyncService preserves committed rows and throws CatalogExternalSyncError on upstream failure (8 ms)
catalog:     ✓ CatalogQueryService throws CatalogPokemonNotFoundError when pokemon does not exist (2 ms)
catalog: Test Suites: 4 passed, 4 total
catalog: Tests:       17 passed, 17 total
catalog: Snapshots:   0 total
catalog: Time:        12.972 s, estimated 19 s
catalog: Ran all test suites.
```

`Run web-e2e` - exit 0

```
Running 5 tests using 1 worker

  ✓  1 [chromium] › apps/web-e2e/src/pokedex.spec.ts:28:3 › MonDex Full-Stack Pokedex (e2e) › renders paginated pokedex grid with search and type filter (3.3s)
  ✓  2 [chromium] › apps/web-e2e/src/pokedex.spec.ts:73:3 › MonDex Full-Stack Pokedex (e2e) › navigates through clickable evolution chain nodes (1.0s)
  ✓  3 [chromium] › apps/web-e2e/src/pokedex.spec.ts:109:3 › MonDex Full-Stack Pokedex (e2e) › guest manages localStorage team with local status badge (1.3s)
  ✓  4 [chromium] › apps/web-e2e/src/pokedex.spec.ts:164:3 › MonDex Full-Stack Pokedex (e2e) › guest team merges automatically into PostgreSQL upon sign-up (2.1s)
  ✓  5 [chromium] › apps/web-e2e/src/pokedex.spec.ts:221:3 › MonDex Full-Stack Pokedex (e2e) › switches between pt-BR and en without changing URL path (650ms)

  5 passed (13.1s)
```
