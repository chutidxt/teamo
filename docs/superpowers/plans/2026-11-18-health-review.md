# Health review fixes

Goal: resolve the five findings accepted for implementation by the user on
`fix/health-review-findings`, preserving existing product behavior and data.

Design: enforce lifecycle rules in database RPCs, recover missing applied
migrations without rewriting history, reuse the existing skills editor, and
page complete query results before filtering/recommending. No new tables,
dependencies, production changes, or database resets.

## Implementation and verification

- [x] Database worker: recover the two applied 20261117 migrations from local
  migration history; add a new migration blocking direct status writes and
  checking reopening dates in update_project. Test owner/non-owner access,
  finalization, terminal states and RPC reopening on local fixtures.
- [x] Navigation worker: point Home's Edit skills link to the existing editor
  that loads current selections and saves through set_my_skills.
- [x] Paging worker: read all Explore/Home candidate and exclusion rows with
  stable ordering. Test multiple pages, exact page boundaries and query errors.
- [x] Coordinator: inspect combined diff, regenerate database types, run
  TypeScript/build, pure checks, application integration and Manage UI checks.
- [x] Independent review: check combined changes for regressions, preserve all
  unrelated work, and record remaining hosted verification limitations.

Production branch/alias, cloud schema, R2 credentials and real Outlook delivery
require authenticated hosted access or an owned mailbox. Do not infer those
from a successful local check or send fixture mail through real SMTP.

## Verified outcome

All 14 migrations and reference seed replayed on an empty disposable database
inside the local PostgreSQL container (Auth schema DDL only; no account data
copied). The resulting 10 public tables and lifecycle/capacity function
definitions match local. The disposable database was removed afterward.

`db:migrate`, `db:types`, `check`, `build`, all existing pure checks,
`test:applications`, `test:project-lifecycle`, `test:project-list-paging` and
`test:manage-ui` passed. UI coverage includes 375/768/1280 px. Lifecycle tests
also check local migration-version parity; all synthetic fixtures were removed.
Independent review found no blockers. No cloud settings or deployments changed.
