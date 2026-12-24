# Two UIs in one package, sharing behaviour but not visual components

The package has two versions of the Grid. The shadcn Grid is the main entry. The Fluent Grid, at `/fluent`, is drawn with Fluent UI v9 for apps that already use it, such as SharePoint web parts. The goal is the same features, component names, props and keyboard behaviour in both. Until it has them all, the Fluent Grid is a read-only preview.

They share everything that isn't visual: `src/headless`, and the hooks, contexts, focus, keyboard, drag and drop and motion in `src/shared`. Each has its own visual components, in `src/components` and `src/fluent`.

We considered two other ways:

- **A separate package for Fluent.** The logic would need its own published package, or a copy that drifts. Two packages must also be released in step.
- **One set of components with a theme or swappable parts.** Tailwind classes and Fluent's `makeStyles` don't mix, and Base UI and Fluent menus have different APIs. Every component would carry both, and shadcn users would load an abstraction they don't need.

## Consequences

- Logic goes in a shared hook first, and each UI then draws it. A lint rule keeps `src/shared` free of both UIs, and keeps the UIs out of each other.
- Fluent UI is an optional peer dependency. Package tests check that only `/fluent` loads it, and that `/fluent` loads nothing from the shadcn Grid.
- Fluent users still install Base UI and the other shadcn-side dependencies, but never bundle them.
- Once the Fluent Grid has every feature, a new feature lands in both versions in the same PR. `/charts` stays with the shadcn Grid.
