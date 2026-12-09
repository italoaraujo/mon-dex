# MonDex Layout Redesign Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/mondex-layout-redesign/design.md`
**Status**: Done
**Approved**: 2026-12-08 - user: "Sim"
**Build**: `npx next build apps/web; node tools/scripts/verify-boundaries.mjs; npx eslint apps/web/src libs/catalog/src libs/shared/src`
**Run catalog**: `npx jest --config libs/catalog/jest.config.ts --verbose`
**Run web**: `npx jest --config apps/web/jest.config.ts --verbose`

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `jest.config.ts`, `apps/web/src/**/*.spec.tsx`, `libs/catalog/src/**/*.spec.ts`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Shared Contracts & Catalog Domain | unit | `toSummaryDto` returns `stats`; schema validates `stats` | `libs/catalog/src/**/*.spec.ts` | `npx nx test catalog -- --verbose` |
| i18n Dictionaries | unit | `pt-BR` and `en` dictionaries aligned across all keys | `apps/web/src/i18n/request.spec.ts` | `npx nx test web -- --verbose` |
| Layout & Navigation Components | unit | Header, bell popover, trainer pill, bottom nav, coming-soon modal, theme default | `apps/web/src/components/layout/*.spec.tsx` | `npx nx test web -- --verbose` |
| Catalog UI Components | unit | Dex banner, search/type/shiny filters, Featured card 6 stat bars, 2-col grid cards, heart toggle, empty/error states | `apps/web/src/features/catalog/components/*.spec.tsx` | `npx nx test web -- --verbose` |
| Theme / CSS / Type Styles | none | Verified via web unit tests + build + screens sub-agent | - | build gate only |

## Gate Check Commands

> Generated from codebase - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After tasks with unit tests only | `npx nx test web -- --verbose` |
| Full | After cross-layer tasks | `npx nx test catalog -- --verbose && npx nx test web -- --verbose` |
| Build | After phase completion and before final verification | `npm run build && npm run lint && npx nx test catalog -- --verbose && npx nx test web -- --verbose` |

---

## Execution Plan

Phases run sequentially; tasks within each phase execute in strict order.

### Phase 1: Contract, i18n & Theme Foundation

```
T1 -> T2 -> T3
```

### Phase 2: Cybernetic App Shell

```
T4 -> T5
```

### Phase 3: Catalog Home Screen

```
T6 -> T7 -> T8
```

---

## Task Breakdown

### Phase 1: Contract, i18n & Theme Foundation

#### T1: Expose `stats` on `PokemonSummarySchema` and `CatalogPokemon.toSummaryDto()`

**What**: Add optional `stats: PokemonBaseStatsSchema.optional()` to `PokemonSummarySchema` and return `this.stats` from `CatalogPokemon.toSummaryDto()`.
**Where**: `libs/catalog/src/domain/aggregates/catalog-pokemon.aggregate.ts`
**Depends on**: None
**Requirement**: API-01
**Done when**:
- [x] `PokemonSummarySchema` includes `stats: PokemonBaseStatsSchema.optional()`
- [x] `CatalogPokemon.toSummaryDto()` returns `stats: this.stats`
- [x] Unit test in `catalog-pokemon.aggregate.spec.ts` asserts `toSummaryDto` includes `stats`
- [x] Quick gate passes: `npx nx test catalog -- --verbose`

**Tests**: unit
**Gate**: quick

#### T2: Add MonDex redesign i18n keys (`en` capture copy and `pt-BR` equivalents)

**What**: Extend `AppDictionary`, `enDictionary`, and `ptBrDictionary` with redesign keys (`dexProgress`, `scan`, `comingSoon`, `featured`, `caught`, `baseStatTotal`, `evolutionLevel`, `browsePokemon`, `viewAll`, `bottomNav`, `notifications`, `shiny`).
**Where**: `apps/web/src/i18n/dictionaries/types.ts`
**Depends on**: T1
**Requirement**: UI-01, UI-02, UI-03
**Done when**:
- [x] All redesign keys exist in `en.ts` (matching capture labels verbatim) and `pt-BR.ts`
- [x] `apps/web/src/i18n/request.spec.ts` passes verifying key alignment
- [x] Quick gate passes: `npx nx test web -- --verbose`

