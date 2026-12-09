# Pokémon Detail Redesign Design

**Spec**: `.specs/features/pokemon-detail-redesign/spec.md`
**Status**: Approved

---

## Architecture Overview

The detail redesign stays entirely inside `apps/web` (`AD-008`), reusing `PokemonDetailDto` from `@mon-dex/shared` and `useTeamContext` from `features/team`:

1. **Navbar Route Guard (`navbar.tsx`)**: Return `null` in `Navbar` when `usePathname()` starts with `/pokemon/`, so `/pokemon/[idOrSlug]` displays its dedicated detail header at the top while keeping `BottomNav` mounted in `RootLayout`.
2. **Type Weakness Chart (`type-theme.ts`)**: Pure deterministic `getTypeWeaknesses(typeSlugs)` helper computing `2×` / `4×` defensive weaknesses across all 18 Pokémon types.
3. **Redesigned Detail Components (`stats-bars.tsx`, `evolution-tree.tsx`, `pokemon-detail-view.tsx`)**:
   - `PokemonDetailView` (`'use client'`): Renders the detail top bar (`< POKÉDEX • #0025` / `#0025 • PIKACHU`, heart toggle, `✨` shiny toggle, `Listen Cry` audio player), glowing type-tinted hero card (centered artwork with Pokéball watermark, `#0025 • Pikachu`, genus, heart, type badge, `CAUGHT ✓`, `♂ ♀`, `HEIGHT` / `WEIGHT` / `BASE EXP`), 4-tab bar (`Overview`, `Stats`, `Evolution`, `Moves`), `StatsBars`, `POKÉDEX ENTRY` (`ABILITIES` + `WEAKNESS`), and `EvolutionTree`.
   - `StatsBars`: Dark card (`BASE STATS` + `Total: {total}`) with 6 rainbow-gradient progress bars (`HP`, `ATK`, `DEF`, `SP. ATK`, `SP. DEF`, `SPD`).
   - `EvolutionTree`: Horizontal `EVOLUTION CHAIN` card row with `→` condition labels, highlighted current Pokémon card, clickable synced links, and dashed unsynced badges.

```mermaid
graph TD
    A[PokemonDetailPage] -->|PokemonDetailDto| B[PokemonDetailView]
    B --> C[Detail Top Bar: Back + Heart + Shiny + Listen Cry]
    B --> D[Hero Card: Artwork + Genus + Badges + Measurements]
    B --> E[4 Tabs: Overview / Stats / Evolution / Moves]
    E -->|Stats / Overview| F[StatsBars 6 Rainbow Bars]
    E -->|Stats / Overview| G[Pokedex Entry + Abilities + getTypeWeaknesses]
    E -->|Stats / Evolution| H[EvolutionTree Horizontal Chain]
    E -->|Moves| I[Coming Soon Panel]
```

---

## Code Reuse Analysis

| Component | Location | How to Use |
| --------- | -------- | ---------- |
| `useTeamContext` | `apps/web/src/features/team/team-context.tsx` | Wire heart buttons in detail header and hero card |
| `getTypeTheme` / `formatPokedexNumber` | `apps/web/src/features/catalog/type-theme.ts` | Reuse type colors and 4-digit `#0025` formatting |
| `ComingSoonModal` / copy | `apps/web/src/i18n/dictionaries/*` | Reuse `comingSoonTitle` / `comingSoonDescription` on `Moves` tab |
