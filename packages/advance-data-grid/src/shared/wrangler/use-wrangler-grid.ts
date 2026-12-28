import {
  createElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MutableRefObject,
  type ReactNode,
} from "react"

import type { ColumnMenuItem } from "@/headless/column-menu-feature"
import type {
  DataGridColumnDef,
  DataGridInstance,
  GridCell,
  GridColumn,
} from "@/headless/features"
import type { EditTransaction } from "@/headless/cell-editing-feature"
import { sameValue as sameEdit } from "@/headless/same-value"
import { useDataGrid } from "@/headless/use-data-grid"
import { getRangeCells } from "@/headless/range-cells"
import { sharedSubscribe } from "@/lib/shared-subscribe"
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
import { nestedSummary } from "@/shared/wrangler/use-wrangler-nested"
import {
  formatNumber,
  formatPercent,
  typeMark,
  useWrangler,
} from "@/shared/wrangler/wrangler-context"
import type { WranglerText } from "@/shared/wrangler/wrangler-text"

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
    row.original.after < 0 ? null : String(row.original.after + 1),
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
  /** An object or a list that can be opened; `name` says which. */
  | { kind: "nested"; value: object; name: string; removed: boolean }

const show = (value: unknown) =>
  value === null || value === undefined ? null : valueText(value)

function cellContent(
  column: WranglerDiffColumn,
  row: WranglerDiffRow,
  text: WranglerText,
  locale: string | undefined
): WranglerCellContent | undefined {
  if (isChanged(column, row)) {
    const short = (value: unknown) =>
      isNested(value) ? nestedSummary(value, text, locale) : show(value)
    return {
      kind: "change",
      before: short(column.before!.values[row.before]),
      after: short(column.after!.values[row.after]),
    }
  }
  // a row the operation removed never had the new column
  if (row.after < 0 && !column.before) return undefined
  const value = valueIn(column, row)
  const removed = row.after < 0 || column.change === "removed"
  if (!isNested(value)) return { kind: "value", value: show(value), removed }
  const name = text.nestedRow({
    column: column.name,
    row: formatNumber((row.after < 0 ? row.before : row.after) + 1, locale),
  })
  return { kind: "nested", value, name, removed }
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
  }
  /** The chosen column the grid's selection was last matched to. */
  syncedColumnRef: MutableRefObject<string | null>
}

