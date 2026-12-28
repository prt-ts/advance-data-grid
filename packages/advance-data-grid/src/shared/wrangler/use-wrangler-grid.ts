import {
  createElement,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type MutableRefObject,
  type ReactNode,
} from "react"

import type { CellMenuItem } from "@/headless/cell-menu-feature"
import type { ColumnMenuItem } from "@/headless/column-menu-feature"
import type {
  DataGridColumnDef,
  DataGridInstance,
  GridCell,
  GridColumn,
  GridRow,
} from "@/headless/features"
import type { EditTransaction } from "@/headless/cell-editing-feature"
import { sameValue as sameEdit } from "@/headless/same-value"
import { useDataGrid } from "@/headless/use-data-grid"
import { getRangeCells } from "@/headless/range-cells"
import { sharedSubscribe } from "@/lib/shared-subscribe"
import { rowSelectionColumnId } from "@/shared/control-columns"
import { useGridContext, useLayoutContext } from "@/shared/data-grid-context"
import {
  sameValue,
  type WranglerChange,
  type WranglerDiffColumn,
  type WranglerDiffRow,
} from "@/shared/wrangler/diff"
import {
  paramsForColumn,
  stepValue,
  type EditedCell,
} from "@/shared/wrangler/operations"
import { profileWranglerColumn } from "@/shared/wrangler/profile"
import { hasFailedStep } from "@/shared/wrangler/steps"
import {
  hasTime,
  isNested,
  valueText,
  wranglerRecords,
  type WranglerColumn,
  type WranglerTable,
} from "@/shared/wrangler/table"
import {
  selectFromTable,
  transposeLimit,
  transposeWranglerTable,
} from "@/shared/wrangler/transpose"
import {
  NestedContext,
  nestedSize,
  nestedSummary,
  type NestedCell,
} from "@/shared/wrangler/use-wrangler-nested"
import {
  formatNumber,
  formatPercent,
  typeMark,
  useWrangler,
  type WranglerContextValue,
} from "@/shared/wrangler/wrangler-context"
import { textFields } from "@/shared/wrangler/use-wrangler-workspace"

// the grid filters and copies a text column as text, whatever each value is
const gridValue = (column: WranglerDiffColumn, row: WranglerDiffRow) => {
  const value = valueIn(column, row)
  return column.type === "text" && value !== null
    ? valueText(value, true)
    : value
}

// how a column is edited; a boolean's toggle would hide what the cell shows
function editorOf({ type, after }: WranglerDiffColumn) {
  if (type === "boolean") {
    return {
      cellEditor: "select",
      editorOptions: [
        { value: true, label: "true" },
        { value: false, label: "false" },
      ],
    }
  }
  const timed =
    type === "date" &&
    after?.values.some((value) => value instanceof Date && hasTime(value))
  return timed ? { cellEditor: "datetime" } : {}
}

const columnPrefix = "column:"
const columnId = (name: string) => `${columnPrefix}${name}`
export const rowNumberColumnId = "row-number"

function RowNumberHeader() {
  const { text } = useWrangler()
  return createElement(
    "span",
    { role: "img", "aria-label": text.rowNumber },
    "#"
  )
}

const rowNumberColumn: DataGridColumnDef<WranglerDiffRow> = {
  id: rowNumberColumnId,
  size: 64,
  header: RowNumberHeader,
  cell: ({ row }) =>
    row.original.after < 0 || row.getIsGrouped()
      ? null
      : String(row.original.after + 1),
  fixed: "start",
  enableSorting: false,
  enableResizing: false,
  enableCellSelection: false,
  enableHiding: false,
  columnMenuTrigger: "none",
}

const valueIn = (column: WranglerDiffColumn, row: WranglerDiffRow) =>
  row.after >= 0 && column.after
    ? column.after.values[row.after]
    : row.before >= 0
      ? (column.before?.values[row.before] ?? null)
      : null

const isChanged = (column: WranglerDiffColumn, row: WranglerDiffRow) =>
  column.change === "changed" &&
  row.before >= 0 &&
  row.after >= 0 &&
  !sameValue(column.before!.values[row.before], column.after!.values[row.after])

/** What a cell of the diff shows: one value, maybe removed, or an old and a new one. */
export type WranglerCellContent =
  | { kind: "value"; value: string | null; removed: boolean }
  | { kind: "change"; before: string | null; after: string | null }
  /** An object or a list that can be opened. */
  | { kind: "nested"; cell: NestedCell; removed: boolean }

