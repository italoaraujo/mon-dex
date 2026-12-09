# MonDex Layout Redesign Specification

**Approved**: 2026-12-08 - user: "Aprovado, pode iniciar."

## Problem Statement

The current MonDex web interface uses a generic light/dark SaaS layout with a plain red hero banner and standard vertical cards. The user wants the MonDex system layout redesigned to match the dark cybernetic Pokédex interface shown in the binding reference capture (`captures/home-mobile.jpg`), while preserving existing catalog, team, auth, and bilingual (`pt-BR` / `en`) functionality.

## Goals

- [ ] Match the visual hierarchy, dark neon color palette, card composition, typography, and navigation structure of `captures/home-mobile.jpg` on mobile viewports (`390px–430px`) and scale cleanly to desktop (`>= 1024px`).
- [ ] Enrich `PokemonSummaryDto` with base stats (`hp`, `attack`, `defense`, `specialAttack`, `specialDefense`, `speed`, `total`) so both the Featured Pokémon card and Browse Pokémon cards render real stats from PostgreSQL.
- [ ] Keep all existing workflows (search, type filter, pagination, detail navigation, team toggle, auth, language switch) functional without regressions.

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
| ------- | ------ |
| Real camera / QR Pokémon scanner backend | User chose a "Coming soon" modal/notice for `SCAN` and `Scanner` tab while keeping the exact UI controls. |
| Real voice recognition / Web Speech API | User chose a "Coming soon" modal/notice for the search microphone button while keeping the icon in the search bar. |
| Real National Dex 1025 sync & Trainer XP/Level backend | User chose to keep the visual numbers (`Kanto Dex: 151 / 151 • National: 642 / 1025`, `Trainer Level 34`, `CAUGHT ✓`) as styled visual elements until a future Catch/Profile feature is built. |
| Redesign of `/pokemon/[idOrSlug]`, `/team`, `/auth/*` internal layouts beyond shared dark shell & navigation | Scope is the main MonDex layout, header, bottom navigation, and catalog/home screen shown in the capture; other pages inherit the shared dark theme and navigation shell. |

---

## Assumptions & Open Questions

Every ambiguity is resolved or recorded here - nothing is left silently unclear.

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Mocked vs. real backend stats for `Kanto Dex`, `National`, `Trainer Level 34`, `CAUGHT ✓` | Keep visual values (`151 / 151`, `642 / 1025`, `Level 34`, `CAUGHT ✓`) as styled UI elements | User selected keeping numbers/elements exactly as in the image until backend tracking exists. | y |
| `SCAN` button, `Scanner` center tab, and Microphone icon behavior | Render exact controls and open a localized "Em breve / Coming soon" notice/modal on click | User selected keeping the controls with a simple coming-soon notice to preserve the layout. | y |
| Desktop responsiveness (`>= 1024px`) | Faithful 2-column grid + bottom nav on mobile; expands to 3–4 columns on desktop within the dark cybernetic shell | User selected responsive layout expanding grid on desktop. | y |
| Interface language (`pt-BR` / `en`) | Keep existing bilingual support (`pt-BR` default, `en` matching capture labels verbatim) | User selected keeping bilingual support with exact capture copy in `en`. | y |
| Card heart icon (`♡` / `♥`) action | Wire heart button on cards and Featured card to existing `Meu Time` / `Teams` toggle (`TeamToggleButton` logic) | Reuses existing dual-mode team persistence (`localStorage` + API) without inventing a separate favorites store. | y |
| Default theme | Dark cybernetic theme (`#0b0f17` base) as default, keeping `ThemeSwitcher` accessible in Profile/settings or header | Matches the dark-first capture while preserving theme switching capability. | y |
| `Pokémon of the Day` selection | Deterministic daily pick from the loaded catalog (preferring Charizard `#6` when present, or seeded by current date) fetched with full detail/stats | Ensures `Pokémon of the Day` always renders real stats and `Evolution: Level 36` (or first evolution level) when available. | y |

**Open questions:** none - all resolved or logged above (required before the spec is confirmed).

---

## User Stories

### P1: Cybernetic MonDex Shell, Header, Dex Progress & Bottom Navigation ⭐ MVP

