"use client"

import {
  Checkbox,
  makeStyles,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  mergeClasses,
  type CheckboxProps as FluentCheckboxProps,
} from "@fluentui/react-components"
import { Subscribe, type RowData } from "@tanstack/react-table"
import { useRef, useState, type Ref } from "react"

import type {
  DataGridColumnDef,
  DataGridInstance,
  GridRow,
} from "@/headless/features"
import { useFocusReturn } from "@/fluent/use-focus-return"
import { rowSelectionColumn, useSelectAllRows } from "@/shared/row-selection"
import { useMergedRef } from "@/lib/use-merged-ref"
import { forwardRef } from "@/lib/forward-ref"

type CheckboxProps = Omit<
  FluentCheckboxProps,
  "checked" | "defaultChecked" | "onChange" | "indicator"
> & { ref?: Ref<HTMLInputElement> }

const useStyles = makeStyles({
  // no room around the box, so it fits compact rows
  checkbox: { flexShrink: 0 },
  indicator: { margin: 0 },
})

const GridCheckbox = forwardRef(function GridCheckbox({
  className,
  ...props
}: Omit<FluentCheckboxProps, "indicator"> & { ref?: Ref<HTMLInputElement> }) {
  const styles = useStyles()
  return (
    <Checkbox
      {...props}
      className={mergeClasses(styles.checkbox, className)}
      indicator={{ className: styles.indicator }}
    />
  )
})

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
        <GridCheckbox
          aria-label={row.table.getText().selectRow}
          tabIndex={-1}
          {...props}
          checked={selected}
          disabled={!row.getCanSelect()}
          onChange={(event, { checked }) =>
            row.getToggleSelectedHandler()({
              target: { checked: checked === true },
              shiftKey: (event.nativeEvent as MouseEvent).shiftKey,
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
    const [checkbox, setCheckbox] = useState<HTMLInputElement | null>(null)
    const mergedRef = useMergedRef(ref, setCheckbox)
    const popupRef = useRef<HTMLDivElement>(null)
    const selectAll = useSelectAllRows(grid)
    useFocusReturn(selectAll.menuOpen, popupRef)
    return (
      <Subscribe
        source={grid.store}
        selector={() => grid.getRowSelectAllCheckedState()}
      >
        {(state) => (
          <>
            <GridCheckbox
              ref={mergedRef}
              {...selectAll.checkboxProps}
              {...props}
              checked={state === "some" ? "mixed" : state === "all"}
              disabled={selectAll.disabled}
              onChange={selectAll.toggle}
            />
            {selectAll.server ? (
              <Menu
                open={selectAll.menuOpen}
                onOpenChange={(_, { open }) => selectAll.setMenuOpen(open)}
                positioning={{
                  position: "below",
                  align: "start",
                  offset: 4,
                  target: checkbox,
                }}
              >
                <MenuPopover onKeyDown={(event) => event.stopPropagation()}>
                  <MenuList
                    ref={popupRef}
                    aria-label={selectAll.menuLabel}
                    aria-labelledby={undefined}
                  >
                    {selectAll.getMenuItems().map(({ label, select }) => (
                      <MenuItem key={label} onClick={select}>
                        {label}
                      </MenuItem>
                    ))}
                  </MenuList>
                </MenuPopover>
              </Menu>
            ) : null}
          </>
        )}
      </Subscribe>
    )
  }
)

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

/** A checkbox column: a select-all checkbox in the header and one per row. */
export function createRowSelectionColumn<
  TData extends RowData,
>(): DataGridColumnDef<TData> {
  return {
    ...rowSelectionColumn,
    header: SelectAllHeader,
    cell: RowCheckboxCell as DataGridColumnDef<TData>["cell"],
  }
}
