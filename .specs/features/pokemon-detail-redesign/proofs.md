# pokemon-detail-redesign proofs

**HEAD**: 9228477
**Tree**: clean
**Shell**: /bin/sh
**Result**: 7 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run web / ✓ keeps pt-BR and en dictionaries completely aligned across all keys and 18 types` | pass |
| C2 | `run web / ✓ hides global Navbar on /pokemon/* detail routes` | pass |
| C3 | `run web / ✓ renders cybernetic detail layout with hero, tabs, 6 rainbow stats, abilities, weakness, and evolut` | pass |
| C4 | `browser captures/detail-mobile.running.png` | pass |
| Build | `npx next build apps/web` | pass |
| Build | `node tools/scripts/verify-boundaries.mjs` | pass |
| Build | `npx eslint apps/web/src` | pass |

## Output

`Run web` - exit 0

```

PASS web apps/web/src/features/catalog/components/catalog-view.spec.tsx (5.757 s)
  CatalogView (Grid, Search, Type Filter & Pagination)
    ✓ renders Pokedex cards with number, artwork, name, localized types, and quick team button (1341 ms)
    ✓ debounces search query updates and filters by type chip without invalid URL params (287 ms)
    ✓ renders empty state with reset link when no Pokemon match (60 ms)
    ✓ handles pagination navigation and boundary disabled buttons (280 ms)
    ✓ renders MonDex redesign with Dex banner, Featured card stats, 2-col browse cards, and heart team toggle (1702 ms)
    ✓ shows team-full alert when slotCount reaches 6 and retry link on loadError (279 ms)

Test Suites: 9 passed, 9 total
Tests:       32 passed, 32 total
Snapshots:   0 total
Time:        8.8 s
Ran all test suites.
```
