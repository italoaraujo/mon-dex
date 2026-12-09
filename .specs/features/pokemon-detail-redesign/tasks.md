# Pokémon Detail Redesign Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/pokemon-detail-redesign/design.md`
**Status**: Done
**Approved**: 2026-12-08 - user: "Sim, eu aprovo. Pode iniciar."
**Build**: `npx next build apps/web; node tools/scripts/verify-boundaries.mjs; npx eslint apps/web/src`
**Run web**: `npx jest --config apps/web/jest.config.ts --verbose`

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `jest.config.ts`, `apps/web/src/**/*.spec.tsx`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| i18n Dictionaries & Type Weakness Helper | unit | `pt-BR` and `en` aligned; `getTypeWeaknesses` computes `2×` weaknesses | `apps/web/src/i18n/request.spec.ts`, `apps/web/src/features/catalog/components/pokemon-detail-view.spec.tsx` | `npx jest --config apps/web/jest.config.ts --verbose` |
| Layout Navbar Route Guard | unit | `Navbar` returns null on `/pokemon/*` and renders normally on `/` | `apps/web/src/components/layout/navbar.spec.tsx` | `npx jest --config apps/web/jest.config.ts --verbose` |
| Detail UI Components | unit | Detail header, hero card, 4 tabs, 6 rainbow stat bars, abilities + weakness, evolution chain, 404 recovery | `apps/web/src/features/catalog/components/pokemon-detail-view.spec.tsx` | `npx jest --config apps/web/jest.config.ts --verbose` |

## Gate Check Commands

> Generated from codebase - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After tasks with unit tests only | `npx jest --config apps/web/jest.config.ts --verbose` |
| Build | After phase completion and before final verification | `npx next build apps/web && node tools/scripts/verify-boundaries.mjs && npx eslint apps/web/src && npx jest --config apps/web/jest.config.ts --verbose` |

---

## Execution Plan

Phases run sequentially; tasks within each phase execute in strict order.

### Phase 1: Weakness Helper, i18n & Navbar Guard

```
T1 -> T2
```

### Phase 2: Cybernetic Detail Components

```
T3 -> T4 -> T5
```

---

## Task Breakdown

### Phase 1: Weakness Helper, i18n & Navbar Guard

#### T1: Add `getTypeWeaknesses` helper and detail redesign i18n keys

**What**: Add `getTypeWeaknesses(typeSlugs)` to `type-theme.ts` and add detail redesign keys (`listenCry`, `baseExpLabel`, `primaryAbilityBadge`, `weaknessHeading`, `tabs`, `evolutionChainHeading`) to `types.ts`, `en.ts`, and `pt-BR.ts`.
**Where**: `apps/web/src/features/catalog/type-theme.ts`
**Depends on**: None
**Requirement**: DET-01, DET-02
**Done when**:
- [x] `getTypeWeaknesses(['electric'])` returns `[{ slug: 'ground', multiplier: 2 }]`
- [x] `pt-BR` and `en` dictionaries remain aligned in `request.spec.ts`
- [x] Quick gate passes: `npx jest --config apps/web/jest.config.ts --verbose`

**Tests**: unit
**Gate**: quick

#### T2: Hide global `Navbar` on `/pokemon/*` detail routes

**What**: Update `Navbar` to return `null` when `usePathname()` starts with `/pokemon/`, preserving normal rendering on `/`, `/team`, and `/auth/*`.
**Where**: `apps/web/src/components/layout/navbar.tsx`
**Depends on**: T1
**Requirement**: DET-01
**Done when**:
- [x] `Navbar` returns `null` when pathname is `/pokemon/pikachu`
- [x] `navbar.spec.tsx` verifies `Navbar` renders on `/` and hides on `/pokemon/pikachu`
- [x] Quick gate passes: `npx jest --config apps/web/jest.config.ts --verbose`

**Tests**: unit
**Gate**: quick

---

### Phase 2: Cybernetic Detail Components

#### T3: Redesign `StatsBars` with dark cybernetic `BASE STATS` card and rainbow bars

**What**: Update `StatsBars` to render `BASE STATS`, `Total: {total}`, short stat labels (`HP`, `ATK`, `DEF`, `SP. ATK`, `SP. DEF`, `SPD`), and 6 rainbow-gradient progress bars.
**Where**: `apps/web/src/features/catalog/components/stats-bars.tsx`
**Depends on**: T2
**Requirement**: DET-02
**Done when**:
- [x] `StatsBars` renders 6 `role="progressbar"` bars with rainbow gradients and `Total: {total}`
- [x] `pokemon-detail-view.spec.tsx` passes
- [x] Quick gate passes: `npx jest --config apps/web/jest.config.ts --verbose`