**Tests**: unit
**Gate**: quick

#### T3: Configure dark cybernetic theme defaults and 4-digit `#0025` type themes

**What**: Set dark cybernetic theme (`#0b0f17` background) as default in `THEME_INIT_SCRIPT` and `global.css`, format `formatPokedexNumber` to 4 digits (`#0025`), and update `TYPE_THEMES` with dark neon borders/gradients.
**Where**: `apps/web/src/features/catalog/type-theme.ts`
**Depends on**: T2
**Requirement**: UI-01, UI-03
**Done when**:
- [x] Dark theme is default when no `localStorage` preference is stored
- [x] `formatPokedexNumber(25)` returns `#0025`
- [x] All 18 Pokémon types have dark neon card border/background classes
- [x] Quick gate passes: `npx nx test web -- --verbose`

**Tests**: unit
**Gate**: quick

---

### Phase 2: Cybernetic App Shell

#### T4: Create `ComingSoonModal` and `BottomNav` components

**What**: Implement `ComingSoonModal` (localized dialog with close button) and `BottomNav` (fixed 5-item bar: `Home`, `MonDex`, elevated `Scanner`, `Teams`, `Profile`).
**Where**: `apps/web/src/components/layout/bottom-nav.tsx`
**Depends on**: T3
**Requirement**: UI-01
**Done when**:
- [x] `BottomNav` renders all 5 items and highlights active route (`MonDex` on `/`, `Teams` on `/team`)
- [x] Clicking `Scanner` opens `ComingSoonModal`
- [x] Unit tests in `navbar.spec.tsx` verify `BottomNav` and `ComingSoonModal`
- [x] Quick gate passes: `npx nx test web -- --verbose`

**Tests**: unit
**Gate**: quick

#### T5: Redesign `Navbar` and `RootLayout` shell

**What**: Update `Navbar` to render glowing Pokéball + `MONDEX`, notification bell popover, and `Trainer / Level 34` pill (with auth/language/theme controls), and mount `BottomNav` in `RootLayout` with bottom padding.
**Where**: `apps/web/src/components/layout/navbar.tsx`
**Depends on**: T4
**Requirement**: UI-01
**Done when**:
- [x] Header displays glowing Pokéball + `MONDEX`, notification bell popover, and `Trainer / Level 34` pill
- [x] `RootLayout` renders dark `#0b0f17` shell and `BottomNav`
- [x] `apps/web/src/components/layout/navbar.spec.tsx` passes
- [x] Quick gate passes: `npx nx test web -- --verbose`

**Tests**: unit
**Gate**: quick

---

### Phase 3: Catalog Home Screen

#### T6: Create `DexProgressBanner` and redesign `CatalogFilters`

**What**: Implement `DexProgressBanner` (`Kanto Dex: 151 / 151 • National: 642 / 1025` + dual-tone progress bar) and redesign `CatalogFilters` with search input + Mic (Coming Soon) + `SCAN` (Coming Soon), colored type pills with icons, and `Shiny` toggle.
**Where**: `apps/web/src/features/catalog/components/catalog-filters.tsx`
**Depends on**: T5
**Requirement**: UI-01, UI-02
**Done when**:
- [x] `DexProgressBanner` renders cyan-to-red gradient border and dual progress bar
- [x] `CatalogFilters` renders search bar, Mic, `SCAN`, horizontal scrollable type pills, and `Shiny` pill
- [x] `catalog-view.spec.tsx` verifies search, type filter, `SCAN`/mic modal, and `Shiny` toggle
- [x] Quick gate passes: `npx nx test web -- --verbose`

**Tests**: unit
**Gate**: quick

#### T7: Create `FeaturedPokemonCard` (`POKÉMON OF THE DAY`)

