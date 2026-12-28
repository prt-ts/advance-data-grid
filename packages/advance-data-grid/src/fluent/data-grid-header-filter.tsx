"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  tokens,
} from "@fluentui/react-components"
import { Filter16Filled, Filter16Regular } from "@fluentui/react-icons"
import type { RowData } from "@tanstack/react-table"
import { useContext, useRef, type ReactNode } from "react"

import type { GridHeader } from "@/headless/features"
import { DataGridColumnFilter } from "@/fluent/data-grid-column-filter"
import { columnLabel } from "@/shared/column-label"
import { FocusContext, getHeaderReturn } from "@/shared/data-grid-focus"

export interface DataGridHeaderFilterProps<TData extends RowData = RowData> {
  header: GridHeader<TData>
  /** Replaces the popup's content; the column's filter UI (`filterUI`, Set or Condition Filter) by default. */
  children?: ReactNode
  className?: string
}

const useStyles = makeStyles({
  button: {
    flexShrink: 0,
    opacity: "var(--data-grid-header-controls, 1)",
    ":focus-visible": { opacity: 1 },
    '&[aria-expanded="true"]': { opacity: 1 },
    "@media (pointer: coarse)": { opacity: 1 },
  },
  filtered: { color: tokens.colorCompoundBrandForeground1, opacity: 1 },
  popup: { boxSizing: "border-box", width: "256px" },
})

/** The header's filter button, marked while the column is filtered, and its popup. */
export function DataGridHeaderFilter<TData extends RowData = RowData>({
  header,
  children,
  className,
}: DataGridHeaderFilterProps<TData>) {
  const styles = useStyles()
  const column = header.column
  const text = column.table.getText()
  const label = text.columnFilter({ column: columnLabel(column) })
  const filtered = column.getIsFiltered()
  const trigger = useRef<HTMLButtonElement>(null)
  const focus = useContext(FocusContext)
  return (
    <Popover
      size="small"
      positioning={{ position: "below", align: "start", offset: 4 }}
      onOpenChange={(event, { open }) => {
        if (open || event.type !== "keydown") return
        getHeaderReturn(focus, trigger.current)?.focus({ preventScroll: true })
      }}
    >
      <PopoverTrigger disableButtonEnhancement>
        <Button
          ref={trigger}
          appearance="subtle"
          size="small"
          icon={filtered ? <Filter16Filled /> : <Filter16Regular />}
          // Out of the tab order: Alt+ArrowDown on the focused header opens it.
          tabIndex={-1}
          aria-haspopup="dialog"
          aria-label={
            filtered
              ? text.columnFilterFiltered({ column: columnLabel(column) })
              : label
          }
          data-filtered={filtered || undefined}
          data-slot="data-grid-header-filter"
          className={mergeClasses(
            styles.button,
            filtered && styles.filtered,
            className
          )}
        />
      </PopoverTrigger>
      <PopoverSurface
        // not trapFocus: that hides the filtered Grid from screen readers
        role="dialog"
        aria-label={label}
        className={styles.popup}
        onPointerDown={(event) => event.stopPropagation()}
      >
        {children ?? <DataGridColumnFilter column={column} />}
      </PopoverSurface>
    </Popover>
  )
}
