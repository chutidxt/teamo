# Mobile My Projects

The previous wrapping row let status and actions land in different places between owned and joined projects. The ghost `Manage applications` link was easy to mistake for plain text.

The mobile layout now groups the avatar, title, position and metadata above the recruitment badge. Full-width actions follow in a consistent order: the owner's filled navy `Manage applications` link, then outlined `View Details`. Members keep only the details link. Both actions use the shared `ButtonLink` with a 48 px minimum height. Desktop actions remain inline beside the project details.

No project data, permissions, filtering logic, destinations, dependencies, or database mutations changed.

## Verification

- `npm run check` and `npm run build` passed.
- Local RPC/SSR checks passed for owned/joined lists, membership counts, pending/rejected/cancelled exclusion, ended/expired projects, guest redirects, and private data isolation.
- Browser checks at 320, 375, 768 and 1280 px found no horizontal page overflow. All three visible project action links measured 48 px high; both mobile owner links filled the available width.
- `Owned by you`, `Joined`, and `All projects` filters worked. The joined view did not expose an owner management action.
- Clicking the owner's management action opened Applicant Board. Clicking the member's details action opened the correct project. Tab moved from the owner's management link to its details link, matching their visual order.
- Desktop owner actions fit on the same row. Long project titles wrapped on phones.
- Browser and database checks used disposable synthetic accounts and projects in `teamo-local`. Cleanup removed only the IDs created by the check; existing review fixtures were preserved.

## Screenshots

All projects and people shown are fictional QA data.

![Mobile My Projects with clear owner and member actions](my-projects-mobile.png)

![Desktop My Projects with inline actions](my-projects-desktop.png)
