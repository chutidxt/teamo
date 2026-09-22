# Teamo AI working agreement

Read `docs/product-scope.md`, `docs/architecture.md`, and the relevant files before changing code.

## Product invariants

- Teamo serves KMUTT students finding project teammates.
- Users apply to a `project_position` through an `application`; never implement direct project joining.
- Only a project owner may accept or reject applicants.
- Team membership is derived from `applications.application_status = 'ACCEPTED'`; do not add a members table.
- Keep the MVP at the 10 documented public tables unless the team explicitly approves a scope change.
- Treat items in `docs/open-decisions.md` as unresolved. Do not silently decide them.

## Engineering rules

- Use strict TypeScript and Next.js App Router patterns.
- Prefer Server Components; add `"use client"` only when browser state or events require it.
- Reuse `src/components/ui` and the tokens in `src/app/globals.css`. Do not introduce one-off colors, radii, or shadows.
- Validate untrusted input and enforce authorization in Supabase RLS or database functions, not only in the UI.
- Add a new migration for schema changes; never rewrite a migration that teammates may have applied.
- Run `npm run check` and `npm run build` before declaring work complete.

## Change discipline

- Keep changes focused and preserve unrelated work.
- Update docs and generated database types when contracts change.
- Never expose secrets, service-role keys, or real student data.