**User Story**: As a Trainer, I want the MonDex app shell to feature the glowing `MONDEX` header, notification bell, trainer level pill, Dex Progress banner, and bottom navigation bar so that the interface matches the reference design.

**Why P1**: Defines the persistent visual frame, navigation, and brand identity of the entire application.

**Acceptance Criteria** (each line is one EARS pattern):

1. WHEN a user visits `/` THEN the system SHALL render the dark cybernetic layout (`#0b0f17` background) matching `.specs/features/mondex-layout-redesign/captures/home-mobile.jpg` at mobile viewport (`390x844`).
2. The system SHALL display the top header with the glowing cyan/red Pokéball icon and `MONDEX` wordmark on the left, and the notification bell button and `Trainer` / `Level 34` profile pill on the right.
3. WHEN a user clicks the notification bell button THEN the system SHALL toggle a lightweight popover showing `"No new notifications"` (or `"Sem novas notificações"` in `pt-BR`).
4. WHEN a user clicks the `Trainer / Level 34` profile pill OR the `Profile` bottom-nav item THEN the system SHALL navigate to `/auth/sign-in` (or show the signed-in user's name/email and sign-out/settings controls including language and theme switchers).
5. The system SHALL render the Dex Progress banner below the header with the cyan-to-red gradient border, displaying `Kanto Dex: 151 / 151 • National: 642 / 1025` (localized in `pt-BR`) and the dual-tone progress bar.
6. The system SHALL render the fixed bottom navigation bar with 5 items (`Home`, `MonDex`, elevated center `Scanner`, `Teams`, `Profile`), highlighting `MonDex` on `/` and `Teams` on `/team`.
7. WHEN a user clicks `Home` or `MonDex` in the bottom navigation THEN the system SHALL navigate to `/`.
8. WHEN a user clicks `Teams` in the bottom navigation THEN the system SHALL navigate to `/team`.
9. WHEN a user clicks the center `Scanner` button in the bottom navigation OR the `SCAN` button next to the search bar OR the microphone icon inside the search bar THEN the system SHALL open a localized `"Coming soon"` (`"Em breve"`) modal dialog with a close button.

**Independent Test**: Open `/` at `390x844` and `1280x800`, verify header, Dex Progress banner, bottom nav links, notification popover, and coming-soon modal.

---

### P1: Search Bar, Type Filter Pills & Featured "Pokémon of the Day" ⭐ MVP

**User Story**: As a Trainer, I want to search Pokémon, filter by type pills (including a Shiny visual toggle), and inspect the Featured "Pokémon of the Day" card with base stats so that I can explore Pokémon in the exact layout of the reference.

**Why P1**: Core discovery experience and centerpiece visual section of the home screen.

**Acceptance Criteria** (each line is one EARS pattern):

1. WHEN a user submits a query in the search input (`Search Pokémon, Type, Ability, No. ...`) THEN the system SHALL update the URL `?search=` parameter and filter the Browse Pokémon grid via the backend catalog API.
2. The system SHALL render the horizontal scrollable row of colored type filter pills (`Fire`, `Water`, `Electric`, `Grass`, `Ghost`, `Dark`, `Dragon`, plus `Shiny` and remaining synced types) with icons and type-colored borders.
3. WHEN a user clicks a type filter pill THEN the system SHALL update `?type=` in the URL and highlight the active pill; clicking an active type pill again SHALL clear the type filter.
4. WHEN a user clicks the `Shiny` pill THEN the system SHALL toggle shiny artwork mode on displayed Pokémon cards (using `shiny` sprite URL when available or a visual shiny indicator badge).
5. WHILE no search or type filter is active on page 1, the system SHALL render the `POKÉMON OF THE DAY` (`Featured`) section displaying the featured Pokémon's 4-digit padded number (`#0006 • Charizard`), heart toggle button, type pills, `CAUGHT ✓` badge, 6 rainbow-gradient base stat bars (`HP`, `ATK`, `DEF`, `SP. ATK`, `SP. DEF`, `SPD`), `Base Stat Total` and `Evolution` footer, and official artwork on the right.
6. WHEN a user clicks the Featured Pokémon card's artwork or title THEN the system SHALL navigate to `/pokemon/[slug]`.

**Independent Test**: Search for a Pokémon, click a type pill, toggle `Shiny`, and verify the `Pokémon of the Day` card renders 6 stat bars, total, and links to `/pokemon/[slug]`.

---

### P1: Browse Pokémon 2-Column Mobile / Responsive Grid with Stats & Heart Toggle ⭐ MVP

**User Story**: As a Trainer, I want to browse Pokémon in a type-tinted 2-column grid on mobile (expanding to 3–4 columns on desktop) showing `#0025`, name, type badges, two key stats, artwork, and a heart toggle so that the catalog matches the reference cards.

**Why P1**: Replaces the old catalog grid with the new dark cybernetic card design and real stats.

**Acceptance Criteria** (each line is one EARS pattern):

1. The system SHALL include `stats` (`hp`, `attack`, `defense`, `specialAttack`, `specialDefense`, `speed`, `total`) in `PokemonSummarySchema` and return it from `GET /api/v1/catalog/pokemons`.
2. The system SHALL render the `BROWSE POKÉMON` header with a `View All ->` link that resets active filters (`/`).
3. WHEN viewing on mobile (`< 640px`), the system SHALL render `BROWSE POKÉMON` cards in a 2-column grid (`grid-cols-2`), expanding to 3 columns on `lg` and 4 columns on `xl`.
4. The system SHALL render each `PokemonCard` with a type-tinted dark gradient background and border, 4-digit zero-padded number (`#0025`), name, uppercase type badges (`GHOST • POISON`), heart toggle button (`♡` / `♥`) in the top-right, two primary stats (`HP` and highest secondary stat such as `SPD`, `ATK`, or `DEF`) at the bottom-left, and artwork on the right.
5. WHEN a user clicks the heart toggle button on any card (or Featured card) THEN the system SHALL add or remove that Pokémon from `Meu Time` / `Teams` and update the heart icon state (`♥` filled red when in team, `♡` outline when not) without navigating away.
6. IF `Meu Time` already has 6 Pokémon and the user clicks `♡` on a 7th Pokémon THEN the system SHALL display the team-full feedback message without adding the Pokémon.

**Independent Test**: Verify `GET /api/v1/catalog/pokemons` returns `stats`, cards render in 2 columns at `390px` and 4 columns at `1280px`, and clicking `♡` updates the team state.

---

## Edge Cases

- IF the catalog API fails to load THEN the system SHALL render a styled dark error card with a retry link while keeping the header and bottom navigation intact.
- IF a search or type filter returns zero Pokémon THEN the system SHALL render a styled dark empty-state card with a reset filters button.
- WHEN the viewport width is `390px` THEN the system SHALL prevent horizontal page overflow (`scrollWidth <= clientWidth`), keeping type filter pills horizontally scrollable inside their own container.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| UI-01 | P1: Cybernetic MonDex Shell, Header, Dex Progress & Bottom Navigation | Implemented | Verified |
| UI-02 | P1: Search Bar, Type Filter Pills & Featured "Pokémon of the Day" | Implemented | Verified |
| UI-03 | P1: Browse Pokémon 2-Column Mobile / Responsive Grid with Stats & Heart Toggle | Implemented | Verified |
| API-01 | P1: Browse Pokémon 2-Column Mobile / Responsive Grid with Stats & Heart Toggle | Implemented | Verified |

**Coverage:** 4 total, 4 mapped to tasks, 0 unmapped

---

## Differences from the source

| Source shows | Product shows | Confirmed |
| ------------ | ------------- | --------- |
| `PT/EN` and `Light/Dark` controls not visible in mobile capture | Accessible in Profile / header menu while keeping mobile header identical to capture | y - AD-006 |
| Desktop layout not shown in mobile capture | Responsive 3–4 column grid on desktop (`>= 1024px`) preserving the same dark cybernetic cards and shell | y - AD-007 |

## Sources

- ![home-mobile](captures/home-mobile.jpg) - binding - Dark cybernetic MonDex mobile layout: glowing header, Dex Progress banner, search + SCAN bar, type filter pills, Pokémon of the Day card with 6 stat bars, 2-column Browse Pokémon grid, and 5-item bottom navigation bar.

---

## Success Criteria

- [ ] `home-mobile.jpg` layout is faithfully reproduced at `390x844` with zero horizontal overflow and verified by the screens sub-agent.
- [ ] All unit tests (`apps/web`, `libs/catalog`, `libs/shared`) and production build pass.