**Tests**: unit
**Gate**: quick

#### T4: Redesign `EvolutionTree` as horizontal cybernetic `EVOLUTION CHAIN` cards

**What**: Update `EvolutionTree` to render `EVOLUTION CHAIN` with horizontal `#0172 Pichu` → condition → `#0025 Pikachu` (highlighted) → condition → `#0026 Raichu` cards, preserving synced links and unsynced badges.
**Where**: `apps/web/src/features/catalog/components/evolution-tree.tsx`
**Depends on**: T3
**Requirement**: DET-02
**Done when**:
- [x] `EvolutionTree` highlights `currentPokemonId`, links synced nodes to `/pokemon/[slug]`, and marks unsynced nodes with `unsyncedBadge`
- [x] `pokemon-detail-view.spec.tsx` passes
- [x] Quick gate passes: `npx jest --config apps/web/jest.config.ts --verbose`

**Tests**: unit
**Gate**: quick

#### T5: Redesign `PokemonDetailView` to match `.specs/features/pokemon-detail-redesign/captures/detail-mobile.jpg`

**What**: Update `PokemonDetailView` with the detail top bar (`< POKÉDEX • #0025`, heart, `✨` shiny toggle, `Listen Cry`), glowing type-tinted hero card (`#0025 • Pikachu`, genus, `CAUGHT ✓`, `♂ ♀`, `HEIGHT`, `WEIGHT`, `BASE EXP`), 4-tab bar (`Overview`, `Stats`, `Evolution`, `Moves`), and `POKÉDEX ENTRY` (`ABILITIES` + `WEAKNESS`).
**Where**: `apps/web/src/features/catalog/components/pokemon-detail-view.tsx`
**Depends on**: T4
**Requirement**: DET-01, DET-02
**Done when**:
- [x] `PokemonDetailView` matches `captures/detail-mobile.jpg` and all tabs, shiny toggle, `Listen Cry`, heart toggle, and `WEAKNESS` work
- [x] `pokemon-detail-view.spec.tsx` covers all DET-01 and DET-02 criteria
- [x] Build gate passes: `npx next build apps/web && node tools/scripts/verify-boundaries.mjs && npx eslint apps/web/src && npx jest --config apps/web/jest.config.ts --verbose`

**Tests**: unit
**Gate**: build

---

## Checks

**C1** - `pt-BR` and `en` dictionaries remain aligned with all detail redesign keys (DET-01, DET-02)
Proof: run web | ✓ keeps pt-BR and en dictionaries completely aligned across all keys and 18 types

**C2** - `Navbar` hides on `/pokemon/*` routes while rendering on `/` (DET-01, AC 1)
Proof: run web | ✓ hides global Navbar on /pokemon/* detail routes

**C3** - `PokemonDetailView` renders detail header, hero card, 4 tabs (`Moves` Coming Soon), 6 rainbow stat bars, `POKÉDEX ENTRY` with `ABILITIES` + `GROUND (2×)` weakness, `EVOLUTION CHAIN`, shiny toggle, and `Listen Cry` (DET-01, AC 2-6; DET-02, AC 1-6)
Proof: run web | ✓ renders cybernetic detail layout with hero, tabs, 6 rainbow stats, abilities, weakness, and evolution chain

**C4** - Detail screen at `576x1024` matches `.specs/features/pokemon-detail-redesign/captures/detail-mobile.jpg` (DET-01, AC 1)
Proof: browser captures/detail-mobile.running.png

---

## Handoff

- **Walked:** Visited `/pokemon/pikachu` at `576x1024` (stub API on `127.0.0.1:3303` + Next.js on `127.0.0.1:3302`) in `EN` locale; confirmed global `MONDEX` navbar is hidden while `BottomNav` stays mounted; verified `< POKÉDEX • #0025`, `#0025 • Pikachu` hero card with `HEIGHT: 0.4 m`, `WEIGHT: 6.0 kg`, `BASE EXP: —`, `Stats` tab active with 6 rainbow bars (`Total: 320`), `POKÉDEX ENTRY` (`ABILITIES` + `GROUND (2×)`), `EVOLUTION CHAIN`, `Moves` tab (`Coming soon`), and `Shiny` toggle (`aria-pressed="true"`). Saved `captures/detail-mobile.running.png`.
- **Dispatched:** none
