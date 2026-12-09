# mondex-layout-redesign verification

**Verdict**: PASS
**Proofs**: `proofs.md` at 717fdd5
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `catalog-pokemon.aggregate.spec.ts` `includes base stats in summary DTO for catalog cards` | yes |
| C2 | `request.spec.ts` `keeps pt-BR and en dictionaries completely aligned across all keys and 18 types` | yes |
| C3 | `navbar.spec.tsx` `renders MONDEX header, notification popover, trainer pill, and bottom nav with scanner modal` | yes |
| C4 | `catalog-view.spec.tsx` `renders MonDex redesign with Dex banner, Featured card stats, 2-col browse cards, and heart team toggle` | yes (closed by `717fdd5`) |
| C5 | `browser captures/home-mobile.running.png` | yes (closed by `717fdd5`) |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| C4's test passes without proving 6 stat bars, browse card stats, 2-column grid, mic modal, shiny card indicator, or team-full feedback | `apps/web/src/features/catalog/components/catalog-view.spec.tsx:210-261` only checks `534` on Featured, `EXPLORAR POKÉMON`, `SCAN` modal, `Shiny` `aria-pressed`, and `onToggleTeam` mock | Assert all 6 stat bars (`HP`, `ATK`, `DEF`, `SP. ATK`, `SP. DEF`, `SPD`), `ul.grid-cols-2`, browse card `HP` + secondary stat, mic button modal, shiny badge/class on cards, and team-full alert when `slotCount === 6` | `717fdd5` (C4) |
| Catalog `loadError` card has no retry link | `spec.md` Edge Cases requires a retry link; `apps/web/src/features/catalog/components/catalog-view.tsx:72-80` renders only `errorTitle` and `errorDescription` (throwaway probe at `9891e7e` found 0 links/buttons) | Add a retry `<Link href="/">` (or retry action) to the `loadError` card in `catalog-view.tsx` and cover it with a unit test in `catalog-view.spec.tsx` | `717fdd5` (C4) |
| C5 is unjudged and `home-mobile.running.png` has mobile layout truncation/wrapping vs `home-mobile.jpg` | `proofs.md:14` (`not judged (screens.md)`); `captures/home-mobile.running.png` truncates search placeholder (`Search Pokémon, Type, Abi`), truncates card title/type (`Chariz...`, `FIRE • ...`), and wraps `HP 78 •\nSPD 100` and `Evolution:\nLevel 36` | Adjust mobile spacing/typography so search placeholder, card titles/badges, card stats, and Featured footer match `home-mobile.jpg` without truncation/wrapping at `390x844`, then re-capture and produce `screens.md` | `717fdd5` (C5) |
