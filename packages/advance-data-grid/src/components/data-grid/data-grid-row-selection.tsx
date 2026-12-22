"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type {
  DataGridColumnDef,
  DataGridInstance,
  GridRow,
} from "@/headless/features"
import { Checkbox } from "@/components/ui/checkbox"

export const rowSelectionColumnId = "select"

type CheckboxProps = Omit<
  ComponentProps<typeof Checkbox>,
  "checked" | "indeterminate" | "onCheckedChange"
>

export interface DataGridRowCheckboxProps<
  TData extends RowData = RowData,
> extends CheckboxProps {
  row: GridRow<TData>
}

export function DataGridRowCheckbox<TData extends RowData = RowData>({
  row,
  ...props
}: DataGridRowCheckboxProps<TData>) {
  return (
    <Subscribe
      source={row.table.atoms.rowSelection}
      selector={(selection) => selection[row.id] === true}
    >
      {(selected) => (
        <Checkbox
          aria-label={row.table.getText().selectRow}
          tabIndex={-1}
          {...props}
          checked={selected}
          disabled={!row.getCanSelect()}
          onCheckedChange={(checked, details) =>
            row.getToggleSelectedHandler()({
              target: { checked },
              shiftKey: (details.event as MouseEvent | KeyboardEvent).shiftKey,
            })
          }
        />
      )}
    </Subscribe>
  )
}

export interface DataGridSelectAllCheckboxProps<
  TData extends RowData = RowData,
> extends CheckboxProps {
  grid: DataGridInstance<TData, unknown>
}

export function DataGridSelectAllCheckbox<TData extends RowData = RowData>({
  grid,
  ...props
}: DataGridSelectAllCheckboxProps<TData>) {
  const scope = grid.getRowSelectAllScope()
  const filtered =
    scope === "filtered" &&
    grid.getFilteredRowModel().flatRows.length <
      grid.getCoreRowModel().flatRows.length
  return (
    <Subscribe
      source={grid.store}
      selector={() => grid.getRowSelectAllCheckedState()}
    >
      {(state) => (
        <Checkbox
          aria-label={
            filtered
              ? grid.getText().selectAllMatchingRows
              : grid.getText().selectAllRows
          }
          tabIndex={-1}
          {...props}
          checked={state === "all"}
          indeterminate={state === "some"}
          disabled={grid.options.enableMultiRowSelection === false}
          onCheckedChange={() => grid.toggleRowSelectAll()}
        />
      )}
    </Subscribe>
  )
}

/** A checkbox column: a select-all checkbox in the header and one per row. */
// Stable renderers: flexRender mounts them as components, so new functions would remount the checkboxes.
function SelectAllHeader({ table }: { table: unknown }) {
  return (
    <DataGridSelectAllCheckbox
      grid={table as DataGridInstance<RowData, unknown>}
    />
  )
}

function RowCheckboxCell({ row }: { row: GridRow<RowData> }) {
  return <DataGridRowCheckbox row={row} />
}

export function createRowSelectionColumn<
  TData extends RowData,
>(): DataGridColumnDef<TData> {
  return {
    id: rowSelectionColumnId,
    size: 44,
    skeleton: "checkbox",
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
    enableReordering: false,
    columnMenuTrigger: "none",
    header: SelectAllHeader,
    cell: RowCheckboxCell as DataGridColumnDef<TData>["cell"],
  }
}
