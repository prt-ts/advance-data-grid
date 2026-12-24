"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import { useRef, useState, type ComponentProps } from "react"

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
import { rowSelectionColumnId } from "@/shared/control-columns"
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
    const [menuOpen, setMenuOpen] = useState(false)
    const checkboxRef = useRef<HTMLElement>(null)
    const mergedRef = useMergedRef(ref, checkboxRef)
    const popupRef = useRef<HTMLDivElement>(null)
    const text = grid.getText()
    const server = grid.getIsServerRowModel()
    const scope = grid.getRowSelectAllScope()
    const filtered =
      !server &&
      scope === "filtered" &&
      grid.getFilteredRowModel().flatRows.length <
        grid.getCoreRowModel().flatRows.length
    const choose = (select: () => void) => {
      select()
      setMenuOpen(false)
    }
    return (
      <Subscribe
        source={grid.store}
        selector={() => grid.getRowSelectAllCheckedState()}
      >
        {(state) => (
          <>
            <Checkbox
              ref={mergedRef}
              aria-label={
                filtered ? text.selectAllMatchingRows : text.selectAllRows
              }
              aria-haspopup={server ? "menu" : undefined}
              aria-expanded={server ? menuOpen : undefined}
              data-select-all=""
              tabIndex={-1}
              {...props}
              checked={state === "all"}
              indeterminate={state === "some"}
              disabled={grid.options.enableMultiRowSelection === false}
              onCheckedChange={() =>
                server ? setMenuOpen(true) : grid.toggleRowSelectAll()
              }
            />
            {server ? (
              <DropdownMenu
                open={menuOpen}
                onOpenChange={(open) => setMenuOpen(open)}
                modal={false}
                onOpenChangeComplete={(open) => {
                  if (open) {
                    popupRef.current
                      ?.querySelector<HTMLElement>('[role="menuitem"]')
                      ?.focus()
                  }
                }}
              >
                <DropdownMenuContent
                  ref={popupRef}
                  aria-label={text.rowSelectionOptions}
                  className="w-max"
                  anchor={checkboxRef}
                  onKeyDown={(event) => event.stopPropagation()}
                >
                  <DropdownMenuItem
                    onClick={() => choose(() => grid.selectLoadedRows())}
                  >
                    {text.selectLoadedRows}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => choose(() => grid.selectAllRows())}
                  >
                    {text.selectAllMatchingRows}
                  </DropdownMenuItem>
                  {state === "none" ? null : (
                    <DropdownMenuItem
                      onClick={() => choose(() => grid.clearRowSelection())}
                    >
                      {text.clearRowSelection}
                    </DropdownMenuItem>
                  )}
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
    id: rowSelectionColumnId,
    size: 44,
    skeleton: "checkbox",
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
    enableReordering: false,
    enableCellSelection: false,
    columnMenuTrigger: "none",
    header: SelectAllHeader,
    cell: RowCheckboxCell as DataGridColumnDef<TData>["cell"],
  }
}
