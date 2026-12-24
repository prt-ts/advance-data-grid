# One npm package that includes its own shadcn pieces

The grid ships as one npm package, `@prt-ts/advance-data-grid`. That package includes its own copies of the shadcn/Base UI components it uses. This goes against shadcn's usual approach, where each app copies components into its own source. It also differs from a split into separate core and React packages. One package is less to version and publish. Consumers also don't need to run shadcn before the grid works. Heavy features still stay out of apps that don't use them: they live behind separate entry points (`/headless`, `/excel`, `/charts`, `/formulas`). Their libraries (`exceljs`, `recharts`) are optional peer dependencies.

## Consequences

These apply only to the shadcn Grid. The Fluent Grid at `/fluent` needs no Tailwind or stylesheet ([ADR 0006](0006-two-uis-in-one-package.md)).

The included components style themselves with the standard shadcn CSS variables. They don't ship compiled CSS. So consumers must use Tailwind v4 and add one `@source` line pointing at the package's `dist`. The package ships `theme.css` with default values for apps that don't use shadcn.
