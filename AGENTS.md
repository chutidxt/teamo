# Teamo AI working agreement

Read `docs/product-scope.md`, `docs/architecture.md`, and the relevant files before making changes.

## Current phase

- This repository contains planning documents and team agreements for 3 developers.
- Keep it documentation-only until the user requests implementation of an assigned task. Add only the files required for that task.
- Treat implementation paths mentioned in the docs as future locations until those files exist.
- Before designing shared data, implementing a feature, or changing fields, read `docs/data-contract.md`. Use `docs/mock-data.json` for UI examples; it does not grant database access or resolve open product decisions.

## Product invariants

- Teamo serves KMUTT students finding project teammates.
- Users apply to a `project_position` through an `application`; never implement direct project joining.
- Only a project owner may accept or reject applicants.
- Team membership is derived from `applications.application_status = 'ACCEPTED'`; do not add a members table.
- Keep the MVP at the 10 documented public tables unless the team explicitly approves a scope change.
- Treat items in `docs/open-decisions.md` as unresolved. Record team decisions before implementing dependent rules.

## When implementation starts

- Use strict TypeScript and Next.js App Router patterns.
- Prefer Server Components; add `"use client"` only for browser state or events.
- Reuse UI components and design tokens once established; follow `docs/design-system.md`.
- Validate untrusted input and enforce authorization in Supabase RLS or database functions.
- Add a new migration for schema changes; never rewrite a migration that teammates may have applied.
- Update docs and generated database types when contracts change.
- Run `npm run check` and `npm run build` when those scripts exist. For documentation-only work, check links and consistency; do not introduce tooling merely to run these commands.

## Change discipline

- Keep changes focused and preserve unrelated work.
- Never expose secrets, service-role keys, or real student data.