**What**: Implement `FeaturedPokemonCard` displaying `#0006 • Charizard` (or deterministic featured Pokémon), heart team toggle, type badges, `CAUGHT ✓`, 6 rainbow-gradient stat bars, `Base Stat Total` + `Evolution` footer, and official artwork.
**Where**: `apps/web/src/features/catalog/components/featured-pokemon-card.tsx`
**Depends on**: T6
**Requirement**: UI-02
**Done when**:
- [x] `FeaturedPokemonCard` renders 6 base stat bars (`HP`, `ATK`, `DEF`, `SP. ATK`, `SP. DEF`, `SPD`), `Base Stat Total`, `CAUGHT ✓`, and heart toggle wired to `TeamContext`
- [x] Clicking title or artwork navigates to `/pokemon/[slug]`
- [x] `catalog-view.spec.tsx` verifies `FeaturedPokemonCard`
- [x] Quick gate passes: `npx nx test web -- --verbose`

**Tests**: unit
**Gate**: quick

#### T8: Redesign `PokemonCard` and `CatalogView` to match `.specs/features/mondex-layout-redesign/captures/home-mobile.jpg`

**What**: Update `PokemonCard` and `CatalogView` to render `DexProgressBanner`, `CatalogFilters`, `FeaturedPokemonCard`, `BROWSE POKÉMON` + `View All ->`, 2-column mobile / 4-column desktop grid with 4-digit `#0025`, two key stats, and heart team toggle.
**Where**: `apps/web/src/features/catalog/components/catalog-view.tsx`
**Depends on**: T7
**Requirement**: UI-01, UI-02, UI-03
**Done when**:
- [x] `PokemonCard` renders `#0025` format, uppercase type pills, two key stats (`HP` + secondary), artwork, and heart team toggle
- [x] `CatalogView` renders 2-column mobile grid (`grid-cols-2`), 3–4 columns on desktop, and matches `.specs/features/mondex-layout-redesign/captures/home-mobile.jpg`
- [x] `catalog-view.spec.tsx` passes for grid, search, type filter, empty/error states, pagination, and heart toggle
- [x] Build gate passes: `npm run build && npm run lint && npx nx test catalog -- --verbose && npx nx test web -- --verbose`

**Tests**: unit
**Gate**: build

---

## Checks

**C1** - `PokemonSummaryDto` returned by `CatalogPokemon.toSummaryDto()` includes `stats` (API-01, AC 1)
Proof: run catalog | ✓ includes base stats in summary DTO for catalog cards

**C2** - `en` and `pt-BR` dictionaries remain aligned with all redesign keys (UI-01, AC 5)
Proof: run web | ✓ keeps pt-BR and en dictionaries completely aligned across all keys and 18 types

**C3** - Header renders `MONDEX`, notification bell popover, Trainer Level 34 pill, and `BottomNav` opens Coming Soon modal on `Scanner` (UI-01, AC 2, 3, 6, 9)
Proof: run web | ✓ renders MONDEX header, notification popover, trainer pill, and bottom nav with scanner modal

**C4** - `CatalogView` renders `DexProgressBanner`, `CatalogFilters` (`SCAN`/mic modal, type pills, `Shiny` toggle), `FeaturedPokemonCard` with 6 stat bars, and 2-column `PokemonCard` grid with `#0025` format and heart team toggle (UI-02, AC 1-6; UI-03, AC 2-6)
Proof: run web | ✓ renders MonDex redesign with Dex banner, Featured card stats, 2-col browse cards, and heart team toggle

**C5** - Mobile layout at `390x844` matches the binding capture without horizontal overflow (UI-01, AC 1; Edge Cases)
Proof: browser captures/home-mobile.running.png

---

## Handoff

- **Walked:** Visited `/` at `390x844` (stub API on `127.0.0.1:3301` + Next.js on `127.0.0.1:3300`), switched to `EN` via `trainer-pill`, verified zero horizontal overflow (`main` width `390`, `x=0`, horizontal wheel shift `0`), toggled Notifications bell (`No new notifications`), opened/closed `SCAN` modal (`Coming soon`), toggled `Shiny` pill (`aria-pressed="true"`), and toggled Charizard heart button (`Teams` badge updated to `1`). Saved `captures/home-mobile.running.png`.
- **Dispatched:** none
