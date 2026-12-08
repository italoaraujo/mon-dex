# MonDex Pokédex Specification

**Approved**: 2026-12-07 - user: "Faça a fazer fase  1"

## Problem Statement

Treinadores precisam consultar Pokémon, estatísticas, habilidades e cadeias evolutivas com baixa latência, sem depender da disponibilidade ou dos limites de taxa da PokéAPI em cada requisição. Além disso, o sistema deve permitir montar e persistir um time de até 6 Pokémon tanto para visitantes anônimos quanto para usuários autenticados com sincronização entre dispositivos e suporte a múltiplos idiomas (`pt-BR` e `en`).

## Goals

- [x] Persistir o catálogo oficial da PokéAPI (1ª Geração inicial: #1–#151) no PostgreSQL local via rotina idempotente, mantendo 100% das consultas de usuário servidas localmente.
- [x] Entregar listagem paginada com busca por nome/número, filtro por tipo e página de detalhes com stats e cadeia evolutiva em Next.js App Router e NestJS modular monolith.
- [x] Suportar "Meu Time" (até 6 Pokémon únicos em slots 1–6) via `localStorage` para visitantes e via Better Auth + PostgreSQL para contas autenticadas com merge automático pós-login.
- [x] Garantir suporte multi-idioma (`pt-BR` padrão e `en`) sem prefixo de idioma nas URLs e com fallback automático para `en`.

## Out of Scope

Explicitamente fora de escopo no MVP para manter foco arquitetural e evitar expansão de escopo.

| Feature | Reason |
| --- | --- |
| Lista ilimitada de "Favoritos" separada | Escopo fechado apenas em "Meu Time" (slots 1–6) para concentrar invariantes de domínio em um único agregado |
| Login social OAuth (Google/GitHub) | Autenticação inicial usa E-mail + Senha via Better Auth; provedores sociais ficam para evolução futura |
| Botão/Painel Admin na UI para disparar sync | Sincronização exposta apenas via CLI/target Nx e endpoint REST autenticado por `X-Sync-Key` |
| Chamadas em tempo de execução à PokéAPI em leituras de usuário | Leituras de catálogo e detalhes consultam exclusivamente o PostgreSQL local |
| Mecânicas de batalha, cálculo de dano ou movesets completos | Foco do MVP em catálogo, detalhes, cadeia evolutiva e gerenciamento de time |

---

## Assumptions & Open Questions

Todas as dimensões de requisitos implícitos e decisões arquiteturais estão fechadas abaixo.

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Input validation & bounds | Schemas Zod compartilhados em `libs/shared` (`nestjs-zod`) validam paginação (`page >= 1`, `1 <= limit <= 60`), `pokemonId` inteiro positivo, busca (`max 80` chars) e slugs | Garante contrato único entre `apps/api` e `apps/web` e rejeita entradas malformadas com HTTP 400 | y |
| Failure / partial-failure states | Sync faz upsert transacional por Pokémon; falhas tardias preservam Pokémon já persistidos e retornam HTTP 502 sanitizado | Evita perda total do progresso de sincronização em instabilidades parciais da PokéAPI | y |
| Idempotency / retry / duplicate handling | Upsert por ID/slug natural no PostgreSQL; cliente HTTP PokéAPI aplica backoff exponencial (até 3 tentativas) em HTTP 429/5xx; time rejeita duplicatas | Permite re-executar sincronizações com segurança sem duplicar registros nem violar integridade | y |
| Auth boundaries & rate limits | Leitura de catálogo é pública; `POST /api/v1/catalog/sync` exige `X-Sync-Key` (`timingSafeEqual`) + throttle estrito; rotas `/api/v1/trainer/team*` exigem sessão Better Auth | Protege operações custosas contra abuso público e isola dados de time por treinador autenticado | y |
| Concurrency / ordering | Mutex single-flight impede dois syncs simultâneos (`HTTP 409`); listagem ordena por `id ASC`; slots do time compactados de `1` a `6` | Evita condições de corrida no banco e mantém ordenação determinística na UI e API | y |
| Data lifecycle / expiry | Dados do catálogo permanecem até novo sync; sessões Better Auth expiram em 7 dias com cookie HTTP-only; time guest persiste em `localStorage` até merge | Equilibra persistência offline do visitante com ciclo de vida seguro de sessões no PostgreSQL | y |
| Observability | Logger estruturado NestJS com registro de duração, contagem e falhas na tabela `catalog.sync_logs` sem vazar stack traces ao cliente | Facilita diagnóstico de sincronizações e erros mantendo respostas HTTP sanitizadas | y |
| External-dependency failure | Leituras de usuário nunca chamam a PokéAPI; apenas o pipeline de sync acessa `pokeapi.co` com timeout de 10s e pool de 5 conexões | Impede indisponibilidade externa de degradar navegação e busca dos usuários | y |
| State-transition integrity | `TrainerTeam` valida máximo de 6 slots, ausência de duplicatas, remoção com compactação e reordenação com conjunto idêntico de IDs | Mantém invariantes de domínio protegidas dentro do Aggregate Root (`tactical-ddd`) | y |
| Adaptador HTTP & nós não sincronizados | NestJS usa Express para integração nativa ao `@thallesp/nestjs-better-auth`; evoluções #152+ aparecem com `isSynced: false` | Evita incompatibilidade de cookies/middleware e evita links quebrados em cadeias cross-gen (Agent's Discretion) | y |

**Open questions:** none - all resolved during discovery.

---

## User Stories

### P1: Sincronização Idempotente da PokéAPI para PostgreSQL Local

**User Story**: As an operator, I want to synchronize Generation 1 Pokémon from PokéAPI into local PostgreSQL so that all user browsing runs locally with zero runtime dependency on external APIs.

**Why P1**: Sem a carga inicial persistida no PostgreSQL local, nenhum catálogo ou time pode ser consultado.

**Acceptance Criteria**:

1. WHEN the sync CLI command or POST /api/v1/catalog/sync is invoked with a valid X-Sync-Key and range 1..151 THEN the system SHALL fetch Pokémon, species, types, abilities, base stats, sprites, and evolution chains from PokéAPI and persist them idempotently in the catalog PostgreSQL schema.
2. WHEN a sync range is re-executed for already persisted Pokémon IDs THEN the system SHALL upsert existing records without creating duplicate Pokémon, types, abilities, evolution chains, or locale translations.
3. IF POST /api/v1/catalog/sync is called with a missing or invalid X-Sync-Key header THEN the system SHALL reject the request with HTTP 401 Unauthorized without calling PokéAPI.
4. IF a catalog sync job is already running WHEN another sync request arrives THEN the system SHALL return HTTP 409 Conflict with error code CATALOG_SYNC_IN_PROGRESS.
5. IF PokéAPI returns an upstream error or times out after retry attempts during sync THEN the system SHALL preserve previously committed Pokémon records and return HTTP 502 Bad Gateway with a sanitized error payload.

**Independent Test**: Executar `nx run api:sync -- --from=1 --to=151` (ou `POST /api/v1/catalog/sync` com `X-Sync-Key`) e confirmar 151 registros no schema `catalog` sem duplicação ao re-executar.

---

### P1: Listagem Paginada, Busca e Filtro por Tipo no Catálogo Local

**User Story**: As a trainer, I want to browse paginated Pokémon from the local database with search by name or number and filtering by type so that I can quickly find any Pokémon.

**Why P1**: É o fluxo principal de entrada e navegação da Pokédex.

**Acceptance Criteria**:

1. WHEN a client requests GET /api/v1/pokemons with page, limit, and locale parameters THEN the system SHALL return paginated Pokémon ordered by Pokédex number ascending from PostgreSQL without making external HTTP requests to PokéAPI.
2. WHEN a client provides a search query by name substring or Pokédex number THEN the system SHALL return only matching Pokémon from PostgreSQL.
3. WHEN a client filters by a type slug THEN the system SHALL return only Pokémon associated with that type, combinable with the search query.
4. IF a client passes invalid pagination or filter parameters such as page below 1 or limit above 60 THEN the system SHALL return HTTP 400 Bad Request with structured Zod validation errors.
5. WHEN a user opens the home page "/" in the browser THEN the web app SHALL render the paginated Pokémon grid with number, official artwork, name, localized type badges, search input, and type selector.

**Independent Test**: Abrir `/`, filtrar por tipo "Fogo"/"Fire", buscar por "char" ou "25" e navegar entre páginas validando que nenhuma requisição externa vai para `pokeapi.co`.

---

### P1: Página de Detalhes do Pokémon e Cadeia Evolutiva

**User Story**: As a trainer, I want to inspect a Pokémon's detailed stats, types, abilities, and clickable evolution chain so that I can evaluate it for my team.

**Why P1**: Completa a jornada de consulta detalhada da Pokédex.

**Acceptance Criteria**:

1. WHEN a client requests GET /api/v1/pokemons/:idOrSlug THEN the system SHALL return full Pokémon details from PostgreSQL including localized flavor text, height, weight, localized types, localized abilities with hidden flag, all 6 base stats plus total, and the complete evolution chain tree.
2. IF a requested Pokémon ID or slug does not exist in PostgreSQL THEN the system SHALL return HTTP 404 Not Found with error code CATALOG_POKEMON_NOT_FOUND without querying PokéAPI.
3. WHILE rendering an evolution chain node whose species ID is not yet synced in PostgreSQL, the system SHALL mark isSynced as false and render a non-clickable unsynced badge instead of a broken link.
4. WHEN a user clicks a synced species node in the evolution chain on "/pokemon/[idOrSlug]" THEN the web app SHALL navigate to that species' detail page.

**Independent Test**: Navegar para `/pokemon/1` (Bulbasaur), inspecionar barras de stats, habilidades e clicar em Ivysaur/Venusaur na cadeia evolutiva navegando até `/pokemon/2` e `/pokemon/3`.

---

### P1: "Meu Time" (Visitante Local + Conta Autenticada com Merge)

**User Story**: As a trainer, I want to assemble a team of up to 6 unique Pokémon anonymously in my browser and optionally create an account to persist and sync my team across devices.

**Why P1**: Entrega a funcionalidade de coleção persistida com acesso livre inicial e sincronização multi-dispositivo autenticada.

**Acceptance Criteria**:

1. WHILE a user is not signed in, WHEN the user adds or removes Pokémon in "Meu Time" THEN the web app SHALL persist up to 6 unique Pokémon in localStorage under slots 1..6 and display the local-storage status badge.
2. WHEN a visitor registers via Better Auth email and password or signs in with valid credentials THEN the system SHALL create an HTTP-only session backed by the identity PostgreSQL schema.
3. WHILE a user is authenticated, WHEN the user adds, removes, or reorders Pokémon in "Meu Time" THEN the system SHALL persist the team in the trainer PostgreSQL schema enforcing at most 6 slots and zero duplicate Pokémon IDs.
4. IF a user attempts to add a 7th Pokémon to "Meu Time" THEN the system SHALL reject the operation with HTTP 422 Unprocessable Entity and code TEAM_FULL in authenticated mode and prevent addition with a clear message in guest mode.
5. IF a user attempts to add a Pokémon already present in "Meu Time" THEN the system SHALL reject the operation with HTTP 409 Conflict and code TEAM_DUPLICATE_POKEMON in authenticated mode and prevent duplicate addition in guest mode.
6. WHEN a visitor with Pokémon stored in guest localStorage signs up or signs in THEN the system SHALL merge non-duplicate synced guest Pokémon into the authenticated user's remaining free team slots up to 6 total, clear guest localStorage, and display the account-synced badge.

**Independent Test**: Adicionar Pokémon como visitante, tentar adicionar duplicata e 7º Pokémon, criar conta via Better Auth e confirmar que o time foi mesclado e persiste no PostgreSQL após recarregar a página.

---

### P2: Suporte Multi-Idioma sem Prefixo de Rota (PT-BR e EN)

**User Story**: As a trainer, I want to switch the application language between Portuguese (Brazil) and English without changing URLs so that I can read interface labels and Pokémon metadata in my preferred language.

**Why P2**: Melhora a experiência internacional mantendo URLs limpas e reaproveitando dados localizados da PokéAPI com fallback seguro.

**Acceptance Criteria**:

1. The system SHALL keep all frontend URLs free of locale prefixes and resolve the active locale from the MONDEX_LOCALE cookie defaulting to "pt-BR".
2. WHEN a user switches the language selector between "pt-BR" and "en" THEN the web app SHALL update the MONDEX_LOCALE cookie and re-render UI labels, type names, ability descriptions, and Pokémon flavor texts in the chosen locale without changing the URL path.
3. IF a Pokémon flavor text or ability description lacks a translation in the requested locale in PokéAPI data THEN the system SHALL fall back to the "en" translation.

**Independent Test**: Alternar o seletor de idioma de `pt-BR` para `en` em `/` e `/pokemon/25`, verificando que a URL permanece idêntica e os textos/tipos atualizam imediatamente.

---

## Edge Cases

- IF a guest user has 4 Pokémon in `localStorage` and signs into an account that already has 4 Pokémon (with 1 overlap) THEN the system SHALL merge only the first 2 non-duplicate guest Pokémon to reach 6 slots and report skipped overflow/duplicate counts without failing login.
- IF an authenticated user calls `/api/v1/trainer/team/members` with a `pokemonId` not synced in `catalog` THEN the system SHALL return HTTP 404 Not Found with code `CATALOG_POKEMON_NOT_FOUND`.
- IF a guest user stores tampered or non-JSON data in `localStorage` under `mondex.guestTeam.v1` THEN the web app SHALL reset safely to an empty team without crashing rendering.
- IF `MONDEX_LOCALE` cookie contains an unsupported value THEN the system SHALL sanitize and fall back to `pt-BR`.
- IF a PokéAPI species has zero `pt-BR` flavor text entries THEN the sync pipeline SHALL persist available `en` entries so reads in `pt-BR` deterministically fall back to `en`.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| SYNC-01 | P1: Sincronização Idempotente da PokéAPI | Phase 2 | In Design |
| SYNC-02 | P1: Sincronização Idempotente da PokéAPI | Phase 2 | In Design |
| SYNC-03 | P1: Sincronização Idempotente da PokéAPI | Phase 2 | In Design |
| CAT-01 | P1: Listagem Paginada, Busca e Filtro por Tipo | Phase 2 & 4 | In Design |
| CAT-02 | P1: Listagem Paginada, Busca e Filtro por Tipo | Phase 2 & 4 | In Design |
| CAT-03 | P1: Listagem Paginada, Busca e Filtro por Tipo | Phase 2 & 4 | In Design |
| CAT-04 | P1: Página de Detalhes e Cadeia Evolutiva | Phase 2 & 4 | In Design |
| CAT-05 | P1: Página de Detalhes e Cadeia Evolutiva | Phase 2 & 4 | In Design |
| TEAM-01 | P1: "Meu Time" (Visitante + Conta Autenticada) | Phase 3 & 5 | In Design |
| TEAM-02 | P1: "Meu Time" (Visitante + Conta Autenticada) | Phase 3 & 5 | In Design |
| TEAM-03 | P1: "Meu Time" (Visitante + Conta Autenticada) | Phase 3 & 5 | In Design |
| AUTH-01 | P1: "Meu Time" (Visitante + Conta Autenticada) | Phase 3 & 5 | In Design |
| AUTH-02 | P1: "Meu Time" (Visitante + Conta Autenticada) | Phase 3 & 5 | In Design |
| I18N-01 | P2: Suporte Multi-Idioma (PT-BR e EN) | Phase 4 | In Design |
| I18N-02 | P2: Suporte Multi-Idioma (PT-BR e EN) | Phase 4 | In Design |

---

## Success Criteria

- [x] 151 Pokémon da 1ª Geração sincronizados no PostgreSQL local com re-execução idempotente sem duplicatas.
- [x] Listagem paginada, busca, filtro por tipo e página de detalhes servidos 100% do PostgreSQL local em `< 150ms` p95 local.
- [x] Regras de "Meu Time" (máximo 6 slots, zero duplicatas, compactação de slots e merge visitante -> conta autenticada) provadas por testes unitários, API E2E e Playwright E2E.
- [x] Build, lint, verificação de fronteiras Nx e todos os testes E2E Playwright passando sem warnings de segurança ou vazamento de detalhes internos.
