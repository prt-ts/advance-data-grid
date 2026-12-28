"use client"

import { useCallback, useId, type KeyboardEventHandler } from "react"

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
  rowNumberColumnId,
  useWranglerHeader,
  WranglerColumnSync,
  type WranglerCellContent,
  type WranglerGridModel,
} from "@/shared/wrangler/use-wrangler-grid"
import { useNestedButton } from "@/shared/wrangler/use-wrangler-nested"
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

function NestedCell({
  content,
}: {
  content: Extract<WranglerCellContent, { kind: "nested" }>
}) {
  const { summary, buttonProps } = useNestedButton(content.cell)
  return (
    <button
      {...buttonProps}
      className={cn(
        "max-w-full cursor-pointer truncate rounded-sm font-mono text-xs text-primary underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring",
        content.removed && "line-through"
      )}
    >
      {summary}
    </button>
  )
}

export function renderContent(content: WranglerCellContent) {
  if (content.kind === "nested") return <NestedCell content={content} />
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
    <div
      className={cn(
        "flex h-full min-w-0 flex-1 flex-col justify-center gap-1 text-start font-normal",
        header.showCharts && "py-2"
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5">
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
      </div>
      {header.showCharts ? (
        <>
          <span className="truncate text-xs text-foreground/80">
            {header.statistics}
          </span>
          <WranglerDistribution
            column={header.values}
            className="min-h-0 flex-1"
          />
        </>
      ) : null}
    </div>
  )
}

export function WranglerGrid({
  label,
  model: { grid, getColumn, getCell, syncedColumnRef },
  onKeyDown,
}: {
  label: string
  model: WranglerGridModel
  onKeyDown: KeyboardEventHandler<HTMLElement>
}) {
  const id = useId()
  const { charts } = useWrangler().layout.parts

  const renderHeader = (header: GridHeader<WranglerDiffRow>) => {
    const column = getColumn(header.column)
    if (!column) return <DataGridHeaderCell header={header} />
    const labelId = `${id}-${header.index}`
    return (
      <DataGridHeaderCell
        header={header}
        aria-labelledby={labelId}
        className="**:data-[slot=data-grid-column-menu-button]:absolute **:data-[slot=data-grid-column-menu-button]:inset-x-[auto_0.25rem] **:data-[slot=data-grid-column-menu-button]:bg-muted"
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
      const { isNumber, change, style } = getCell(cell)
      return (
        <DataGridCell
          cell={cell}
          data-change={change}
          // what a preview changes shows in the change's own color
          style={change ? undefined : style}
          className={cn(
            isNumber && "justify-end text-end tabular-nums",
            cell.column.id === rowNumberColumnId &&
              "justify-end text-xs text-muted-foreground tabular-nums",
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
      headerHeight={charts ? 104 : undefined}
      animate={false}
      onKeyDown={onKeyDown}
    >
      <WranglerColumnSync syncedColumnRef={syncedColumnRef} />
      <DataGridHeader<WranglerDiffRow>>{renderHeader}</DataGridHeader>
      <DataGridBody<WranglerDiffRow>>{renderRow}</DataGridBody>
    </DataGridRoot>
  )
}
