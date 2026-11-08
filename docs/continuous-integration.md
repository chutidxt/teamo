# Continuous integration

The workflow in [ci.yml](../.github/workflows/ci.yml) runs on pull requests to any branch, including stacked PRs, and pushes to `main`. It can also be started manually after the workflow is available on the default branch.

The `quality` job uses Ubuntu, the Node.js version from `.nvmrc`, and the committed npm lockfile:

```sh
npm ci
npm run check
npm run build
```

Actions are pinned to full commit IDs with version comments. The job has read-only repository permissions, does not persist checkout credentials, and cancels superseded runs for the same PR or branch. It times out after ten minutes.

Build-only Supabase placeholders are defined in the workflow. The check needs no repository secrets, database service, Docker stack, or cloud Supabase project. These values cannot be used to run or deploy the product. No build artifact is published.

This job checks TypeScript and production compilation. It does not test database rules, browser interactions, or deployed behavior. Those checks remain separate from this workflow.

After the workflow is merged and has passed on GitHub, `quality` can be selected as a required status check when the repository's plan supports enforced branch protection. Adding this file alone does not enforce approval or branch protection. The team's requirement for at least one peer approval still applies.

To investigate a failure, open the PR's Checks tab and inspect the failed step. Fix the issue on the PR's branch and push again. Do not add real credentials to make a build pass.
