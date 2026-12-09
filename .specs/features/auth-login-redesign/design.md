# Auth Login Redesign Design

**Spec**: `.specs/features/auth-login-redesign/spec.md`
**Status**: Approved

---

## Architecture Overview

The redesign stays inside `apps/web` (`AD-009`), keeping `browserAuthClient`, Zod validation, sanitized error mapping, and `team.notifyAuthenticated()` intact:

1. **Auth Shell Guard (`navbar.tsx`, `bottom-nav.tsx`)**: Hide both `Navbar` and `BottomNav` when `usePathname()` starts with `/auth/`.
2. **i18n Keys (`types.ts`, `en.ts`, `pt-BR.ts`)**: Add the login/sign-up copy matching `login-mobile.jpg` verbatim in `pt-BR` (`BEM-VINDO, TREINADOR`, `Entrar na sua Conta`, `Lembrar de mim`, `Esqueceu a senha?`, `Ou continue com`, `Trainer Club`, `Google`, `Apple`, `Não tem uma conta?`, `Cadastre-se`, legal notice) and English equivalents in `en`.
3. **Cybernetic `AuthForm` (`auth-form.tsx`)**: Fullscreen centered layout with `MONDEX` logo link to `/`, heading + subtitle, cyan-to-red gradient-border card, icon-prefixed inputs, password visibility eye toggle, remember-me checkbox, gradient submit button with Pokéball icon, social login buttons + forgot password triggering `ComingSoonModal`, and footer links.
