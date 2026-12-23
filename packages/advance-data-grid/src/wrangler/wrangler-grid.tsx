"use client"

import { useCallback, useEffect, useId, useMemo, useRef } from "react"

import { DataGridBody } from "@/components/data-grid/data-grid-body"
import { DataGridCell } from "@/components/data-grid/data-grid-cell"
import { useLayoutContext } from "@/components/data-grid/data-grid-context"
import { framedGridClass } from "@/components/data-grid/data-grid-frame"
import {
  DataGridHeader,
  DataGridHeaderCell,
} from "@/components/data-grid/data-grid-header"
import { DataGridRoot } from "@/components/data-grid/data-grid-root"
import { DataGridRow } from "@/components/data-grid/data-grid-row"
import type { ColumnMenuItem } from "@/headless/column-menu-feature"
import type {
  DataGridColumnDef,
  GridCell,
  GridHeader,
  GridRow,
} from "@/headless/features"
import { useDataGrid } from "@/headless/use-data-grid"
import { cn } from "@/lib/utils"
import {
  sameValue,
  type WranglerChange,
  type WranglerDiffColumn,
  type WranglerDiffRow,
} from "@/wrangler/diff"
import { paramsForColumn } from "@/wrangler/operations"
import { profileWranglerColumn } from "@/wrangler/profile"
import { valueText } from "@/wrangler/table"
import {
  formatNumber,
  formatPercent,
  typeMark,
  useWrangler,
} from "@/wrangler/wrangler-context"
import { WranglerDistribution } from "@/wrangler/wrangler-distribution"

const columnId = (name: string) => `column:${name}`

const changeClass: Record<WranglerChange, string> = {
  added: "bg-emerald-500/15",
  removed: "bg-red-500/15",
  changed: "bg-amber-500/15",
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

function Value({ value }: { value: unknown }) {
  const { text } = useWrangler()
  return value === null ? (
    <span className="text-muted-foreground italic in-data-[change]:text-foreground">
      {text.missingValue}
    </span>
  ) : (
    valueText(value)
  )
}

function CellValue({
  column,
  row,
}: {
  column: WranglerDiffColumn
  row: WranglerDiffRow
}) {
  if (isChanged(column, row)) {
    return (
      <span className="truncate">
        <del>
          <Value value={column.before!.values[row.before]} />
        </del>{" "}
        <ins className="no-underline">
          <Value value={column.after!.values[row.after]} />
        </ins>
      </span>
    )
  }
  // a row the operation removed never had the new column
  if (row.after < 0 && !column.before) return null
  const value = <Value value={valueIn(column, row)} />
  return row.after < 0 || column.change === "removed" ? (
    <del className="truncate">{value}</del>
  ) : (
    <span className="truncate">{value}</span>
  )
}

function HeaderContent({ column }: { column: WranglerDiffColumn }) {
  const { wrangler, text, locale } = useWrangler()
  const values = (column.after ?? column.before)!
  const profile = profileWranglerColumn(values)
  const selected = wrangler.selectedColumn === column.name
  return (
    <div className="flex h-full min-w-0 flex-1 flex-col gap-1 text-start font-normal">
      <button
        type="button"
        tabIndex={-1}
        aria-pressed={selected}
        className={cn(
          "flex min-w-0 cursor-pointer items-center gap-1.5 rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring",
          selected && "underline"
        )}
        onClick={() => wrangler.selectColumn(selected ? null : column.name)}
      >
        <span
          aria-hidden
          title={text.types[column.type]}
          className="flex-none font-mono text-[10px] text-foreground/80"
        >
          {typeMark[column.type]}
        </span>
        <span className="truncate font-medium">{column.name}</span>
        {column.change ? (
          <span
            className={cn(
              "flex-none rounded-sm px-1 text-[10px]",
              changeClass[column.change]
            )}
          >
            {text.changes[column.change]}
          </span>
        ) : null}
      </button>
      <span className="truncate text-xs text-foreground/80">
        {profile.missing
          ? `${text.headerMissing({ percent: formatPercent(profile.missing, profile.count, locale) })} · `
          : ""}
        {text.headerDistinct({ count: formatNumber(profile.distinct, locale) })}
      </span>
      <WranglerDistribution column={values} className="min-h-0 flex-1" />
    </div>
  )
}

/** Brings the first column an operation changed into view. */
function ShowChange() {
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

export function WranglerGrid({ label }: { label: string }) {
  const { wrangler } = useWrangler()
  const { view, operations, startOperation, draft } = wrangler
  const id = useId()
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
        cell: ({ row }) => <CellValue column={column} row={row.original} />,
      })),
    [view]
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

  const renderHeader = (header: GridHeader<WranglerDiffRow>) => {
    const column = byId.get(header.column.id)
    if (!column) return null
    const labelId = `${id}-${header.index}`
    return (
      <DataGridHeaderCell
        header={header}
        aria-labelledby={labelId}
        className="items-start py-2 **:data-[slot=data-grid-column-menu-button]:absolute **:data-[slot=data-grid-column-menu-button]:end-1 **:data-[slot=data-grid-column-menu-button]:top-1 **:data-[slot=data-grid-column-menu-button]:bg-muted"
      >
        <span id={labelId} hidden>
          {column.name}
        </span>
        <HeaderContent column={column} />
      </DataGridHeaderCell>
    )
  }
  const renderCell = useCallback(
    (cell: GridCell<WranglerDiffRow>) => {
      const column = byId.get(cell.column.id)
      const row = cell.row.original
      const change =
        row.after < 0
          ? "removed"
          : column && column.change === "changed"
            ? isChanged(column, row) && "changed"
            : column?.change
      return (
        <DataGridCell
          cell={cell}
          data-change={change || undefined}
          className={cn(
            column?.type === "number" && "justify-end text-end tabular-nums",
            change && changeClass[change]
          )}
        />
      )
    },
    [byId]
  )
  const renderRow = useCallback(
    (row: GridRow<WranglerDiffRow>) => (
      <DataGridRow row={row}>{renderCell}</DataGridRow>
    ),
    [renderCell]
  )

  return (
    <DataGridRoot
      grid={grid}
      aria-label={label}
      className={framedGridClass}
      headerHeight={104}
      animate={false}
    >
      <ShowChange />
      <DataGridHeader<WranglerDiffRow>>{renderHeader}</DataGridHeader>
      <DataGridBody<WranglerDiffRow> cellMenu={null}>{renderRow}</DataGridBody>
    </DataGridRoot>
  )
}
