# auth-login-redesign verification

**Verdict**: PASS
**Proofs**: `proofs.md` at 7bf6c13
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `apps/web/src/i18n/request.spec.ts` `keeps pt-BR and en dictionaries completely aligned across all keys and 18 types` | yes |
| C2 | `apps/web/src/components/layout/navbar.spec.tsx` `hides Navbar and BottomNav on /auth/* routes` | yes |
| C3 | `apps/web/src/features/auth/components/auth-form.spec.tsx` `renders cybernetic login UI with eye toggle and coming soon modal for social/reset controls` | yes (closed by `7bf6c13`) |
| C4 | `browser captures/login-mobile.running.png` | yes (closed by `7bf6c13`) |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| C3 test asserts only partial AC 2-6 coverage (2 of 4 `ComingSoonModal` triggers, no `href="/"` on `MONDEX`, no toggle-back to `password`, no `isSubmitting` disabled check) | `apps/web/src/features/auth/components/auth-form.spec.tsx:156-181` only checks `getByText('MONDEX')`, one-way eye toggle, `Google`, and `Esqueceu a senha?`; `isSubmitting` disabled state and `SignUpForm` link to `/auth/sign-in` are untested | In `auth-form.spec.tsx`, assert `MONDEX` link `href="/"` and subtitle/legal notice, toggle password `password -> text -> password`, click `Trainer Club` and `Apple` to verify `ComingSoonModal`, assert submit button `disabled` + `submitting` text while pending, and assert `SignUpForm` link to `/auth/sign-in` | `7bf6c13` (C3) |
| Apple button uses macOS Private Use Area character `` (U+F8FF) instead of an SVG icon, rendering as a missing-glyph box on Linux/Chromium | `apps/web/src/features/auth/components/auth-form.tsx:420` (`<span></span>`) and `.specs/features/auth-login-redesign/captures/login-mobile.running.png` | Replace `` in `auth-form.tsx:420` with an inline Apple `<svg>` matching `captures/login-mobile.jpg` | `7bf6c13` (C4) |
