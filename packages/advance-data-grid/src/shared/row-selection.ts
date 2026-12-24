"use client"

import type { RowData } from "@tanstack/react-table"
import { useState } from "react"

import type { DataGridColumnDef, DataGridInstance } from "@/headless/features"
import { rowSelectionColumnId } from "@/shared/control-columns"

/** The row selection column without its checkboxes. */
export const rowSelectionColumn = {
  id: rowSelectionColumnId,
  size: 44,
  skeleton: "checkbox",
  enableSorting: false,
  enableColumnFilter: false,
  enableHiding: false,
  enableReordering: false,
  fixed: "auto",
  enableCellSelection: false,
  columnMenuTrigger: "none",
} satisfies Partial<DataGridColumnDef<RowData>>

/** The select-all checkbox: toggles at once, or offers a menu when rows come from a server. */
export function useSelectAllRows<TData extends RowData>(
  grid: DataGridInstance<TData, unknown>
) {
  const [menuOpen, setMenuOpen] = useState(false)
  const text = grid.getText()
  const server = grid.getIsServerRowModel()
  const filtered =
    !server &&
    grid.getRowSelectAllScope() === "filtered" &&
    grid.getFilteredRowModel().flatRows.length <
      grid.getCoreRowModel().flatRows.length
  const choose = (select: () => void) => () => {
    select()
    setMenuOpen(false)
  }
  return {
    checkboxProps: {
      "aria-label": filtered ? text.selectAllMatchingRows : text.selectAllRows,
      "aria-haspopup": server ? ("menu" as const) : undefined,
      "aria-expanded": server ? menuOpen : undefined,
      "data-select-all": "",
      tabIndex: -1,
    },
    disabled: grid.options.enableMultiRowSelection === false,
    toggle: () => (server ? setMenuOpen(true) : grid.toggleRowSelectAll()),
    server,
    menuOpen,
    setMenuOpen,
    menuLabel: text.rowSelectionOptions,
    getMenuItems: () => [
      {
        label: text.selectLoadedRows,
        select: choose(() => grid.selectLoadedRows()),
      },
      {
        label: text.selectAllMatchingRows,
        select: choose(() => grid.selectAllRows()),
      },
      ...(grid.getRowSelectAllCheckedState() === "none"
        ? []
        : [
            {
              label: text.clearRowSelection,
              select: choose(() => grid.clearRowSelection()),
            },
          ]),
    ],
  }
}
