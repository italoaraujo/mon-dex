# pokemon-detail-redesign verification

**Verdict**: PASS
**Proofs**: `proofs.md` at `97ab20e`
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `apps/web/src/i18n/request.spec.ts` `keeps pt-BR and en dictionaries completely aligned across all keys and 18 types` | yes |
| C2 | `apps/web/src/components/layout/navbar.spec.tsx` `hides global Navbar on /pokemon/* detail routes` | yes |
| C3 | `apps/web/src/features/catalog/components/pokemon-detail-view.spec.tsx` `renders cybernetic detail layout with hero, tabs, 6 rainbow stats, abilities, weakness, and evolution chain` | yes (closed by `97ab20e`) |
| C4 | `browser captures/detail-mobile.running.png` (`screens.md`) | yes (closed by `97ab20e`) |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| C3 test does not verify `Listen Cry` URL/`Audio.play()`, shiny artwork effect, `Overview`/`Evolution` tab switching, back link, or heart team toggle | `apps/web/src/features/catalog/components/pokemon-detail-view.spec.tsx:168-191` clicks `Listen Cry` without spying on `Audio`, checks `aria-pressed` on `Shiny` without asserting image/indicator change, and only clicks `Moves` tab | Assert `Audio` cry URL (`.../25.ogg`) and `play()` call/error handling, hero shiny state change, `Overview`/`Stats`/`Evolution`/`Moves` tab states, back link `href="/"`, and heart team toggle in `pokemon-detail-view.spec.tsx` | `97ab20e` (C3) |
| Non-Electric Pokémon type badges hardcode the `⚡` lightning icon | `apps/web/src/features/catalog/components/pokemon-detail-view.tsx:256` renders `⚡ {badge.name}` unconditionally; throwaway boundary test on `Swampert` (`water`/`ground`) rendered `"⚡ Water"` | Render type-appropriate icon or omit `⚡` for non-electric types in `pokemon-detail-view.tsx` and add a non-electric dual-type test | `97ab20e` (C3) |
| C4 mobile capture diverges from `captures/detail-mobile.jpg` on 3 layout items | `.specs/features/pokemon-detail-redesign/screens.md:9,18,27,28` (`WEAKNESS` stacked below `ABILITIES`, `EVOLUTION CHAIN` scrolled off `576x1024` viewport, extra `✨` badge in hero top-right) | Align `POKÉDEX ENTRY` 2-column grid at `576px`, tighten vertical spacing so `EVOLUTION CHAIN` is visible above `BottomNav`, and re-capture `captures/detail-mobile.running.png` | `97ab20e` (C4) |
