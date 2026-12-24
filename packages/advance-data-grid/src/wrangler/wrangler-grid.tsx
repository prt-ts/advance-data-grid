"use client"

import { useCallback, useId } from "react"

import { DataGridBody } from "@/components/data-grid/data-grid-body"
import { DataGridCell } from "@/components/data-grid/data-grid-cell"
import { framedGridClass } from "@/components/data-grid/data-grid-frame"
import {
  DataGridHeader,
  DataGridHeaderCell,
} from "@/components/data-grid/data-grid-header"
import { DataGridRoot } from "@/components/data-grid/data-grid-root"
import { DataGridRow } from "@/components/data-grid/data-grid-row"
import type { GridCell, GridHeader, GridRow } from "@/headless/features"
import { cn } from "@/lib/utils"
import type {
  WranglerChange,
  WranglerDiffColumn,
  WranglerDiffRow,
} from "@/shared/wrangler/diff"
import {
  useWranglerGrid,
  useWranglerHeader,
  WranglerShowChange,
  type WranglerCellContent,
} from "@/shared/wrangler/use-wrangler-grid"
import { useWrangler } from "@/shared/wrangler/wrangler-context"
import { WranglerDistribution } from "@/wrangler/wrangler-distribution"

const changeClass: Record<WranglerChange, string> = {
  added: "bg-emerald-500/15",
  removed: "bg-red-500/15",
  changed: "bg-amber-500/15",
}

function Value({ value }: { value: string | null }) {
  const { text } = useWrangler()
  return value === null ? (
    <span className="text-muted-foreground italic in-data-change:text-foreground">
      {text.missingValue}
    </span>
  ) : (
    value
  )
}

function renderContent(content: WranglerCellContent) {
  if (content.kind === "change") {
    return (
      <span className="truncate">
        <del>
          <Value value={content.before} />
        </del>{" "}
        <ins className="no-underline">
          <Value value={content.after} />
        </ins>
      </span>
    )
  }
  const Element = content.removed ? "del" : "span"
  return (
    <Element className="truncate">
      <Value value={content.value} />
    </Element>
  )
}

function HeaderContent({ column }: { column: WranglerDiffColumn }) {
  const header = useWranglerHeader(column)
  return (
    <div className="flex h-full min-w-0 flex-1 flex-col gap-1 text-start font-normal">
      <button
        type="button"
        tabIndex={-1}
        aria-pressed={header.selected}
        className={cn(
          "flex min-w-0 cursor-pointer items-center gap-1.5 rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring",
          header.selected && "underline"
        )}
        onClick={header.toggle}
      >
        <span
          aria-hidden
          title={header.typeName}
          className="flex-none font-mono text-[10px] text-foreground/80"
        >
          {header.typeMark}
        </span>
        <span className="truncate font-medium">{column.name}</span>
        {column.change ? (
          <span
            className={cn(
              "flex-none rounded-sm px-1 text-[10px]",
              changeClass[column.change]
            )}
          >
            {header.changeName}
          </span>
        ) : null}
      </button>
      <span className="truncate text-xs text-foreground/80">
        {header.statistics}
      </span>
      <WranglerDistribution column={header.values} className="min-h-0 flex-1" />
    </div>
  )
}

export function WranglerGrid({ label }: { label: string }) {
  const id = useId()
  const { grid, getColumn, getCell } = useWranglerGrid(renderContent)

  const renderHeader = (header: GridHeader<WranglerDiffRow>) => {
    const column = getColumn(header.column)
    if (!column) return null
    const labelId = `${id}-${header.index}`
    return (
      <DataGridHeaderCell
        header={header}
        aria-labelledby={labelId}
        className="items-start py-2 **:data-[slot=data-grid-column-menu-button]:absolute **:data-[slot=data-grid-column-menu-button]:top-1 **:data-[slot=data-grid-column-menu-button]:right-1 **:data-[slot=data-grid-column-menu-button]:bg-muted rtl:**:data-[slot=data-grid-column-menu-button]:right-auto rtl:**:data-[slot=data-grid-column-menu-button]:left-1"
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
      const { isNumber, change } = getCell(cell)
      return (
        <DataGridCell
          cell={cell}
          data-change={change}
          className={cn(
            isNumber && "justify-end text-end tabular-nums",
            change && changeClass[change]
          )}
        />
      )
    },
    [getCell]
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
      <WranglerShowChange />
      <DataGridHeader<WranglerDiffRow>>{renderHeader}</DataGridHeader>
      <DataGridBody<WranglerDiffRow> cellMenu={null}>{renderRow}</DataGridBody>
    </DataGridRoot>
  )
}