const show = (value: unknown) =>
  value === null || value === undefined ? null : valueText(value)

type Naming = Pick<WranglerContextValue, "text" | "locale" | "nameCell">

/** What can be opened in the cell of `gridRow`; a changed cell shows two values, and a group row stands for several. */
function nestedCell(
  grid: Pick<DataGridInstance<WranglerDiffRow>, "getRowModel">,
  column: WranglerDiffColumn,
  gridRow: GridRow<WranglerDiffRow>,
  naming: Naming
): NestedCell | undefined {
  const row = gridRow.original
  if (gridRow.getIsGrouped() || isChanged(column, row)) return undefined
  const value = valueIn(column, row)
  if (!isNested(value)) return undefined
  return {
    value,
    name: naming.nameCell(column.name, row.after < 0 ? row.before : row.after),
    getNeighbour: (step) => {
      const { rows } = grid.getRowModel()
      const at = rows.findIndex(({ id }) => id === gridRow.id)
      if (at < 0) return undefined
      for (let index = at + step; rows[index]; index += step) {
        const found = nestedCell(
          grid,
          column,
          rows[index] as GridRow<WranglerDiffRow>,
          naming
        )
        if (found) return found
      }
      return undefined
    },
    select: () =>
      (grid as DataGridInstance<WranglerDiffRow>).setFocusedCell(
        gridRow.id,
        columnId(column.name)
      ),
  }
}

function cellContent(
  grid: Parameters<typeof nestedCell>[0],
  column: WranglerDiffColumn,
  gridRow: GridRow<WranglerDiffRow>,
  naming: Naming
): WranglerCellContent | undefined {
  const row = gridRow.original
  const short = (value: unknown) =>
    isNested(value)
      ? nestedSummary(value, naming.text, naming.locale)
      : show(value)
  if (gridRow.getIsGrouped()) {
    return { kind: "value", value: short(valueIn(column, row)), removed: false }
  }
  if (isChanged(column, row)) {
    return {
      kind: "change",
      before: short(column.before!.values[row.before]),
      after: short(column.after!.values[row.after]),
    }
  }
  // a row the operation removed never had the new column
  if (row.after < 0 && !column.before) return undefined
  const removed = row.after < 0 || column.change === "removed"
  const cell = nestedCell(grid, column, gridRow, naming)
  return cell
    ? { kind: "nested", cell, removed }
    : { kind: "value", value: show(valueIn(column, row)), removed }
}

export interface WranglerGridModel {
  grid: DataGridInstance<WranglerDiffRow>
  getColumn: (
    column: GridColumn<WranglerDiffRow>
  ) => WranglerDiffColumn | undefined
  /** The row of filters under the headers. */
  filters: { label: string; open: boolean; toggle: () => void }
  /** Whether a cell is right-aligned, and how the shown step changes it. */
  getCell: (cell: GridCell<WranglerDiffRow>) => {
    isNumber: boolean
    change: WranglerChange | undefined
    /** The app's style for its value. */
    style: CSSProperties | undefined
  }
  /** The chosen column the grid's selection was last matched to. */
  syncedColumnRef: MutableRefObject<string | null>
}

