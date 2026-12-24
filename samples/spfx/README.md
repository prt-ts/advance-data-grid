# SharePoint Framework sample

An SPFx 1.24.2 web part that shows the Fluent Grid. It is the default React web part from the SharePoint generator, with no changes to its build settings. CI builds it with the Grid packed as it is for npm.

It has its own install and is not one of the repo's workspaces. To build it, run these from the root of the repo:

```sh
npm ci
npm run spfx:build
```

`npm run spfx:build` puts the packed Grid at `samples/spfx/advance-data-grid.tgz`, installs the sample, makes a production build, and checks that nothing from the shadcn Grid is in the bundle. The package for SharePoint is then in `samples/spfx/sharepoint/solution/`.

See [Use the Grid in SharePoint](../../docs/guides/sharepoint.md) to add the Grid to your own web part.
