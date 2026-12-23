# advance-data-grid

Enterprise data grid for React, built on TanStack Table v9 and shadcn/ui (Base UI). Published as [`@prt-ts/advance-data-grid`](packages/advance-data-grid).

## Repo

- `packages/advance-data-grid`: the published package
- `apps/web`: playground and docs
- `GLOSSARY.md`: domain language; `docs/adr/`: decisions

## Develop

```sh
npm install
npm run dev        # package watch build + playground
npm run build
npm run test
npm run changeset  # record a release note
```

## Release

`.github/workflows/ci.yml` runs build, typecheck, lint and test on every pull request. The package tests pack the tarball and check that it holds only `dist`, that every entry point imports by name, and that `theme.css` resolves.

Record each change with `npm run changeset` in your pull request: pick a bump and describe the change for users.

To release, on an up-to-date `main`:

```sh
./release.sh
```

It takes the next version and the changelog from the pending changesets, asks you to confirm, then pushes a "Release x.y.z" commit and tag and creates a GitHub release. The release starts `.github/workflows/publish.yml`, which runs the package checks and publishes `@prt-ts/advance-data-grid` publicly to npm. If that job fails, re-run it, or run the workflow by hand on the release's tag.

### One-time setup

1. npm: make sure the `@prt-ts` scope exists and your account can publish to it. Create a granular access token with read and write access to the `@prt-ts` scope (the package does not exist until its first publish). If the scope needs 2FA for publishing, allow the token to bypass it.
2. GitHub, Settings > Secrets and variables > Actions: add a repository secret named `NPM_TOKEN` holding that token.
3. GitHub, Settings > Branches (or Rules): protect `main` and require the `check` status check (job `check` in the CI workflow), so failing pull requests cannot merge. Let the people who release bypass it: `release.sh` pushes to `main`.

## Using the package

Requires React 19, `@tanstack/react-table` v9 and Tailwind v4. In your CSS:

```css
@import "@prt-ts/advance-data-grid/theme.css"; /* skip if you already use shadcn tokens */
@source "../node_modules/@prt-ts/advance-data-grid/dist";
```

### Data Wrangler

```tsx
import { DataWrangler, parseCsv } from "@prt-ts/advance-data-grid/wrangler"

const { data, columns } = parseCsv(csvText)

<DataWrangler
  aria-label="Sales"
  data={data}
  columns={columns}
  onStepsChange={saveSteps}
  style={{ height: 700 }}
/>
```

Keep `data`, `columns` and `operations` stable between renders. `applyWranglerSteps(data, steps, { columns })` runs saved steps without the UI.