/** The grid of the data as it is viewed, with a menu of operations on each column. */
export function useWranglerGrid(
  renderCell: (content: WranglerCellContent) => ReactNode,
  checkboxColumn: DataGridColumnDef<WranglerDiffRow>
): WranglerGridModel {
  const context = useWrangler()
  const { wrangler, text, locale, nameCell, readOnly, look } = context
  const { enableCellEditing } = context
  const { frozenColumns = 0, cellStyle, groupBy } = look
  const open = useContext(NestedContext)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const syncedColumnRef = useRef<string | null>(null)
  const { view, viewing, operations, startOperation, draft } = wrangler
  // a step can only follow the latest data
  const canEdit =
    enableCellEditing &&
    viewing === "latest" &&
    !hasFailedStep(wrangler.results) &&
    operations.some((operation) => operation.id === "editCells")
  const editCells = ({ changes }: EditTransaction) => {
    // an editor may still be open when editing is turned off
    if (!canEdit) return
    const cells = changes
      .filter((change) => !sameEdit(change.oldValue, change.newValue))
      .map((change): EditedCell => ({
        row: Number(change.rowId),
        column: change.columnId.slice(columnPrefix.length),
        value: stepValue(change.newValue),
        was: stepValue(change.oldValue),
      }))
    if (cells.length) wrangler.applyOperation("editCells", { cells })
  }
  const byId = useMemo(
    () => new Map(view.columns.map((item) => [columnId(item.name), item])),
    [view]
  )
  const columns = useMemo(
    () => [
      // rows are checked to change them
      ...(readOnly ? [] : [{ ...checkboxColumn, fixed: "start" as const }]),
      rowNumberColumn,
      ...view.columns.map((column, at): DataGridColumnDef<WranglerDiffRow> => ({
        id: columnId(column.name),
        header: column.name,
        accessorFn: (row) => gridValue(column, row),
        dataType: column.type,
        format: (value) => show(value) ?? "",
        fixed: at < frozenColumns ? "start" : undefined,
        aggregatedCell: () => null,
        size: 180,
        minSize: 110,
        // an object or a list is opened, never typed over
        editable: (cell) =>
          canEdit && !isNested(valueIn(column, cell.row.original)),
        ...editorOf(column),
        cell: ({ row, table }) => {
          const content = cellContent(
            table as DataGridInstance<WranglerDiffRow>,
            column,
            row as GridRow<WranglerDiffRow>,
            { text, locale, nameCell }
          )
          return content ? renderCell(content) : null
        },
      })),
    ],
    [
      view,
      renderCell,
      checkboxColumn,
      text,
      locale,
      nameCell,
      canEdit,
      readOnly,
      frozenColumns,
    ]
  )
  const groupColumnId =
    groupBy !== undefined && byId.has(columnId(groupBy))
      ? columnId(groupBy)
      : undefined
  const grouping = useMemo(
    () => (groupColumnId ? [groupColumnId] : []),
    [groupColumnId]
  )
  const columnItems = (column: { id: string }) => {
    const target = byId.get(column.id)
    if (!target?.after || readOnly) return []
    const submenus = new Map<string, ColumnMenuItem>()
    for (const operation of operations) {
      const params = paramsForColumn(operation, target.after)
      if (!params) continue
      let menu = submenus.get(operation.category)
      if (!menu) {
        menu = {
          id: operation.category,
          label: operation.category,
          group: "operations",
          items: [],
        }
        submenus.set(operation.category, menu)
      }
      menu.items!.push({
        id: operation.id,
        label: operation.label,
        onSelect: () => startOperation(operation.id, params),
      })
    }
    return [...submenus.values()]
  }
  const grid = useDataGrid<WranglerDiffRow>({
    data: view.rows,
    columns,
    state: { grouping },
    initialState: { expanded: true },
    loading: look.loading,
    getRowId: (row) => String(row.id),
    enableSorting: false,
    enableFillHandle: canEdit,
    onEditTransaction: editCells,
    // the steps have their own undo
    editHistoryDepth: 0,
    enableFilterRow: filtersOpen,
    enableColumnSelection: true,
    enableRowSelection: viewing === "latest" && !readOnly,
    enableColumnReordering: false,
    columnMenuTrigger: draft || readOnly ? "none" : "both",
    columnMenuItems: (_, { column }) => columnItems(column),
    cellMenuItems: (builtIn, { table, cell }) => {
      const instance = table as DataGridInstance<WranglerDiffRow>
      const row = cell.row as GridRow<WranglerDiffRow>
      const column = byId.get(cell.column.id)
      const nested =
        column && nestedCell(instance, column, row, { text, locale, nameCell })
      const items: CellMenuItem[] = nested
        ? [
            {
              id: "openNested",
              label: text.openNested({
                name: nested.name,
                content: nestedSize(nested.value, text, locale),
              }),
              group: "open",
              onSelect: () => open?.(nested),
            },
          ]
        : []
      items.push(
        ...builtIn.filter(
          ({ id, group }) =>
            group === "size" ||
            (group === "clipboard" &&
              (canEdit || (id !== "cut" && id !== "paste")))
        )
      )
      if (readOnly || draft || viewing !== "latest") return items
      // the selection when there is one, else the cell's row and column
      const picked = getPicked(instance, view.rows) ?? {
        rowIds: row.getIsGrouped() ? undefined : [row.original.id],
        columns: column && [column.name],
      }
      const filtered =
        instance.getFilteredRowModel().rows.length < view.rows.length
      return [
        ...items,
        ...selectionActions(instance, picked, filtered, context).map(
          ({ id, label, disabled, run }) => ({
            id,
            label,
            disabled,
            group: "selection",
            onSelect: run,
          })
        ),
        ...columnItems(cell.column),
      ]
    },
  })
  // apart from the grid, which changes more often
  const lookups = useMemo<Pick<WranglerGridModel, "getColumn" | "getCell">>(
    () => ({
      getColumn: (column) => byId.get(column.id),
      getCell: (cell) => {
        const column = byId.get(cell.column.id)
        const row = cell.row.original
        return {
          isNumber: column?.type === "number",
          style:
            column &&
            cellStyle &&
            // in a group, the heading shows the value and the rows under it are blank
            (cell.row.getIsGrouped()
              ? cell.getIsGrouped()
              : !cell.getIsPlaceholder())
              ? cellStyle(valueIn(column, row), column.name)
              : undefined,
          change:
            row.after < 0
              ? "removed"
              : column && column.change === "changed"
                ? isChanged(column, row)
                  ? "changed"
                  : undefined
                : column?.change,
        }
      },
    }),
    [byId, cellStyle]
  )
  useClearedRowChecks(grid, wrangler.table.rowSet)
  useClosedEditor(grid, canEdit)
  useClearedFilters(grid, view.columns)
  return {
    grid,
    ...lookups,
    syncedColumnRef,
    filters: {
      label: text.filters,
      open: filtersOpen,
      toggle: () => setFiltersOpen(!filtersOpen),
    },
  }
}

