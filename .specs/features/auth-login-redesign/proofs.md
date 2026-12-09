# auth-login-redesign proofs

**HEAD**: b44b78f
**Tree**: clean
**Shell**: /bin/sh
**Result**: 7 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run web / ✓ keeps pt-BR and en dictionaries completely aligned across all keys and 18 types` | pass |
| C2 | `run web / ✓ hides Navbar and BottomNav on /auth/* routes` | pass |
| C3 | `run web / ✓ renders cybernetic login UI with eye toggle and coming soon modal for social/reset controls` | pass |
| C4 | `browser captures/login-mobile.running.png` | pass |
| Build | `npx next build apps/web` | pass |
| Build | `node tools/scripts/verify-boundaries.mjs` | pass |
| Build | `npx eslint apps/web/src` | pass |

## Output

`Run web` - exit 0

```
PASS web apps/web/specs/index.spec.tsx
  HomePage Server Component
    ✓ fetches catalog and types in parallel and renders Pokemon grid (42 ms)

PASS web apps/web/src/lib/api/api-client.spec.ts
  Typed Web API Client
    ✓ serializes query params and parses paginated catalog response (5 ms)
    ✓ maps HTTP 404 and 422 structured API errors cleanly into ApiClientError (3 ms)
    ✓ sanitizes network failures and handles unauthenticated sessions safely (2 ms)

Test Suites: 9 passed, 9 total
Tests:       34 passed, 34 total
Snapshots:   0 total
Time:        4.93 s, estimated 7 s
Ran all test suites.
```
