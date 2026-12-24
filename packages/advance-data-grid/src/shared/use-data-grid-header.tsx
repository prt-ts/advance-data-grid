"use client"

import { horizontalListSortingStrategy } from "@dnd-kit/sortable"
import type { RowData } from "@tanstack/react-table"
import {
  useMemo,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react"

import type { GridHeader } from "@/headless/features"
import { getColumnWindow, renderColumnWindow } from "@/shared/column-window"
import {
  ColumnIndexContext,
  useGridContext,
  useLayoutContext,
} from "@/shared/data-grid-context"
import { getHeaderLevel, type HeaderLevelItem } from "@/shared/header-levels"

/** The header's rows, one per level of Column Groups, and what a `SortableContext` around them needs. */
export function useDataGridHeader({
  renderCell,
  style,
}: {
  renderCell: (header: GridHeader<RowData>) => ReactNode
  style: ComponentProps<"div">["style"]
}) {
  const grid = useGridContext("DataGridHeader")
  const layout = useLayoutContext("DataGridHeader")
  const leafHeaders = grid.getHeaderGroups().at(-1)?.headers ?? []
  const headersById = new Map(
    leafHeaders.map((header) => [header.column.id, header])
  )
  const startGroups = grid.getStartHeaderGroups()
  const centerGroups = grid.getCenterHeaderGroups()
  const endGroups = grid.getEndHeaderGroups()
  const sortableIds = useMemo(
    () =>
      [startGroups, centerGroups, endGroups].flatMap((groups) =>
        sortableHeaderIds(groups[0]?.headers ?? [])
      ),
    [startGroups, centerGroups, endGroups]
  )
  const columnWindow = getColumnWindow(layout)
  const renderItem = ({ header, index }: HeaderLevelItem) =>
    header.isPlaceholder ? (
      <div
        key={header.id}
        aria-hidden
        style={{ flex: "none", width: header.getSize() }}
      />
    ) : (
      <ColumnIndexContext.Provider key={header.id} value={index}>
        {renderCell(header)}
      </ColumnIndexContext.Provider>
    )
  const rowStyle = {
    display: "flex",
    boxSizing: "border-box",
    height: layout.headerHeight,
  } as const

  const groupRows = Array.from(
    { length: layout.columnHeaderRowCount - 1 },
    (_, level) => {
      const items = getHeaderLevel(grid, layout, columnWindow, level)
      return {
        key: `level-${level}`,
        rowProps: { role: "row", "aria-rowindex": level + 1, style: rowStyle },
        cells: (
          <>
            {items.start.map(renderItem)}
            {gap(items.leadingGap)}
            {items.center.map(renderItem)}
            {gap(items.trailingGap)}
            {items.end.map(renderItem)}
          </>
        ),
      }
    }
  )
  const leafRow = {
    key: "leaf",
    rowProps: {
      role: "row",
      "aria-rowindex": layout.columnHeaderRowCount,
      style: rowStyle,
    },
    cells: (
      <>
        {renderColumnWindow(columnWindow, layout.columns, (column, index) => {
          const header = headersById.get(column.id)
          return header ? renderItem({ header, index }) : null
        })}
      </>
    ),
  }

  return {
    headerProps: {
      role: "rowgroup",
      "data-slot": "data-grid-header",
      style: {
        position: "sticky",
        top: 0,
        zIndex: 1,
        width: layout.totalWidth,
        minWidth: "100%",
        ...style,
      } satisfies CSSProperties,
    },
    sortable: { items: sortableIds, strategy: horizontalListSortingStrategy },
    rows: [...groupRows, leafRow],
    hasFilterRow: grid.getHasFilterRow(),
  }
}

const gap = (width: number) =>
  width > 0 ? <div aria-hidden style={{ flex: "none", width }} /> : null

function sortableHeaderIds(headers: GridHeader<RowData>[]): string[] {
  return headers.flatMap((header) => [
    ...(header.isPlaceholder
      ? []
      : [header.subHeaders.length ? header.id : header.column.id]),
    ...sortableHeaderIds(header.subHeaders),
  ])
}