// grouping makes new rows that reuse the old ids
function useClearedRowChecks(
  grid: DataGridInstance<WranglerDiffRow>,
  rowSet: object
) {
  const latest = useRef(grid)
  useEffect(() => {
    latest.current = grid
  })
  const known = useRef(rowSet)
  useEffect(() => {
    if (known.current === rowSet) return
    known.current = rowSet
    latest.current.clearRowSelection()
  }, [rowSet])
}

/** Closes an open editor when editing is turned off. */
function useClosedEditor(
  grid: DataGridInstance<WranglerDiffRow>,
  canEdit: boolean
) {
  const latest = useRef(grid)
  useEffect(() => {
    latest.current = grid
  })
  useEffect(() => {
    if (!canEdit && latest.current.getEditingCell()) latest.current.cancelEdit()
  }, [canEdit])
}

// a condition for text means nothing once the column holds numbers
function useClearedFilters(
  grid: DataGridInstance<WranglerDiffRow>,
  columns: readonly WranglerDiffColumn[]
) {
  const latest = useRef(grid)
  useEffect(() => {
    latest.current = grid
  })
  const known = useRef(new Map<string, string>())
  useEffect(() => {
    const changed = new Set<string>()
    for (const { name, type } of columns) {
      const old = known.current.get(columnId(name))
      if (old !== undefined && old !== type) changed.add(columnId(name))
      known.current.set(columnId(name), type)
    }
    const filters = latest.current.atoms.columnFilters.get()
    if (filters.some(({ id }) => changed.has(id))) {
      latest.current.setColumnFilters(
        filters.filter(({ id }) => !changed.has(id))
      )
    }
  }, [columns])
}

interface Picked {
  rowIds?: number[]
  columns?: string[]
}

const shownRowIds = (grid: DataGridInstance<WranglerDiffRow>) =>
  new Set(grid.getFilteredRowModel().rows.map((row) => row.original.id))

const addPartAsSheet = (
  { wrangler, text, sheetName }: WranglerContextValue,
  part: WranglerTable
) =>
  wrangler.addSheet({
    name: text.extractedSheet({ sheet: sheetName }),
    data: wranglerRecords(part),
    columns: part.columns.map(({ name, type }) => ({ name, type })),
  })

