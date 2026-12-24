# advance-data-grid

Enterprise data grid for React, built on TanStack Table v9 and shadcn/ui (Base UI). Published as [`@prt-ts/advance-data-grid`](packages/advance-data-grid).

## Use it

- [Live examples](https://prt-ts.github.io/advance-data-grid/): every feature, in your browser
- [Quick start](docs/quick-start.md): install it and show a first grid
- [Documentation](docs/README.md): guides and reference

## Repo

- `packages/advance-data-grid`: the published package
- `docs`: documentation for people who use the package; `.github/workflows/wiki.yml` copies it to the GitHub wiki
- `apps/web`: playground with an example of every feature
- `GLOSSARY.md`: domain language; `docs/adr/`: decisions

## Develop

```sh
npm install
npm run dev        # package watch build + playground
npm run build
npm run test
npm run changeset  # record a release note
npm run docs       # update docs/reference from the source
npm run docs:check # check the docs' examples and links
```

### Run the Grid's browser tests

The same tests in `packages/advance-data-grid/tests` run on both versions of the Grid and on React 18 and 19. To run one test on one combination, from `packages/advance-data-grid`:

```sh
npx vitest run --project fluent tests/sorting.test.tsx -t "part of the test's name"
```

| Project | Grid | React |
| --- | --- | --- |
| `browser` | shadcn | 19 |
| `browser-react-18` | shadcn | 18 |
| `fluent` | Fluent | 19 |
| `fluent-react-18` | Fluent | 18 |

`tests/fluent/not-yet-passing.ts` lists the tests the Fluent Grid can't pass yet. A listed test must fail: when it starts to pass, the run fails until you take it off the list. Tests of Fluent's own look are in `tests/fluent`.

## Release

`.github/workflows/ci.yml` runs build, typecheck, lint, test and the docs check on every pull request. The package tests pack the tarball and check that it holds only `dist` and the README, that every entry point imports by name, and that `theme.css` resolves.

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
