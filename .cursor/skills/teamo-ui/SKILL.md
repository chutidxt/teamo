---
name: teamo-ui
description: Builds and reviews Teamo screens with the shared design tokens, accessible component patterns, responsive states, and product terminology. Use whenever creating or changing pages, forms, navigation, cards, dialogs, empty states, loading states, or other UI in Teamo.
---

# Teamo UI workflow

## Before editing

1. Read `docs/design-system.md` and the target route.
2. Inspect `src/components/ui` and reuse an existing primitive when possible.
3. Identify the user goal, primary action, and required states.

## Build

- Use semantic HTML and mobile-first Tailwind utilities.
- Use only tokens from `src/app/globals.css`; never introduce an isolated hex color or shadow.
- Keep one visually dominant action per section.
- Use Thai product copy that is short, direct, and consistent with the terms Project, Position, Application, Owner, and Skill.
- Add loading, empty, error, disabled, and success behavior for data-driven UI.
- Preserve keyboard navigation, visible focus, labels, useful errors, and 44px touch targets.

## Verify

Review the checklist in [UI_CHECKLIST.md](UI_CHECKLIST.md), then run `npm run check` and `npm run build`. Include desktop and mobile screenshots in UI pull requests.
