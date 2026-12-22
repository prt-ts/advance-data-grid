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

## Using the package

Requires React 19, `@tanstack/react-table` v9 and Tailwind v4. In your CSS:

```css
@import "@prt-ts/advance-data-grid/theme.css"; /* skip if you already use shadcn tokens */
@source "../node_modules/@prt-ts/advance-data-grid/dist";
```
