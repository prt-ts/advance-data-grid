# Spec: Fluent UI version of the Grid, with React 18 support

## Problem Statement

`@prt-ts/advance-data-grid` only comes with shadcn/ui components. Apps built on Fluent UI v9 can't use it without adding Tailwind v4 and a second design system. It also requires React 19, which rules out SharePoint Framework (SPFx) 1.24.2, where React is fixed at 18.3.1.

The Fluent alternative, `@prt-ts/fluent-react-table-v2`, is a much smaller table on TanStack Table v8. It has no Cell Ranges, clipboard, Pivot Mode, Server Row Model, formulas or data wrangler.

## Solution

Add a Fluent version of the Grid to the same package, at `@prt-ts/advance-data-grid/fluent`. It has the same features, component names, props and keyboard behaviour as the shadcn version, but is drawn with Fluent UI v9. The whole package also starts supporting React 18.

This spec calls the two versions the **shadcn Grid** and the **Fluent Grid**.

```tsx
import { FluentProvider, webLightTheme } from "@fluentui/react-components"
import { DataGrid } from "@prt-ts/advance-data-grid/fluent"
```

### Entry points

| Entry point | shadcn Grid | Fluent Grid |
| --- | --- | --- |
| Main grid | `.` | `/fluent` (new) |
| Data wrangler | `/wrangler` | `/fluent/wrangler` (new) |
| `/headless`, `/excel`, `/formulas` | shared | shared |
| `/charts` | yes | not provided |
| `/theme.css` | yes | not needed |

## User Stories

1. As a Fluent developer, I want to render a full Grid without installing Tailwind or importing a stylesheet, so that it fits my app as it is.
2. As a Fluent developer, I want the Grid to follow my `FluentProvider` theme, including dark, high-contrast and custom brand themes, so that it looks native.
3. As an SPFx 1.24.2 developer, I want to install, type-check and bundle the Grid with the default project settings, so that I can use it in a web part.
4. As a React 18 developer, I want either version of the Grid to work without warnings, so that I don't have to upgrade React first.
5. As a developer who knows the shadcn Grid, I want the same names and props in the Fluent Grid, so that existing docs and examples apply.
6. As a user, I want editing, selection, clipboard, filters and shortcuts to behave the same in both versions, so that I don't have to relearn them.
7. As a shadcn developer, I want no Fluent code in my bundle and no requirement to install Fluent, so that this costs me nothing.
8. As a maintainer, I want one set of tests to cover both versions, so that they can't drift apart unnoticed.

## Implementation Decisions

### React 18

- The `react` and `react-dom` peer ranges become `>=18` for the whole package. Fluent's own peer range limits `/fluent` users to React versions below 20.
- One build serves both React versions. These React 19 features have to go:
  - `use(Context)` becomes `useContext`.
  - `<Context value>` becomes `<Context.Provider value>`.
  - Components that accept `ref` as a normal prop use `forwardRef`. This includes components that pass it along through `...props`. Generic components must keep their row type.
  - Ref callbacks must not return cleanup functions; they clean up when called with `null`. The merged row ref in `data-grid-row.tsx` is the known case.
- Published types must work with both `@types/react` 18 and 19.

### Code structure

- Both versions share all of `headless`, `formulas` and `excel`, plus the wrangler's data logic.
- They also share UI behaviour that has no styling: focus, keyboard, drag and drop, motion, menu controllers, contexts, column windowing and screen-reader announcements.
- The Fluent Grid has its own visual components under `src/fluent`. Where a shadcn component mixes logic with styling, move the logic into a shared hook **before** writing the Fluent component. The existing tests must stay green through that move.
- Lint rules enforce the boundary: `src/fluent` can't import `components/ui`, Base UI, `lucide-react`, `cn` or `class-variance-authority`. Shared and shadcn code can't import Fluent.

### Look and controls

- Layout, panels, menus and features match the shadcn Grid. Colour, type, corners, focus rings, icons and controls follow Fluent 2.
- Styling uses `makeStyles` and Fluent tokens only: no Tailwind, no shipped CSS and no fixed colours. Grid-specific colours (cell flash, find matches, Dirty Cells and stripes) map to Fluent tokens.
- Buttons, inputs, checkboxes, switches, menus, popovers and tooltips are Fluent components. If one is too slow when repeated in every row, use a lighter element styled with Fluent tokens.
- Cell Editors, including the calendar, are our own code restyled with Fluent tokens. Fluent's compat date and time pickers are not used.
- `react-resizable-panels` still handles the resizable side panel.
- Popups must keep the app's theme when they render outside the Grid's element.
- Fluent flips styles using the provider's text direction, while the Grid has its own direction setting. If the two differ, the Fluent Grid must follow the Grid's setting.

### Packaging

