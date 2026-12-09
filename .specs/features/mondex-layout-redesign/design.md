# MonDex Layout Redesign Design

**Spec**: `.specs/features/mondex-layout-redesign/spec.md`
**Status**: Approved

---

## Architecture Overview

The redesign keeps the existing Nx modular monolith architecture (`AD-002`, `AD-004`, `AD-005`) and updates two layers:

1. **Shared & Catalog Contract (`libs/shared`, `libs/catalog`)**: Extend `PokemonSummarySchema` with an optional `stats` field (`PokemonBaseStatsSchema.optional()`) and return `this.stats` from `CatalogPokemon.toSummaryDto()`. Keeping `stats` optional preserves backwards compatibility with any existing fixtures while providing real `HP`, `ATK`, `DEF`, `SP. ATK`, `SP. DEF`, `SPD`, and `total` on `GET /api/v1/catalog/pokemons`.
2. **Web Cybernetic UI (`apps/web`)**:
   - **Theme & Shell (`layout.tsx`, `global.css`, `theme-switcher.tsx`)**: Dark-first cybernetic palette (`#0b0f17` background, `#131a26` cards, glowing cyan/red accents) with bottom padding (`pb-24`) for the fixed bottom navigation bar.
   - **Header & Bottom Navigation (`navbar.tsx`, `bottom-nav.tsx`, `coming-soon-modal.tsx`)**: Top bar with glowing Pokéball + `MONDEX`, notification bell popover, and `Trainer / Level 34` pill (linking to `/auth/sign-in` or opening a trainer menu with Sign Out, `PT-BR`/`EN` switcher, and `ThemeSwitcher`). Fixed bottom bar with `Home`, `MonDex`, elevated `Scanner` (opens Coming Soon modal), `Teams` (with slot count indicator), and `Profile`.
   - **Catalog Home (`catalog-view.tsx`, `dex-progress-banner.tsx`, `catalog-filters.tsx`, `featured-pokemon-card.tsx`, `pokemon-card.tsx`)**:
     - `DexProgressBanner`: `Kanto Dex: 151 / 151 • National: 642 / 1025` with cyan-to-red border and dual progress bar.
     - `CatalogFilters`: Search bar (`Search Pokémon, Type, Ability, No. ...`) + Mic button (Coming Soon modal) + `SCAN` button (Coming Soon modal), followed by horizontal scrollable colored type pills with icons + `Shiny` toggle pill.
     - `FeaturedPokemonCard`: Shown on page 1 when no search/type filter is active; picks Charizard (`#6`) if present or the first/deterministic catalog item, displays `#0006 • Charizard`, heart toggle (wired to `TeamToggleButton` / `useTeamContext`), type badges, `CAUGHT ✓`, 6 rainbow-gradient stat bars, `Base Stat Total: 534 • Evolution: Level 36`, and artwork.
     - `PokemonCard`: 2-column grid on mobile (`grid-cols-2`), 3–4 columns on desktop; type-tinted dark gradient card, 4-digit `#0025` number, name, uppercase type badges (`GHOST • POISON`), heart toggle (`♡` / `♥`) in top-right, two key stats (`HP` + highest secondary stat) at bottom-left, and artwork on the right.

```mermaid
graph TD
    A[HomePage Server Component] -->|GET /catalog/pokemons + types| B[CatalogView]
    B --> C[DexProgressBanner]
    B --> D[CatalogFilters + Shiny Toggle + SCAN/Mic]
    B --> E[FeaturedPokemonCard]
    B --> F[PokemonCard Grid 2-col mobile / 4-col desktop]
    E -->|Heart Toggle| G[TeamContext]
    F -->|Heart Toggle| G
    D -->|SCAN / Mic| H[ComingSoonModal]
    I[RootLayout Shell] --> J[Navbar MONDEX + Bell + Trainer Pill]
    I --> K[BottomNav Home / MonDex / Scanner / Teams / Profile]
    K -->|Scanner| H
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --------- | -------- | ---------- |
| `PokemonBaseStatsSchema` | `libs/shared/src/lib/contracts/catalog.contract.ts` | Reuse directly inside `PokemonSummarySchema` |
| `CatalogPokemon.toSummaryDto` | `libs/catalog/src/domain/aggregates/catalog-pokemon.aggregate.ts` | Return `stats: this.stats` already loaded on aggregate |
| `TeamContext` / `useTeamContext` | `apps/web/src/features/team/team-context.tsx` | Wire heart toggle buttons on `PokemonCard` and `FeaturedPokemonCard` |
| `LanguageSwitcher` / `ThemeSwitcher` | `apps/web/src/components/layout/` | Reuse inside Trainer profile menu / settings popover |
| `getTypeTheme` / `formatPokedexNumber` | `apps/web/src/features/catalog/type-theme.ts` | Update `formatPokedexNumber` to 4 digits (`#0025`) and extend `PokemonTypeTheme` with dark neon card gradients/borders |
| `buildCatalogUrl` | `apps/web/src/features/catalog/type-theme.ts` | Reuse for search, type pill, and pagination URL updates |

---

## Risks & Concerns

- **Existing unit tests in `apps/web`**: `navbar.spec.tsx` and `catalog-view.spec.tsx` assert specific text/links (`Entrar`, `Criar conta`, `Navegação principal`, `3-digit` or `4-digit` `#001`). **Mitigation**: Update/extend unit tests alongside component changes so every existing and new AC is covered.
- **Mobile 390px horizontal overflow**: 2-column cards with long dual-type names (`FIGHTING • STEEL`) or long Pokémon names could overflow at `390px`. **Mitigation**: Use `min-w-0`, `truncate`, compact padding (`p-3`), and `overflow-x-auto` on the type pills container only; verify `scrollWidth <= clientWidth` in the browser walk and `verify-screens`.
