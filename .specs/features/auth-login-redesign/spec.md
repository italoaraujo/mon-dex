# Auth Login Redesign Specification

**Approved**: 2026-12-08 - user: "Eu aprovo."

## Problem Statement

The `/auth/sign-in` and `/auth/sign-up` pages still use a plain light/dark card inside the global navigation shell instead of the fullscreen dark cybernetic login experience shown in the binding capture (`captures/login-mobile.jpg`). We need to redesign `AuthForm` (`SignInForm` and `SignUpForm`) and hide `Navbar`/`BottomNav` on `/auth/*` while preserving all Better Auth validation, sanitized error mapping, guest team merge, and bilingual (`pt-BR`/`en`) support.

## Goals

- [ ] Match the visual hierarchy, `MONDEX` header logo, cyan-to-red gradient-border card, input icons, password visibility toggle, remember-me checkbox, gradient submit button, social login row, and footer of `captures/login-mobile.jpg`.
- [ ] Hide `Navbar` and `BottomNav` on `/auth/*` routes (`AD-009`) while keeping `MONDEX` logo as a link to `/`.
- [ ] Keep all existing `auth-form.spec.tsx` validations, sanitized server error handling, and guest team merge redirects passing.

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
| ------- | ------ |
| OAuth backend (`Trainer Club`, `Google`, `Apple`) and password reset backend | Controls open `ComingSoonModal` per `AD-009` until Better Auth OAuth/email reset is configured. |

---

## Assumptions & Open Questions

Every ambiguity is resolved or recorded here - nothing is left silently unclear.

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Navigation shell on `/auth/*` | Hide `Navbar` and `BottomNav` on `/auth/*`; `MONDEX` logo links to `/` | User selected recommended option (`AD-009`). | y |
| `Esqueceu a senha?`, `Trainer Club`, `Google`, `Apple` | Render exact controls and open `ComingSoonModal` on click | User selected recommended option (`AD-009`). | y |
| `SignUpForm` (`/auth/sign-up`) | Apply the same cybernetic gradient-border card design | User selected recommended option (`AD-009`). | y |

**Open questions:** none - all resolved or logged above (required before the spec is confirmed).

---

## User Stories

### P1: Fullscreen Cybernetic Auth Shell & Sign-In Screen ⭐ MVP

**User Story**: As a Trainer, I want the login screen to match the cybernetic MonDex design with glowing `MONDEX` logo, gradient-border card, password eye toggle, remember-me, gradient `ENTRAR` button, and social login row so that signing in feels cohesive with the rest of the app.

**Why P1**: Delivers the exact login experience shown in `captures/login-mobile.jpg` without breaking Better Auth flows.

**Acceptance Criteria** (each line is one EARS pattern):

1. WHEN a user visits `/auth/sign-in` THEN the system SHALL hide `Navbar` and `BottomNav` (`AD-009`) and render the fullscreen dark cybernetic login screen matching `.specs/features/auth-login-redesign/captures/login-mobile.jpg`.
2. The system SHALL display the centered glowing Pokéball + `MONDEX` logo linking to `/`, `BEM-VINDO, TREINADOR` (localized in `en`), and subtitle `Entre com sua conta para sincronizar seus dados entre dispositivos`.
3. The system SHALL render the cyan-to-red gradient-border card (`Entrar na sua Conta`) with `E-mail` input (envelope icon, placeholder `treinador@mondex.com`), `Senha` input (lock icon and show/hide password eye toggle button), `Lembrar de mim` checkbox, `Esqueceu a senha?` button, and full-width cyan-to-red gradient `ENTRAR` submit button.
4. WHEN a user clicks the password visibility toggle button THEN the system SHALL toggle the password `<input>` `type` between `password` and `text`.
5. WHEN a user clicks `Esqueceu a senha?`, `Trainer Club`, `Google`, or `Apple` THEN the system SHALL open `ComingSoonModal` with a close button (`AD-009`).
6. The system SHALL render the footer with `Não tem uma conta? Cadastre-se` (linking to `/auth/sign-up`) and the Nintendo / The Pokémon Company legal notice.
7. WHEN a user submits valid credentials on `/auth/sign-in` or `/auth/sign-up` THEN the system SHALL authenticate via `authApi`, call `team.notifyAuthenticated(user)`, and redirect to `/team`.
8. IF a user submits invalid client fields or the server returns an auth error THEN the system SHALL display the localized field/sanitized error alert without exposing internal stack details.

**Independent Test**: Visit `/auth/sign-in`, verify `Navbar`/`BottomNav` are hidden, toggle password visibility, click `Google` to open/close `ComingSoonModal`, validate error states, and sign in.

---

## Edge Cases

- IF `SignUpForm` (`/auth/sign-up`) is rendered THEN the system SHALL use the same cybernetic gradient-border card with the `Nome do treinador` field, `Criar conta` submit button, and link back to `/auth/sign-in`.
- WHILE `isSubmitting` is true THEN the system SHALL disable the submit button and display `submitting` text.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| AUTHUI-01 | P1: Fullscreen Cybernetic Auth Shell & Sign-In Screen | Implemented | Verified |

**Coverage:** 1 total, 1 mapped to tasks, 0 unmapped

---

## Differences from the source

None - the product matches the source (with `AD-009` settling the unimplemented OAuth/reset controls via `ComingSoonModal` and `/auth/*` shell hiding).

## Sources

- ![login-mobile](captures/login-mobile.jpg) - binding - Dark cybernetic MonDex login screen: centered `MONDEX` logo, `BEM-VINDO, TREINADOR`, cyan-to-red gradient card `Entrar na sua Conta`, `E-mail` & `Senha` with eye toggle, `Lembrar de mim`, `Esqueceu a senha?`, gradient `ENTRAR` button, `Trainer Club`/`Google`/`Apple` buttons, and `Cadastre-se` + legal footer.

---

## Success Criteria

- [ ] `login-mobile.jpg` layout is faithfully reproduced at `576x1024` and verified by the screens sub-agent.
- [ ] All unit tests (`apps/web`), `next build`, and `eslint` pass.