- Fluent packages are optional peers: `@fluentui/react-components` `>=9.70.0 <10` and `@fluentui/react-icons` `>=2.0.314`. These minimums come from the SPFx 1.24.2 template and must be confirmed by building against them.
- The package stays ESM only.
- Add `typesVersions` for every entry point. Without it, `moduleResolution: "node"`, the SPFx default, can't find types for paths such as `/headless`.
- Fluent users still install the shadcn-side dependencies, but none of them may be reachable from `/fluent`.

### Decision records and glossary

- Add an ADR: "Two UIs in one package, sharing behaviour but not visual components".
- ADR 0001 says the package includes its own shadcn pieces and that consumers must use Tailwind v4. Update it to say this applies only to the shadcn Grid.
- Update the `GLOSSARY.md` introduction, which describes the Grid as built on shadcn, and add **shadcn Grid** and **Fluent Grid**.

### Keeping the versions in step

Once the Fluent Grid reaches parity, every new Grid feature lands in both versions in the same PR. `/charts` is the only exception.

## Testing Decisions

- **Shared UI tests.** The existing browser tests run against both versions by switching which one the package name resolves to. The Fluent Grid keeps the same `data-slot` names, roles and accessible names.
- **Four combinations.** Both versions run on React 18 and React 19. React warnings fail the run.
- **Styling tests.** Tests that check Tailwind classes or shadcn tokens are rewritten to check behaviour, or get a Fluent equivalent. Chart tests stay shadcn-only.
- **Progress to parity.** Until parity, tests the Fluent Grid can't pass yet are listed in one file. That list only shrinks, and parity means it is empty.
- **Package tests.** These check that both new entry points import and have types, that `/fluent` never reaches shadcn-side dependencies, and that the main entry never reaches Fluent.
- **Type tests.** A small consumer project type-checks with `moduleResolution` set to `node` and `bundler`, with `@types/react` 18 and 19, and with TypeScript 5.8. It must also confirm that row types aren't silently lost to `any`.
- **Accessibility and speed.** The accessibility checks and the speed benchmark also run on the Fluent Grid, with the same limits.
- **SPFx sample.** CI installs the packed package into a small SPFx 1.24.2 web part and builds it. The web part covers editing, filters and Excel export. A person checks it in a SharePoint tenant before the preview label is removed.

## Demo and Docs

- The demo site gets a `/fluent` section with every example except charts. Those pages load no Tailwind, so its global reset can't hide styling bugs. They include a switcher for light, dark and high-contrast themes.
- Docs stay as one set. Add a Fluent quick start and an SPFx quick start, and mark the few places where the versions differ.
- The SPFx page explains that its default Jest setup runs CommonJS, so tests must transform or mock the Grid. TanStack Table v9 is ESM only as well, so a CommonJS build of this package wouldn't help.

## Delivery

Each stage is a normal `0.x` release. `/fluent` is labelled "preview" until the last stage is done.

| Stage | Contents | Done when |
| --- | --- | --- |
| 1. React 18 | React 18 changes, `typesVersions`, React 18 test runs | The shadcn Grid passes every test on React 18 and 19 |
| 2. Core | Entry point, theme, header, body, sorting, sizing, pinning, reordering, row and Cell Range selection, keyboard, loading and empty states; demo section and SPFx sample | Core tests pass, and the SPFx sample builds with a sortable grid |
| 3. Editing | All Cell Editors, validation, row editing, Drafts, undo, clipboard, Fill Handle | Editing tests pass |
| 4. Filters and panels | All filter types, find, menus, side panel, status bar, paging | Filter, menu and panel tests pass |
| 5. Structure and server | Row Grouping, Aggregations, Pivot Mode, Tree Data, Detail Rows, row dragging, Server Row Model | Grouping and server tests pass |
| 6. Remaining parts | Excel and CSV export, formulas, sparklines, `/fluent/wrangler`, complete docs | The not-yet-passing list is empty and the SharePoint check is done; remove "preview" |

## Out of Scope

- Any change to `@prt-ts/fluent-react-table-v2`, or a migration path from it.
- A saved-views drawer. `getLayout` and `setLayout` already let apps build one.
- Charts for the Fluent Grid.
- React 17, a CommonJS build, and Fluent UI v8.
- New Grid features.

## Risks

| Risk | Response |
| --- | --- |
| Fluent menus and popovers manage focus differently from Base UI, which could break keyboard behaviour and cell focus | Build one menu, one popover and one popup Cell Editor early in stage 2, and run their tests before continuing |
| Fluent controls repeated in every row could slow scrolling | Run the benchmark from stage 2 onwards |
| Moving logic into shared hooks could break the shadcn Grid | Move it in separate PRs with no visual change |
| Running four test combinations slows CI | Run them in parallel. If still too slow, run the full set on `main` and a smaller set on PRs |