/** What can be done with the picked rows and columns. */
function selectionActions(
  grid: DataGridInstance<WranglerDiffRow>,
  { rowIds, columns }: Picked,
  filtered: boolean,
  context: WranglerContextValue
) {
  const { wrangler, text, locale, sheetName } = context
  const { table, operations } = wrangler
  // whole columns mean the rows that are shown
  const partRows = rowIds
    ? new Set(rowIds)
    : filtered
      ? shownRowIds(grid)
      : undefined
  const getPart = () => selectFromTable(table, { rowIds: partRows, columns })
  const rowCount = partRows?.size ?? table.rowIds.length
  const canRun = (id: string) => operations.some((item) => item.id === id)
  const act = (run: () => void) => () => {
    run()
    clearSelection(grid)
  }
  const failed = hasFailedStep(wrangler.results)
  return [
    ...(rowIds && canRun("dropRows")
      ? [
          {
            id: "removeRows" as const,
            label: text.removeRows,
            disabled: failed,
            run: act(() =>
              wrangler.applyOperation("dropRows", { rows: rowIds })
            ),
          },
        ]
      : []),
    ...(columns && canRun("dropColumns")
      ? [
          {
            id: "removeColumns" as const,
            label: text.removeColumns,
            disabled: failed,
            run: act(() => wrangler.applyOperation("dropColumns", { columns })),
          },
        ]
      : []),
    {
      id: "extract" as const,
      label: text.extract,
      disabled: false,
      run: act(() => addPartAsSheet(context, getPart())),
    },
    {
      id: "transpose" as const,
      label: text.transpose,
      disabled: rowCount > transposeLimit,
      title:
        rowCount > transposeLimit
          ? text.transposeLimit({ limit: formatNumber(transposeLimit, locale) })
          : undefined,
      run: act(() =>
        wrangler.addSheet({
          name: text.transposedSheet({ sheet: sheetName }),
          ...transposeWranglerTable(getPart()),
        })
      ),
    },
  ]
}

function clearSelection(grid: DataGridInstance<WranglerDiffRow>) {
  grid.clearRowSelection()
  grid.setCellSelection([])
}

/** Rows and columns picked in the grid, and what can be done with them; `undefined` when nothing is. */
export function useWranglerSelection(grid: DataGridInstance<WranglerDiffRow>) {
  const context = useWrangler()
  const { wrangler, text, locale, readOnly } = context
  const { view, viewing, table, draft } = wrangler
  const shown = grid.getFilteredRowModel().rows.length
  const filtered = shown < view.rows.length
  const filter = filtered
    ? {
        label: text.shownRows({
          shown: formatNumber(shown, locale),
          total: formatNumber(view.rows.length, locale),
        }),
        clear: () => {
          grid.setGlobalFilter(undefined)
          grid.setColumnFilters([])
        },
        extract:
          viewing === "latest" && shown > 0 && !readOnly
            ? () =>
                addPartAsSheet(
                  context,
                  selectFromTable(table, { rowIds: shownRowIds(grid) })
                )
            : undefined,
      }
    : undefined

  const picked =
    viewing === "latest" && !readOnly ? getPicked(grid, view.rows) : undefined
  const count = (value: number) => ({
    count: value,
    label: formatNumber(value, locale),
  })
  return {
    filter,
    selection: picked && {
      label: text.selection,
      title: [
        picked.rowIds && text.selectedRows(count(picked.rowIds.length)),
        picked.columns && text.selectedColumns(count(picked.columns.length)),
      ]
        .filter(Boolean)
        .join(" × "),
      actions: selectionActions(grid, picked, filtered, context).map(
        (action) => ({
          ...action,
          shortLabel:
            action.id === "extract" || action.id === "transpose"
              ? text.shortActions[action.id]
              : // both are there when the selection has rows and columns
                picked.rowIds && picked.columns
                ? action.label
                : text.shortActions.remove,
          // names the icon when there is no room for the text
          title:
            "title" in action && action.title ? action.title : action.label,
        })
      ),
      clear: () => clearSelection(grid),
      clearLabel: text.clearSelection,
    },
    /** Delete removes whole columns, and checked rows from the start of a row; elsewhere it clears the cells. */
    removeOnKey: (event: KeyboardEvent<HTMLElement>) => {
      if (
        (event.key !== "Delete" && event.key !== "Backspace") ||
        event.shiftKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        !picked ||
        draft
      ) {
        return
      }
      const target = event.target as HTMLElement
      const cell = target.closest<HTMLElement>('[role="gridcell"]')
      const onHeader = target.getAttribute("role") === "columnheader"
      if (!event.currentTarget.contains(target) || (!cell && !onHeader)) return
      if (target.closest(textFields)) return
      const checked = Object.values(grid.atoms.rowSelection.get()).some(Boolean)
      const { columnId: focused } = cell?.dataset ?? {}
      const wanted = checked
        ? focused === rowSelectionColumnId || focused === rowNumberColumnId
          ? "removeRows"
          : undefined
        : getWholeColumns(grid).length
          ? "removeColumns"
          : undefined
      const action = selectionActions(grid, picked, filtered, context).find(
        ({ id }) => id === wanted
      )
      if (!action || action.disabled) return
      event.preventDefault()
      action.run()
    },
  }
}

