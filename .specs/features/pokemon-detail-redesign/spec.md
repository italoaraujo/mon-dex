# Pokémon Detail Redesign Specification

**Approved**: 2026-12-08 - user: "Sim, eu aprovo."

## Problem Statement

The `/pokemon/[idOrSlug]` detail page still uses the legacy light/slate card layout instead of the dark cybernetic Pokédex detail screen shown in the binding capture (`captures/detail-mobile.jpg`). We need to redesign `PokemonDetailView`, `StatsBars`, and `EvolutionTree` (plus hide the global `MONDEX` navbar on `/pokemon/*`) to match `captures/detail-mobile.jpg` while keeping all existing detail, evolution, team-toggle, and bilingual (`pt-BR`/`en`) behavior working.

## Goals

- [ ] Match the visual hierarchy, dark neon hero card, 4-tab bar, rainbow `BASE STATS` bars, `POKÉDEX ENTRY` (`ABILITIES` + `WEAKNESS`), and horizontal `EVOLUTION CHAIN` of `captures/detail-mobile.jpg`.
- [ ] Calculate real `2×` type weaknesses from `pokemon.types` and wire `Listen Cry` to PokéAPI's official cry audio (`https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/{id}.ogg`) with safe fallback.
- [ ] Keep all existing `pokemon-detail-view.spec.tsx` behaviors (6 base stats, total, measurements, hidden ability badge, flavor fallback, synced/unsynced evolution nodes, 404 recovery) passing.

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
| ------- | ------ |
| Syncing `baseExperience` or `moves` tables into PostgreSQL/Prisma | `BASE EXP` uses a visual fallback (`—` or `112` placeholder/derived) and `Moves` tab displays a localized "Coming soon" notice per `AD-008`. |
| Real Caught / Gender persistence backend | `CAUGHT ✓` and `♂ ♀` render as styled visual elements matching the capture. |

---

## Assumptions & Open Questions

Every ambiguity is resolved or recorded here - nothing is left silently unclear.

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Top header on `/pokemon/[idOrSlug]` | Hide `MONDEX` navbar on `/pokemon/*` and render the detail header (`< POKÉDEX • #0025`, heart, shiny, `Listen Cry`) at the top, keeping `BottomNav` | User selected recommended option (`AD-008`). | y |
| Tab bar (`Overview`, `Stats`, `Evolution`, `Moves`) | `Stats` active by default showing Base Stats, Pokédex Entry (`Abilities` + `Weakness`), and Evolution Chain; clicking `Overview`/`Stats`/`Evolution` focuses/filters sections and `Moves` shows Coming Soon | User selected recommended option (`AD-008`). | y |
| `Listen Cry`, `BASE EXP`, and `WEAKNESS` | Compute `2×` weaknesses from `pokemon.types`; `Listen Cry` plays PokéAPI `.ogg` cry with error fallback; `BASE EXP` shows fallback (`—`) | User selected recommended option (`AD-008`). | y |
| Heart icon (`♥` / `♡`) in header and hero card | Wired to existing `TeamContext` (`togglePokemon`) / `onToggleTeam` | Matches `mondex-layout-redesign` heart integration. | y |

**Open questions:** none - all resolved or logged above (required before the spec is confirmed).

---

## User Stories

### P1: Detail Header, Hero Card & Interactive Controls ⭐ MVP

**User Story**: As a Trainer, I want the `/pokemon/[idOrSlug]` page to display the cybernetic detail header, glowing type-tinted hero card, and interactive controls (back, team heart, shiny toggle, listen cry) so that it matches the reference capture.

**Why P1**: Establishes the primary visual frame and interactive controls of the Pokémon detail screen.

**Acceptance Criteria** (each line is one EARS pattern):

1. WHEN a user visits `/pokemon/[idOrSlug]` THEN the system SHALL render the dark cybernetic detail layout matching `.specs/features/pokemon-detail-redesign/captures/detail-mobile.jpg` at mobile/capture width (`576x1024`) without the global `MONDEX` top navbar (`AD-008`), while keeping `BottomNav`.
2. The system SHALL render the detail top bar with a back link (`<` + `POKÉDEX • #0025` / `#0025 • PIKACHU`) linking to `/`, a heart team-toggle button, a shiny toggle button (`✨`), and a `Listen Cry` button.
3. WHEN a user clicks the shiny toggle button (`✨`) THEN the system SHALL toggle shiny artwork mode on the hero Pokémon image.
4. WHEN a user clicks `Listen Cry` THEN the system SHALL attempt to play `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/{id}.ogg` via `Audio` (with a safe fallback notice if audio playback is unavailable).
5. The system SHALL render the glowing type-tinted hero card with centered artwork, `#0025 • Pikachu` title, genus (`Mouse Pokémon`), heart toggle, type pill (`ELECTRIC`), `CAUGHT ✓`, gender icons (`♂ ♀`), and 3 measurement pills (`HEIGHT`, `WEIGHT`, `BASE EXP`).
6. WHEN a user clicks the heart toggle button THEN the system SHALL add or remove the Pokémon from `Meu Time` / `Teams` (or call `onToggleTeam` when provided).

