# Column options

<!-- Written by scripts/docs.mjs from the source. Run `npm run docs` to update it. -->

What a column definition accepts on top of the column options of [TanStack Table v9](https://tanstack.com/table/latest/docs/overview), such as `accessorKey`, `accessorFn`, `id`, `header`, `cell`, `size`, `enableSorting`, `enableHiding`, `aggregationFn`, `spanRows` and `spanColumns`.

See [Columns](../guides/columns.md) for how to use them.

## Advanced filter

| Option | Type | What it does |
| --- | --- | --- |
| `enableAdvancedFilter` | `boolean` | Set `false` to leave the column out of the Advanced Filter. |

## Aggregation

| Option | Type | What it does |
| --- | --- | --- |
| `aggregationOptions` | `string[]` | Aggregation names offered in the column menu; the data type's list when omitted. |

## Cell editing

| Option | Type | What it does |
| --- | --- | --- |
| `editable` | `boolean \| ((cell: Cell<TFeatures, TData, TValue>) => boolean)` | Whether the column's cells can be edited; a function decides per cell. Off when omitted. |
| `cellEditor` | `string \| CellEditor<TFeatures, TData, TValue>` | A Cell Editor, or one by name (built-in or from `cellEditors`); the data type's editor when omitted. |
| `editorOptions` | `readonly CellEditorOption[]` | Choices the `"select"` and `"multiSelect"` Cell Editors offer. |
| `editorIcon` | `ReactNode` | Replaces the icon of the column's popup editor, e.g. the arrow of a dropdown; `false` hides it. |
| `editorClearable` | `boolean` | Whether the option lists end with "Clear selection". On when omitted. |
| `editorPlaceholder` | `string \| ((cell: Cell<TFeatures, TData, TValue>) => string \| undefined)` | Shows in the Cell Editor's empty input, for the built-in editors that take typing; a function decides per cell. |

## Cell flash

| Option | Type | What it does |
| --- | --- | --- |
| `enableCellFlash` | `boolean` | Highlights a cell briefly when new rows change its value. |
| `cellFlashDuration` | `number` | Length of the flash in milliseconds; 500 when omitted. |

## Cell formula

| Option | Type | What it does |
| --- | --- | --- |
| `enableFormulas` | `boolean` | Text starting with "=" is a formula: the cell stores it and shows its result. Needs the `formulas` option. |

## Column group

| Option | Type | What it does |
| --- | --- | --- |
| `collapsible` | `boolean` | On a Column Group: it can collapse to its summary columns. Collapse is `columnVisibility`: when you control it, hide the `columnGroupShow: "collapsed"` columns of expanded groups yourself. |
| `initiallyCollapsed` | `boolean` | On a collapsible Column Group: it starts collapsed. |
| `columnGroupShow` | `ColumnGroupShow` | On a column inside a collapsible group: show it only while the group is expanded or collapsed. Unset = always. |

## Column menu

| Option | Type | What it does |
| --- | --- | --- |
| `columnMenuTrigger` | `ColumnMenuTrigger` | Overrides the grid's `columnMenuTrigger` for this column. |

## Column reordering

| Option | Type | What it does |
| --- | --- | --- |
| `enableReordering` | `boolean` | `false` keeps the column at its position: it can't be dragged or moved past. |

## Column text wrap

| Option | Type | What it does |
| --- | --- | --- |
| `wrapText` | `boolean` | Wraps long text onto more lines instead of cutting it off; pair with `rowHeight="auto"`. |

## Condition filter

| Option | Type | What it does |
| --- | --- | --- |
| `filterType` | `string` | The Condition Filter type; defaults to the data type's `filterType`. |

## Data types and locale

| Option | Type | What it does |
| --- | --- | --- |
| `dataType` | `DataGridDataType` | Sets the default formatter and alignment; `"text"` when omitted. |
| `formatOptions` | `FormatOptions` | Passed to the data type's `Intl` formatter, e.g. `{ currency: "EUR" }`. |
| `format` | `( value: TValue, context: CellFormatContext<TFeatures, TData> ) => string` | Replaces the data type's formatter for this column. |

## Draft, validation and saving

| Option | Type | What it does |
| --- | --- | --- |
| `validate` | `CellValidator<TData, TValue>` | Runs on each edit; an invalid or pending value stays in the Draft and isn't saved. |

## Filter row

| Option | Type | What it does |
| --- | --- | --- |
| `enableFilterRow` | `boolean` | `false` leaves this column's Filter Row cell empty. |

## Filter UI

| Option | Type | What it does |
| --- | --- | --- |
| `filterUI` | `(context: ColumnFilterUIContext<TFeatures, TData>) => ReactNode` | The column's filter UI, shown in its header filter popup and the filters panel; the Condition Filter by default. |

## Fixed column

| Option | Type | What it does |
| --- | --- | --- |
| `fixed` | `"start" \| "end" \| "auto" \| false` | `"start"` or `"end"` keeps the column pinned at that edge, outside the columns users pin; it can't be moved or unpinned. `"auto"` does so at the start only while other columns are pinned there. |

## Loading skeleton

| Option | Type | What it does |
| --- | --- | --- |
| `skeleton` | `DataGridSkeletonKind \| ((context: SkeletonCellContext<TFeatures, TData>) => ReactNode)` | The Loading Skeleton cell: a kind, or a renderer for custom cells. Defaults to the data type's kind. |

## Pivot mode

| Option | Type | What it does |
| --- | --- | --- |
| `enablePivot` | `boolean` | `false` keeps the column out of pivot and value columns. |

## Set Filter

| Option | Type | What it does |
| --- | --- | --- |
| `filter` | `DataGridFilterKind` | `"set"` for a Set Filter; defaults to the data type's `filter`, else `"condition"`. |
