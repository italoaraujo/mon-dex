# Auth Login Redesign Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/auth-login-redesign/design.md`
**Status**: Done
**Approved**: 2026-12-08 - user: "Eu aprovo, pode iniciar."
**Build**: `npx next build apps/web; node tools/scripts/verify-boundaries.mjs; npx eslint apps/web/src`
**Run web**: `npx jest --config apps/web/jest.config.ts --verbose`

---

## Test Coverage Matrix

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| i18n Dictionaries | unit | `pt-BR` and `en` aligned across all auth keys | `apps/web/src/i18n/request.spec.ts` | `npx jest --config apps/web/jest.config.ts --verbose` |
| Layout Navigation Guards | unit | `Navbar` and `BottomNav` return null on `/auth/*` | `apps/web/src/components/layout/navbar.spec.tsx` | `npx jest --config apps/web/jest.config.ts --verbose` |
| Auth Form UI | unit | Cybernetic login/sign-up UI, eye toggle, ComingSoonModal, client validation, sanitized errors, team merge | `apps/web/src/features/auth/components/auth-form.spec.tsx` | `npx jest --config apps/web/jest.config.ts --verbose` |

## Gate Check Commands

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After tasks with unit tests only | `npx jest --config apps/web/jest.config.ts --verbose` |
| Build | Before final verification | `npx next build apps/web && node tools/scripts/verify-boundaries.mjs && npx eslint apps/web/src && npx jest --config apps/web/jest.config.ts --verbose` |

---

## Execution Plan

### Phase 1: i18n & Auth Shell Guards

```
T1 -> T2
```

### Phase 2: Cybernetic AuthForm

```
T3
```

---

## Task Breakdown

### Phase 1: i18n & Auth Shell Guards

#### T1: Add auth redesign i18n keys (`pt-BR` capture copy and `en` equivalents)

**What**: Extend `AppDictionary['auth']`, `ptBrDictionary.auth`, and `enDictionary.auth` with `welcomeHeading`, `cardTitle`, `rememberMe`, `forgotPassword`, `orContinueWith`, `socialTrainerClub`, `socialGoogle`, `socialApple`, `legalNotice`, `showPassword`, `hidePassword`, `signUpCardTitle`.
**Where**: `apps/web/src/i18n/dictionaries/types.ts`
**Depends on**: None
**Requirement**: AUTHUI-01
**Done when**:
- [x] All new auth keys exist in `pt-BR.ts` (matching capture copy verbatim) and `en.ts`
- [x] `request.spec.ts` passes
- [x] Quick gate passes: `npx jest --config apps/web/jest.config.ts --verbose`

**Tests**: unit
**Gate**: quick

#### T2: Hide `Navbar` and `BottomNav` on `/auth/*` routes

**What**: Return `null` from `Navbar` and `BottomNav` when `usePathname()` starts with `/auth/`, and verify in `navbar.spec.tsx`.
**Where**: `apps/web/src/components/layout/bottom-nav.tsx`
**Depends on**: T1
**Requirement**: AUTHUI-01
**Done when**:
- [x] `Navbar` and `BottomNav` return `null` on `/auth/sign-in`
- [x] `navbar.spec.tsx` passes
- [x] Quick gate passes: `npx jest --config apps/web/jest.config.ts --verbose`

**Tests**: unit
**Gate**: quick

---

### Phase 2: Cybernetic AuthForm

#### T3: Redesign `AuthForm` (`SignInForm` & `SignUpForm`) to match `.specs/features/auth-login-redesign/captures/login-mobile.jpg`

**What**: Update `AuthForm` with centered `MONDEX` logo link to `/`, `BEM-VINDO, TREINADOR`, cyan-to-red gradient-border card, icon inputs, password visibility toggle, `Lembrar de mim`, `Esqueceu a senha?` + social buttons opening `ComingSoonModal`, gradient submit button, and footer.
**Where**: `apps/web/src/features/auth/components/auth-form.tsx`
**Depends on**: T2
**Requirement**: AUTHUI-01
**Done when**:
- [x] `SignInForm` and `SignUpForm` render the cybernetic layout matching `captures/login-mobile.jpg`
- [x] Password visibility toggle, `ComingSoonModal` triggers, validation, sanitized error mapping, and guest team merge all work
- [x] Build gate passes: `npx next build apps/web && node tools/scripts/verify-boundaries.mjs && npx eslint apps/web/src && npx jest --config apps/web/jest.config.ts --verbose`

**Tests**: unit
**Gate**: build

---

## Checks

**C1** - `pt-BR` and `en` dictionaries remain aligned with all auth redesign keys (AUTHUI-01, AC 2-6)
Proof: run web | ✓ keeps pt-BR and en dictionaries completely aligned across all keys and 18 types

**C2** - `Navbar` and `BottomNav` hide on `/auth/*` routes (AUTHUI-01, AC 1)
Proof: run web | ✓ hides Navbar and BottomNav on /auth/* routes

**C3** - `AuthForm` renders cybernetic login UI, password eye toggle, Coming Soon modal for forgot-password/social buttons, validation, and team merge (AUTHUI-01, AC 2-8)
Proof: run web | ✓ renders cybernetic login UI with eye toggle and coming soon modal for social/reset controls

**C4** - Login screen at `576x1024` matches `.specs/features/auth-login-redesign/captures/login-mobile.jpg` (AUTHUI-01, AC 1)
Proof: browser captures/login-mobile.running.png

---

## Handoff

- **Walked:** Visited `/auth/sign-in` at `576x1024` in `pt-BR` locale; confirmed `Navbar` and `BottomNav` are hidden (`nav` count = 0); verified `MONDEX`, `BEM-VINDO, TREINADOR`, `Entrar na sua Conta`, `E-mail`, `Senha` + `Mostrar senha` eye toggle (`password` -> `text`), `Lembrar de mim`, `Esqueceu a senha?`, `ENTRAR`, `Trainer Club`/`Google`/`Apple` (`Em breve` modal), and `Cadastre-se` + legal footer. Saved `captures/login-mobile.running.png`.
- **Dispatched:** none