**Independent Test**: Visit `/pokemon/pikachu`, verify detail header, hero card measurements, shiny toggle, heart toggle, and `Listen Cry`.

---

### P1: Tabs, Rainbow Base Stats, Pokédex Entry (Abilities + Weakness) & Evolution Chain ⭐ MVP

**User Story**: As a Trainer, I want to view the 4-tab bar (`Overview`, `Stats`, `Evolution`, `Moves`), rainbow `BASE STATS` bars, `POKÉDEX ENTRY` with `ABILITIES` and `WEAKNESS`, and horizontal `EVOLUTION CHAIN` so that all Pokémon details match the reference capture.

**Why P1**: Presents all core Pokémon stats, lore, weaknesses, and evolutions in the redesigned format.

**Acceptance Criteria** (each line is one EARS pattern):

1. The system SHALL render the 4-tab bar (`Overview`, `Stats`, `Evolution`, `Moves`) with `Stats` active by default showing `BASE STATS`, `POKÉDEX ENTRY`, and `EVOLUTION CHAIN`.
2. WHEN a user clicks `Moves` THEN the system SHALL display a localized `"Coming soon"` (`"Em breve"`) panel (`AD-008`).
3. WHEN a user clicks `Overview`, `Stats`, or `Evolution` THEN the system SHALL highlight that tab and display the corresponding content (with `Stats` showing all three main cards: `BASE STATS`, `POKÉDEX ENTRY`, `EVOLUTION CHAIN`).
4. The system SHALL render `BASE STATS` with `Total: {total}` and 6 rainbow-gradient progress bars (`HP`, `ATK`, `DEF`, `SP. ATK`, `SP. DEF`, `SPD`) with `role="progressbar"`.
5. The system SHALL render `POKÉDEX ENTRY` with `flavorText` (or `flavorFallbackNotice` when null), `ABILITIES` (showing `Primary` or `Hidden` label), and `WEAKNESS` computing `2×` weak types from `pokemon.types`.
6. The system SHALL render `EVOLUTION CHAIN` as a horizontal chain of cards (`#0172 Pichu` → condition label → `#0025 Pikachu` highlighted → condition label → `#0026 Raichu`), linking synced nodes to `/pokemon/[slug]` and marking unsynced nodes with `unsyncedBadge`.

**Independent Test**: Verify `Stats` tab shows 6 rainbow stat bars, `POKÉDEX ENTRY` with `Primary`/`Hidden` abilities and computed `GROUND (2×)` weakness for Electric, `EVOLUTION CHAIN` links, and `Moves` tab shows Coming Soon.

---

## Edge Cases

- IF `pokemon.flavorText` is null or empty THEN the system SHALL render `dictionary.detail.flavorFallbackNotice`.
- IF `pokemon.evolutionChain` is null THEN the system SHALL render `dictionary.detail.noEvolution`.
- IF `Audio` is unavailable or `play()` rejects when clicking `Listen Cry` THEN the system SHALL fail silently or show a non-blocking fallback without throwing an unhandled error.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| DET-01 | P1: Detail Header, Hero Card & Interactive Controls | Implemented | Verified |
| DET-02 | P1: Tabs, Rainbow Base Stats, Pokédex Entry (Abilities + Weakness) & Evolution Chain | Implemented | Verified |

**Coverage:** 2 total, 2 mapped to tasks, 0 unmapped

---

## Differences from the source

| Source shows | Product shows | Confirmed |
| ------------ | ------------- | --------- |
| `BASE EXP: 112` and `Moves` tab content | `BASE EXP` shows fallback (`—`) when not in DTO and `Moves` tab shows `"Coming soon"` (`AD-008`) | y - AD-008 |

## Sources

- ![detail-mobile](captures/detail-mobile.jpg) - binding - Dark cybernetic Pokémon detail screen: top `< POKÉDEX • #0025` header with heart/shiny/`Listen Cry`, glowing type-tinted hero card with measurements, 4-tab bar (`Overview`/`Stats`/`Evolution`/`Moves`), rainbow `BASE STATS`, `POKÉDEX ENTRY` (`ABILITIES` + `WEAKNESS`), and horizontal `EVOLUTION CHAIN`.

---

## Success Criteria

- [ ] `detail-mobile.jpg` layout is faithfully reproduced at `576x1024` and verified by the screens sub-agent.
- [ ] All unit tests (`apps/web`), `next build`, and `eslint` pass.
