# Teamo AI working agreement 

Read `docs/product-scope.md`, `docs/architecture.md`, and the relevant files before making changes.

## Current state

- Database: `supabase/migrations/` (10 tables, RLS, views, RPC functions) and reference data in `supabase/seed.sql`.
- Web app: Next.js 16 App Router in `src/`. Authentication, profile setup, and application/team flows are implemented. Explore and project creation/editing remain assigned follow-up work.
- Before designing shared data, implementing a feature, or changing fields, read `docs/data-contract.md`. Migrations are the source of truth. Never hardcode IDs (they change on every `db:reset`). Use `docs/mock-data.json` for UI examples only.
- Before changing Docker, Supabase CLI, or local configuration, read `docs/local-development.md`.
- Keep changes scoped to the assigned task.

## Next.js 16 notes

- Use `src/proxy.ts` (not `middleware.ts`). It refreshes the session and redirects logged-out users to `/login`.
- `params`, `searchParams`, `cookies()`, and `headers()` are async; use the generated `PageProps<"/route">` type.
- `cacheComponents` is not enabled.
- Tailwind CSS 4 has no config file; design tokens live in `src/app/globals.css` (`@theme`).
- Read `node_modules/next/dist/docs/` before using Next.js APIs.

## Product invariants

- Teamo serves KMUTT students finding project teammates.
- Users apply to a `project_position` through an `application`; never implement direct project joining.
- Only a project owner may accept or reject applicants.
- Team membership is derived from `applications.application_status = 'ACCEPTED'`; the owner gets an ACCEPTED application automatically via `create_project()`. Do not add a members table.
- Keep the MVP at the 10 documented public tables unless the team explicitly approves a scope change.
- Treat items under "คำถามที่รอคำตอบ" in `docs/open-decisions.md` as unresolved.

## Code conventions

- Strict TypeScript. Prefer Server Components; add `"use client"` only for browser state or events.
- Read data with `createClient()` from `@/lib/supabase/server`. Write through Server Actions (`actions.ts`) or the RPC functions in `docs/data-contract.md`.
- Pages under `src/app/(main)/` already require a profile via `requireProfile()` in the layout.
- Reuse `src/components/ui` and the color classes from `globals.css`; never hardcode hex colors.
- Text actions use `Button`, `ButtonLink` or `SubmitButton` (`docs/design-system.md`, "Buttons"); do not hand-write a `<button>` that repeats their styling.
- UI text, including error messages, is in English. Show errors to users through the helper in `@/lib/errors`, never raw `error.message`.
- File names use kebab-case (`project-card.tsx`); component names use PascalCase.
- Enforce authorization in Supabase RLS or database functions, not only in the UI.
- Schema changes: add a new migration (never edit merged ones), then run `npm run db:migrate` and `npm run db:types`. Use `db:reset` only for an intentional local rebuild after preserving needed data.
- Run `npm run check` (and `npm run build` for larger changes) before opening a PR.

## Change discipline

- Keep changes focused and preserve unrelated work.
- Never expose secrets, service-role keys, `.env.local`, or real student data.
- Image storage (Cloudflare R2): never use `NEXT_PUBLIC_` for `R2_*` keys, and never import `src/lib/storage/*` from a `"use client"` file. Images are uploaded only while saving a form, through `prepareImage()` / `undoPreparedImage()` / `finishImage()` (`src/lib/storage/image-field.ts`); take the current image URL from the database, never from the form, and delete an old image only after the new one is saved. Each environment sets its own `R2_ENV` and only touches its own images.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
