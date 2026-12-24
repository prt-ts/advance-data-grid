import { useEffect, useMemo, useRef, type ReactNode } from "react"

import type { ColumnMenuItem } from "@/headless/column-menu-feature"
import type {
  DataGridColumnDef,
  DataGridInstance,
  GridCell,
  GridColumn,
} from "@/headless/features"
import { useDataGrid } from "@/headless/use-data-grid"
import { useLayoutContext } from "@/shared/data-grid-context"
import {
  sameValue,
  type WranglerChange,
  type WranglerDiffColumn,
  type WranglerDiffRow,
} from "@/shared/wrangler/diff"
import { paramsForColumn } from "@/shared/wrangler/operations"
import { profileWranglerColumn } from "@/shared/wrangler/profile"
import { valueText, type WranglerColumn } from "@/shared/wrangler/table"
import {
  formatNumber,
  formatPercent,
  typeMark,
  useWrangler,
} from "@/shared/wrangler/wrangler-context"

const columnId = (name: string) => `column:${name}`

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

const show = (value: unknown) =>
  value === null || value === undefined ? null : valueText(value)

function cellContent(
  column: WranglerDiffColumn,
  row: WranglerDiffRow
): WranglerCellContent | undefined {
  if (isChanged(column, row)) {
    return {
      kind: "change",
      before: show(column.before!.values[row.before]),
      after: show(column.after!.values[row.after]),
    }
  }
  // a row the operation removed never had the new column
  if (row.after < 0 && !column.before) return undefined
  return {
    kind: "value",
    value: show(valueIn(column, row)),
    removed: row.after < 0 || column.change === "removed",
  }
}

export interface WranglerGridModel {
  grid: DataGridInstance<WranglerDiffRow>
  getColumn: (
    column: GridColumn<WranglerDiffRow>
  ) => WranglerDiffColumn | undefined
  /** Whether a cell is right-aligned, and how the shown step changes it. */
  getCell: (cell: GridCell<WranglerDiffRow>) => {
    isNumber: boolean
    change: WranglerChange | undefined
  }
}

/** The grid of the data as it is viewed, with a menu of operations on each column. */
export function useWranglerGrid(
  renderCell: (content: WranglerCellContent) => ReactNode
): WranglerGridModel {
  const { wrangler } = useWrangler()
  const { view, operations, startOperation, draft } = wrangler
  const byId = useMemo(
    () => new Map(view.columns.map((item) => [columnId(item.name), item])),
    [view]
  )
  const columns = useMemo(
    () =>
      view.columns.map((column): DataGridColumnDef<WranglerDiffRow> => ({
        id: columnId(column.name),
        header: column.name,
        accessorFn: (row) => valueIn(column, row),
        size: 180,
        minSize: 110,
        cell: ({ row }) => {
          const content = cellContent(column, row.original)
          return content ? renderCell(content) : null
        },
      })),
    [view, renderCell]
  )
  const grid = useDataGrid<WranglerDiffRow>({
    data: view.rows,
    columns,
    getRowId: (row) => String(row.id),
    enableSorting: false,
    enableColumnFilters: false,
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
  const lookups = useMemo<Omit<WranglerGridModel, "grid">>(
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
  return { grid, ...lookups }
}

/** A column header's name, type, statistics and change. */
export function useWranglerHeader(column: WranglerDiffColumn) {
  const { wrangler, text, locale } = useWrangler()
  const values: WranglerColumn = (column.after ?? column.before)!
  const profile = profileWranglerColumn(values)
  const selected = wrangler.selectedColumn === column.name
  return {
    values,
    selected,
    toggle: () => wrangler.selectColumn(selected ? null : column.name),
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

/** Brings the first column an operation changed into view; goes inside the grid. */
export function WranglerShowChange() {
  const { wrangler } = useWrangler()
  const { view, viewing } = wrangler
  const { scrollToColumn } = useLayoutContext("DataWrangler")
  const latest = useRef(scrollToColumn)
  useEffect(() => {
    latest.current = scrollToColumn
  })
  useEffect(() => {
    if (viewing !== "preview" && viewing !== "step") return
    const index = view.columns.findIndex((column) => column.change)
    if (index >= 0 && !view.replaced) latest.current(index)
  }, [view, viewing])
  return null
}