const nameOf = (id: string) =>
  id.startsWith(columnPrefix) ? [id.slice(columnPrefix.length)] : []

const getWholeColumns = (grid: DataGridInstance<WranglerDiffRow>) =>
  getRangeCells(grid).columns.flatMap((column) =>
    column.getIsSelected() ? nameOf(column.id) : []
  )

/** The checked rows, else whole columns, else the rows and columns a range of cells covers. */
function getPicked(
  grid: DataGridInstance<WranglerDiffRow>,
  rows: readonly WranglerDiffRow[]
): Picked | undefined {
  const checks = grid.atoms.rowSelection.get()
  const checked = rows.filter((row) => checks[row.id]).map((row) => row.id)
  const range = getRangeCells(grid)
  const whole = getWholeColumns(grid)
  const columns = whole.length ? whole : undefined
  if (checked.length) return { rowIds: checked, columns }
  if (columns) return { columns }
  if (!grid.getHasCellRange()) return undefined
  const rowIds = new Set<number>()
  const names = new Set<string>()
  for (const bound of grid.getCellSelectionBounds()) {
    for (let r = bound.minRowIndex; r <= bound.maxRowIndex; r++) {
      const row = range.rows[r] as GridRow<WranglerDiffRow> | undefined
      // a group row stands for the rows under it
      if (row && !row.getIsGrouped()) rowIds.add(row.original.id)
    }
    for (let c = bound.minColumnIndex; c <= bound.maxColumnIndex; c++) {
      const id = range.columns[c]?.id
      if (id) nameOf(id).forEach((name) => names.add(name))
    }
  }
  if (!rowIds.size || !names.size) return undefined
  return { rowIds: [...rowIds], columns: [...names] }
}

/** A column header's name, type, statistics and change. */
export function useWranglerHeader(column: WranglerDiffColumn) {
  const { text, locale, layout } = useWrangler()
  const values: WranglerColumn = (column.after ?? column.before)!
  const profile = profileWranglerColumn(values)
  return {
    values,
    showCharts: layout.parts.charts,
    typeName: text.types[column.type],
    typeMark: typeMark[column.type],
    changeName: column.change ? text.changes[column.change] : undefined,
    statistics: `${
      profile.missing
        ? `${text.headerMissing({ percent: formatPercent(profile.missing, profile.count, locale) })} · `
        : ""
    }${text.headerDistinct({ count: formatNumber(profile.distinct, locale) })}`,
  }
}

/** Keeps the chosen column and the grid's selection the same, and brings changed columns into view; goes inside the grid. */
export function WranglerColumnSync({
  syncedColumnRef,
}: Pick<WranglerGridModel, "syncedColumnRef">) {
  const { wrangler } = useWrangler()
  const { view, viewing, selectedColumn, selectColumn } = wrangler
  const { scrollToColumn, columns } = useLayoutContext("DataWrangler")
  const grid = useGridContext("DataWrangler")
  const getChosen = () =>
    columns
      .find((column) => column.getIsOnlySelected())
      ?.id.slice(columnPrefix.length)
  const chosen = useSyncExternalStore(
    sharedSubscribe(grid.atoms, "cellSelection"),
    getChosen,
    getChosen
  )
  const show = (name: string) => {
    const index = columns.findIndex((column) => column.id === columnId(name))
    if (index >= 0) scrollToColumn(index)
    return columns[index]
  }
  const latest = useRef({ chosen, selectedColumn, selectColumn, show })
  useEffect(() => {
    latest.current = { chosen, selectedColumn, selectColumn, show }
  })
  const lastChosen = useRef(chosen)
  useEffect(() => {
    if (chosen === lastChosen.current) return
    lastChosen.current = chosen
    if (chosen !== undefined && chosen !== latest.current.selectedColumn) {
      latest.current.selectColumn(chosen)
    }
  }, [chosen])
  useEffect(() => {
    // a grid that comes back keeps its selection, unless another column was chosen meanwhile
    if (selectedColumn === syncedColumnRef.current) return
    syncedColumnRef.current = selectedColumn
    if (selectedColumn === null || selectedColumn === latest.current.chosen) {
      return
    }
    latest.current.show(selectedColumn)?.select()
  }, [selectedColumn, syncedColumnRef])
  useEffect(() => {
    if (viewing !== "preview" && viewing !== "step") return
    const changed = view.columns.find((column) => column.change)
    if (changed && !view.replaced) latest.current.show(changed.name)
  }, [view, viewing])
  return null
}
