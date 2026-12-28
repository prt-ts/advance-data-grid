# Advance Data Grid

A data grid component library you can publish to npm. It gives a spreadsheet-like experience for viewing, editing, grouping and analysing tabular data. It is built on TanStack Table, and comes in two versions: the **shadcn Grid** and the **Fluent Grid**.

## Language

### Data

**Row Model**:
The strategy that decides where rows come from and where sorting, filtering and grouping happen. Every **Grid** uses exactly one: a **Client Row Model** or a **Server Row Model**.
_Avoid_: Data mode, fetch mode

**Client Row Model**:
A **Row Model** where all rows are held in the browser and the **Grid** sorts, filters and groups them itself.
_Avoid_: Local mode, in-memory mode

**Server Row Model**:
A **Row Model** where the **Grid** asks a **Data Source** for rows as needed, and the server does the sorting, filtering and grouping.
_Avoid_: Remote mode, SSRM, lazy mode

**Data Source**:
The supplier of rows for a **Server Row Model**. It answers requests that describe the current sort, filters and grouping.
_Avoid_: Fetcher, adapter, provider

### Grid

**Grid**:
One rendered instance of the data grid, with its columns, rows and state.
_Avoid_: Table (that name is TanStack's), sheet

**shadcn Grid**:
The version of the **Grid** drawn with shadcn components and Tailwind CSS. It is the package's main entry.
_Avoid_: Default grid, Tailwind grid

**Fluent Grid**:
The version of the **Grid** drawn with Fluent UI v9, from the `/fluent` entry. It behaves like the **shadcn Grid**.
_Avoid_: Fluent table, Fluent theme

**Loading Skeleton**:
The placeholder shown while rows load. It copies the shape of the real columns: their widths and pinning, and each cell's kind of content.
_Avoid_: Spinner, loader

**Cell Editor**:
The input that appears in a cell while its value is being edited, chosen per column (text, number, date, select and so on).
_Avoid_: Input, edit control

**Saved View**:
A layout a user saved under a name, to switch back to later. One can be the default that the Grid opens with.
_Avoid_: Preset, bookmark

**Property**:
A setting of the Grid that a user can change in the Properties panel, such as density or stripes. It starts from the developer's prop and is saved in the layout.
_Avoid_: Preference, option

**Remembered State**:
Where a user was in a Grid when they left the page: filters, sort, scroll position and focused cell. Used once, when they come back in the same browser tab.
_Avoid_: Saved View, session, view transition

**Fixed Column**:
A column the developer keeps at the start or end edge, outside the columns users pin. Users can't move or unpin it.
_Avoid_: Locked column, frozen column

**Column Group**:
A header that spans several adjacent columns, forming header levels (for example "Q1" above "Jan", "Feb", "Mar").
_Avoid_: Header group, column band

**Row Grouping**:
Arranging rows under **Group Rows** by the values of one or more columns.
_Avoid_: Column grouping, grouping by column

**Group Row**:
A row that stands for all rows sharing a group value. It can be expanded, and it shows **Aggregations** for its children.
_Avoid_: Header row, parent row

**Aggregation**:
A summary value computed over a set of rows for one column, such as sum, average, count, min or max.
_Avoid_: Rollup, total

**Group Panel**:
The bar where columns are dropped to set up **Row Grouping**.
_Avoid_: Group bar, drop zone

**Pivot Mode**:
A **Grid** state where the values of chosen columns become new columns, with **Aggregations** in their cells.
_Avoid_: Crosstab

**Tree Data**:
Rows that carry their own parent–child hierarchy, unlike rows arranged by **Row Grouping**.
_Avoid_: Nested rows, hierarchy

**Detail Row**:
An expandable area under a row that shows extra content about that row, often another **Grid**.
_Avoid_: Sub-row, child grid, master-detail row

### Selection and editing

**Focused Cell**:
The one cell that takes keyboard input and is in the tab order. Keys move it, and a Cell Range starts from it.
_Avoid_: Active cell, current cell, cursor

**Row Navigation**:
The way of using a **Grid** where the user moves over and clicks whole rows instead of cells, for lists whose rows open something. The **Focused Cell** stays underneath, but the outline is around its row until the user goes into the row, to its cells.
_Avoid_: Row mode, row focus, list mode

**Cell Range**:
A rectangular block of cells selected together. It is the unit for copying, pasting, filling and charting. One made by selecting whole columns stays their full height as rows are sorted, filtered or loaded.
_Avoid_: Selection, block, area

**Fill Handle**:
The grip at the corner of a **Cell Range** that is dragged to extend its values into neighbouring cells.
_Avoid_: Drag fill, auto-fill

**Keyboard Fill**:
Extending the values of a **Cell Range** into neighbouring cells with keys instead of the **Fill Handle**. The cells to fill are shown first and written when the keys are let go.
_Avoid_: Copy down, copy up

**Edit Transaction**:
All value changes produced by one user action (an edit, a paste, a fill or a clear). It is the unit of undo and redo.
_Avoid_: Change set, patch, batch

**Draft**:
The pending values of rows the **Grid** is holding but has not yet saved.
_Avoid_: Buffer, staged changes

**Dirty Cell**:
A cell whose value in the **Draft** differs from its saved value.
_Avoid_: Modified cell, changed cell

**Commit Mode**:
When **Edit Transactions** are saved: immediately after each one, or in a batch when the user chooses to save.
_Avoid_: Save mode, autosave

### Filtering

**Condition Filter**:
A column filter made of one or two conditions (for example "greater than 10 AND less than 50") that suit the column's data type.
_Avoid_: Simple filter, column filter

**Set Filter**:
A column filter that lists the column's distinct values for the user to tick on or off.
_Avoid_: Checklist filter, value filter

**Filter Row**:
A row of compact filter inputs shown directly under the column headers.
_Avoid_: Floating filter, inline filter

**Advanced Filter**:
A filter that combines conditions across many columns with nested AND and OR groups.
_Avoid_: Query builder, filter builder

**Quick Search**:
A search box that keeps the rows where any searchable column shows the typed text.
_Avoid_: Global filter (TanStack's name for the mechanism), find (that is Find, which steps through matches)

### Data cleaning

**Data Wrangler**:
A workspace for exploring and cleaning tabular data: a **Grid** with column statistics, **Operations** and a list of **Cleaning Steps**.
_Avoid_: Data cleaner, data prep, ETL

**Sheet**:
One of several tables open in the same **Data Wrangler**, with its own **Cleaning Steps** and undo history. Users make more by extracting or transposing a selection.
_Avoid_: Dataset, tab, worksheet

**Opened Level**:
An object or a list from a cell, shown as a table inside the same **Data Wrangler**. It is for viewing only.
_Avoid_: Nested grid, drill-down, sub-sheet

**Operation**:
A kind of change the **Data Wrangler** offers, such as filling missing values or splitting text, together with the parameters it asks for.
_Avoid_: Transform, action, command

**Cleaning Step**:
One **Operation** applied with chosen parameters. Steps run in order from the original data, which is never changed.
_Avoid_: History entry, transformation

**Preview**:
The **Grid** showing what an **Operation** or a **Cleaning Step** adds, removes and changes.
_Avoid_: Diff view, dry run

**Missing Value**:
A cell without a value. Empty text is a value, not a **Missing Value**.
_Avoid_: Null, blank, NaN
