# pokedex-mvp Context

**Gathered:** 2026-12-07
**Spec:** `.specs/features/pokedex-mvp/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Monorepo Nx completo da Pokédex (`apps/api` em NestJS + `apps/web` em Next.js App Router + `libs/shared` + `libs/shared-infra` + bounded contexts `libs/catalog`, `libs/trainer`, `libs/identity`) com sincronização local da PokéAPI para PostgreSQL (151 Pokémon iniciais), busca/filtro por tipo, detalhes com cadeia evolutiva, "Meu Time" (até 6 Pokémon) com modo visitante (`localStorage`) + autenticação Better Auth com merge automático, e suporte multi-idioma sem prefixo de rota (`pt-BR` padrão e `en`).

---

## Implementation Decisions

### Banco de Dados & ORM
- PostgreSQL 16 (via Docker Compose) com Prisma ORM utilizando `multiSchema` (`catalog`, `trainer`, `identity`).

### Sincronização com PokéAPI
- Lote inicial da 1ª Geração (Pokémon IDs `1..151`) via rotina idempotente.
- 100% das leituras do usuário na Pokédex consultam exclusivamente o PostgreSQL local, sem chamadas em tempo de execução à PokéAPI.
- Suporte para sincronizar novos intervalos/gerações sob comando.
- Acionamento via CLI / target Nx (`nx run api:sync`) e endpoint REST (`POST /api/v1/catalog/sync`) protegido por cabeçalho `X-Sync-Key` (comparação em tempo constante via `crypto.timingSafeEqual`), rate limit estrito e mutex single-flight.

### Coleção do Treinador ("Meu Time")
- Apenas "Meu Time" (sem lista separada de Favoritos).
- Máximo de 6 Pokémon em slots ordenados (`1..6`), sem espécies duplicadas no mesmo time.
- Modelagem de domínio rica seguindo `tactical-ddd`.

### Autenticação & Modo Visitante
- Better Auth com E-mail e Senha (sessões gerenciadas no PostgreSQL no schema `identity`).
- Visitantes acessam toda a Pokédex sem login e gerenciam "Meu Time" no `localStorage` do navegador.
- Ao criar conta ou fazer login, "Meu Time" passa a persistir no PostgreSQL para acesso multi-dispositivo e mescla automaticamente os slots válidos do visitante nos espaços livres (até o limite de 6).

### Organização do Monorepo & Contratos
- Bounded contexts isolados em bibliotecas Nx dedicadas: `libs/catalog`, `libs/trainer`, `libs/identity`, `libs/shared` e `libs/shared-infra`.
- API REST documentada com Swagger (`/api/docs`) e validação unificada com schemas Zod (`nestjs-zod`) compartilhados via `libs/shared`.

### Interface Web & Multi-idioma (i18n)
- Design moderno com Tailwind CSS e componentes acessíveis estilo shadcn/ui.
- Cards temáticos por tipo, barras de base stats, árvore evolutiva clicável e área "Meu Time" com 6 slots e badge indicando estado Local vs Conta Sincronizada.
- Suporte multi-idioma inicial em `pt-BR` (padrão) e `en` (extensível para novos locales), com URLs limpas sem prefixo de idioma (`/` e `/pokemon/[idOrSlug]`).
- Seletor de idioma salvo no cookie/preferência `MONDEX_LOCALE` com troca instantânea sem mudar a URL.
- Tabelas de tradução normalizadas por locale no PostgreSQL com fallback automático para `en` quando o texto da PokéAPI não existir em `pt-BR`.

### Agent's Discretion
- Adaptador HTTP Express no NestJS para compatibilidade nativa com middleware e cookies do `@thallesp/nestjs-better-auth`.
- Pool de concorrência de 5 requisições com backoff exponencial durante a sincronização com a PokéAPI.
- Nós de evolução de gerações ainda não sincronizadas exibidos com `isSynced: false` (badge não clicável indicando Pokémon fora do catálogo local até a sincronização da respectiva geração).

---

## Specific References

- Arquitetura modular monolith e isolamento de estado: `.agent/skills/nestjs-modular-monolith`
- Modelagem rica de domínio: `.agent/skills/tactical-ddd`
- Boas práticas de segurança, React/Next.js e Nx: `.agent/skills/security-best-practices`, `.agent/skills/react-best-practices`, `.agent/skills/react-composition-patterns`, `.agent/skills/nx-workspace`, `.agent/skills/nx-generate`, `.agent/skills/nx-run-tasks`
- Validação E2E: `.agent/skills/playwright-skill`

---

## Deferred Ideas

- Lista ilimitada separada de "Favoritos" com filtro dedicado.
- Provedores de login social OAuth (Google / GitHub).
- Painel/botão administrativo na interface web para disparar sincronização da PokéAPI.