/** The grid of the data as it is viewed, with a menu of operations on each column. */
export function useWranglerGrid(
  renderCell: (content: WranglerCellContent) => ReactNode,
  checkboxColumn: DataGridColumnDef<WranglerDiffRow>
): WranglerGridModel {
  const { wrangler, text, locale, enableCellEditing } = useWrangler()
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
      { ...checkboxColumn, fixed: "start" as const },
      rowNumberColumn,
      ...view.columns.map((column): DataGridColumnDef<WranglerDiffRow> => ({
        id: columnId(column.name),
        header: column.name,
        accessorFn: (row) => gridValue(column, row),
        dataType: column.type,
        format: (value) => show(value) ?? "",
        size: 180,
        minSize: 110,
        // an object or a list is opened, never typed over
        editable: (cell) =>
          canEdit && !isNested(valueIn(column, cell.row.original)),
        ...editorOf(column),
        cell: ({ row }) => {
          const content = cellContent(column, row.original, text, locale)
          return content ? renderCell(content) : null
        },
      })),
    ],
    [view, renderCell, checkboxColumn, text, locale, canEdit]
  )
  const grid = useDataGrid<WranglerDiffRow>({
    data: view.rows,
    columns,
    getRowId: (row) => String(row.id),
    enableSorting: false,
    enableFillHandle: canEdit,
    onEditTransaction: editCells,
    // the steps have their own undo
    editHistoryDepth: 0,
    enableFilterRow: filtersOpen,
    enableColumnSelection: true,
    enableRowSelection: viewing === "latest",
    enableColumnReordering: false,
    columnMenuTrigger: draft ? "none" : "both",
    columnMenuItems: (_, { column }) => {
      const target = byId.get(column.id)
      if (!target?.after) return []
      const submenus = new Map<string, ColumnMenuItem>()
      for (const operation of operations) {
        const params = paramsForColumn(operation, target)
        if (!params) continue
        let menu = submenus.get(operation.category)
        if (!menu) {
          menu = {
            id: operation.category,
            label: operation.category,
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
    [byId]
  )
  useClearedRowChecks(grid, wrangler.table.rowSet)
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

/** Rows and columns picked in the grid, and what can be done with them; `undefined` when nothing is. */
export function useWranglerSelection(grid: DataGridInstance<WranglerDiffRow>) {
  const { wrangler, text, locale, sheetName } = useWrangler()
  const { view, viewing, table, operations } = wrangler
  const filteredRows = grid.getFilteredRowModel().rows
  const filtered = filteredRows.length < view.rows.length

  const addSheet = (name: string, part: WranglerTable) =>
    wrangler.addSheet({
      name,
      data: wranglerRecords(part),
      columns: part.columns.map((column) => ({
        name: column.name,
        type: column.type,
      })),
    })
  const shownIds = () => new Set(filteredRows.map((row) => row.original.id))
  const filter = filtered
    ? {
        label: text.shownRows({
          shown: formatNumber(filteredRows.length, locale),
          total: formatNumber(view.rows.length, locale),
        }),
        clear: () => {
          grid.setGlobalFilter(undefined)
          grid.setColumnFilters([])
        },
        extract:
          viewing === "latest" && filteredRows.length > 0
            ? () =>
                addSheet(
                  text.extractedSheet({ sheet: sheetName }),
                  selectFromTable(table, { rowIds: shownIds() })
                )
            : undefined,
      }
    : undefined

  const picked = viewing === "latest" ? getPicked(grid, view.rows) : undefined
  if (!picked) return { filter, selection: undefined }
  const { rowIds, columns } = picked
  const clear = () => {
    grid.clearRowSelection()
    grid.setCellSelection([])
  }
  // whole columns mean the rows that are shown
  const partRows = rowIds ? new Set(rowIds) : filtered ? shownIds() : undefined
  const getPart = () => selectFromTable(table, { rowIds: partRows, columns })
  const rowCount = partRows?.size ?? table.rowIds.length
  const canRun = (id: string) => operations.some((item) => item.id === id)
  const count = (value: number) => ({
    count: value,
    label: formatNumber(value, locale),
  })
  const act = (run: () => void) => () => {
    run()
    clear()
  }
  const failed = hasFailedStep(wrangler.results)
  const actions = [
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
      run: act(() =>
        addSheet(text.extractedSheet({ sheet: sheetName }), getPart())
      ),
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
  return {
    filter,
    selection: {
      label: text.selection,
      title: [
        rowIds && text.selectedRows(count(rowIds.length)),
        columns && text.selectedColumns(count(columns.length)),
      ]
        .filter(Boolean)
        .join(" × "),
      actions,
      clear,
      clearLabel: text.clearSelection,
    },
  }
}

/** The checked rows, else whole columns, else the rows and columns a range of cells covers. */
function getPicked(
  grid: DataGridInstance<WranglerDiffRow>,
  rows: readonly WranglerDiffRow[]
): { rowIds?: number[]; columns?: string[] } | undefined {
  const checks = grid.atoms.rowSelection.get()
  const checked = rows.filter((row) => checks[row.id]).map((row) => row.id)
  const range = getRangeCells(grid)
  const nameOf = (id: string) =>
    id.startsWith(columnPrefix) ? [id.slice(columnPrefix.length)] : []
  const whole = range.columns.flatMap((column) =>
    column.getIsSelected() ? nameOf(column.id) : []
  )
  const columns = whole.length ? whole : undefined
  if (checked.length) return { rowIds: checked, columns }
  if (columns) return { columns }
  if (!grid.getHasCellRange()) return undefined
  const rowIds = new Set<number>()
  const names = new Set<string>()
  for (const bound of grid.getCellSelectionBounds()) {
    for (let r = bound.minRowIndex; r <= bound.maxRowIndex; r++) {
      const row = range.rows[r]?.original as WranglerDiffRow | undefined
      if (row) rowIds.add(row.id)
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
