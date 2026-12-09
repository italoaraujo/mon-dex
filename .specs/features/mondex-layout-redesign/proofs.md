# mondex-layout-redesign proofs

**HEAD**: cd4dc0b
**Tree**: clean
**Shell**: /bin/sh
**Result**: 8 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run catalog / ✓ includes base stats in summary DTO for catalog cards` | pass |
| C2 | `run web / ✓ keeps pt-BR and en dictionaries completely aligned across all keys and 18 types` | pass |
| C3 | `run web / ✓ renders MONDEX header, notification popover, trainer pill, and bottom nav with scanner modal` | pass |
| C4 | `run web / ✓ renders MonDex redesign with Dex banner, Featured card stats, 2-col browse cards, and heart team t` | pass |
| C5 | `browser captures/home-mobile.running.png` | pass |
| Build | `npx next build apps/web` | pass |
| Build | `node tools/scripts/verify-boundaries.mjs` | pass |
| Build | `npx eslint apps/web/src libs/catalog/src libs/shared/src` | pass |

## Output

`Run catalog` - exit 0

```
    ✓ bounds concurrent batch requests to configured worker pool size (34 ms)

PASS catalog libs/catalog/src/infrastructure/persistence/prisma-catalog.repository.spec.ts
  PrismaCatalogRepository & CatalogPokemonReaderAdapter
    ✓ upserts pokemon idempotently inside a single transaction (10 ms)
    ✓ builds search by #number and type filter with ascending id order (1 ms)
    ✓ hydrates syncedSpeciesIds when finding pokemon by idOrSlug (2 ms)
    ✓ CatalogPokemonReaderAdapter returns map of summaries by ID (1 ms)
    ✓ guards against PostgreSQL INT4 overflow on oversized numeric search or ID lookups (1 ms)

Test Suites: 4 passed, 4 total
Tests:       18 passed, 18 total
Snapshots:   0 total
Time:        4.831 s, estimated 5 s
Ran all test suites.
```

`Run web` - exit 0

```

PASS web apps/web/src/features/catalog/components/catalog-view.spec.tsx
  CatalogView (Grid, Search, Type Filter & Pagination)
    ✓ renders Pokedex cards with number, artwork, name, localized types, and quick team button (689 ms)
    ✓ debounces search query updates and filters by type chip without invalid URL params (194 ms)
    ✓ renders empty state with reset link when no Pokemon match (42 ms)
    ✓ handles pagination navigation and boundary disabled buttons (179 ms)
    ✓ renders MonDex redesign with Dex banner, Featured card stats, 2-col browse cards, and heart team toggle (1027 ms)
    ✓ shows team-full alert when slotCount reaches 6 and retry link on loadError (189 ms)

Test Suites: 9 passed, 9 total
Tests:       30 passed, 30 total
Snapshots:   0 total
Time:        5.566 s
Ran all test suites.
```
