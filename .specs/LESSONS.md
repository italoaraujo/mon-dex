# LESSONS - auto-maintained by scripts/lessons.py

> Machine-owned. Do NOT hand-edit. Changes are overwritten on the next `lessons.py` write.
> Canonical state lives in `.specs/lessons.json`. Edit lessons only via the script.
> promote_threshold=2 distinct features · window_days=45 · quarantine_threshold=2

## Confirmed (load these at Plan/Checks)

Corroborated across multiple features. Safe to apply as guidance.

_none_

## Candidates (under observation - do NOT load as guidance yet)

Seen once or not yet corroborated. Tracked, not trusted.

### L-001 - Use a fixed sanitized client message in external-service DomainExceptions and log raw upstream errors server-side only
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `error-handling` · harmful: 0
- features: pokedex-mvp
- evidence: libs/catalog/src/domain/exceptions/catalog.exceptions.ts:24 (error-handling)
- last seen: 2026-12-08T15:15:02Z

### L-002 - Clamp parsed numeric query identifiers to PostgreSQL INT4 max 2147483647 before building integer equality filters
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `prisma` · harmful: 0
- features: pokedex-mvp
- evidence: libs/catalog/src/infrastructure/persistence/prisma-catalog.repository.ts:199 (prisma)
- last seen: 2026-12-08T15:15:03Z

### L-003 - Assert HTTP status, error codes, validation issue paths, and every field named in the acceptance criterion at the E2E HTTP layer
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `api-e2e` · harmful: 0
- features: pokedex-mvp
- evidence: C1,C4,C5,C9,C11 (api-e2e)
- last seen: 2026-12-08T15:15:03Z

## Quarantined (failed when applied - ignore)

A confirmed lesson that recurred alongside failure. Kept for the maintainer to review.

_none_
