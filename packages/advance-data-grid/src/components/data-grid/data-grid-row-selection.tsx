"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import { useRef, type ComponentProps } from "react"

import type {
  DataGridColumnDef,
  DataGridInstance,
  GridRow,
} from "@/headless/features"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { rowSelectionColumn, useSelectAllRows } from "@/shared/row-selection"
import { focusFirstMenuItem } from "@/shared/use-column-menu"
import { useMergedRef } from "@/lib/use-merged-ref"
import { forwardRef } from "@/lib/forward-ref"

type CheckboxProps = Omit<
  ComponentProps<typeof Checkbox>,
  "checked" | "indeterminate" | "onCheckedChange"
>

export interface DataGridRowCheckboxProps<
  TData extends RowData = RowData,
> extends CheckboxProps {
  row: GridRow<TData>
}

export const DataGridRowCheckbox = forwardRef(function DataGridRowCheckbox<
  TData extends RowData = RowData,
>({ row, ...props }: DataGridRowCheckboxProps<TData>) {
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
})

export interface DataGridSelectAllCheckboxProps<
  TData extends RowData = RowData,
> extends CheckboxProps {
  grid: DataGridInstance<TData, unknown>
}

export const DataGridSelectAllCheckbox = forwardRef(
  function DataGridSelectAllCheckbox<TData extends RowData = RowData>({
    grid,
    ref,
    ...props
  }: DataGridSelectAllCheckboxProps<TData>) {
    const checkboxRef = useRef<HTMLElement>(null)
    const mergedRef = useMergedRef(ref, checkboxRef)
    const popupRef = useRef<HTMLDivElement>(null)
    const selectAll = useSelectAllRows(grid)
    return (
      <Subscribe
        source={grid.store}
        selector={() => grid.getRowSelectAllCheckedState()}
      >
        {(state) => (
          <>
            <Checkbox
              ref={mergedRef}
              {...selectAll.checkboxProps}
              {...props}
              checked={state === "all"}
              indeterminate={state === "some"}
              disabled={selectAll.disabled}
              onCheckedChange={selectAll.toggle}
            />
            {selectAll.server ? (
              <DropdownMenu
                open={selectAll.menuOpen}
                onOpenChange={(open) => selectAll.setMenuOpen(open)}
                modal={false}
                onOpenChangeComplete={(open) => {
                  if (open) focusFirstMenuItem(popupRef.current)
                }}
              >
                <DropdownMenuContent
                  ref={popupRef}
                  aria-label={selectAll.menuLabel}
                  className="w-max"
                  anchor={checkboxRef}
                  onKeyDown={(event) => event.stopPropagation()}
                >
                  {selectAll.getMenuItems().map(({ label, select }) => (
                    <DropdownMenuItem key={label} onClick={select}>
                      {label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </>
        )}
      </Subscribe>
    )
  }
)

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
    ...rowSelectionColumn,
    header: SelectAllHeader,
    cell: RowCheckboxCell as DataGridColumnDef<TData>["cell"],
  }
}
