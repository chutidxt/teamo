# Teamo Copilot instructions

Follow `AGENTS.md` and read the relevant document under `docs/` before making changes. Preserve the core flow `user → application → project_position → project`, derive membership from accepted applications, and keep the 10-table MVP boundary. Never resolve an item in `docs/open-decisions.md` without team confirmation.

Use strict TypeScript, Server Components by default, existing `src/components/ui` primitives, and the tokens in `src/app/globals.css`. Put authorization in Supabase RLS or database functions. Add forward-only migrations and regenerate database types after schema changes. Run `npm run check` and `npm run build` before completion.
