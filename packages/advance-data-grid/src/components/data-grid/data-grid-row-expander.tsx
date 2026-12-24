"use client"

import type { RowData } from "@tanstack/react-table"
import { ChevronRightIcon } from "lucide-react"
import type { ComponentProps } from "react"

import type { GridRow } from "@/headless/features"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridRowExpanderProps<
  TData extends RowData = RowData,
> extends ComponentProps<"span"> {
  row: GridRow<TData>
  /** Indent per tree level, in pixels. */
  indent?: number
}

const toggleSize = 24

/** Indents content by the row's depth and toggles the row's expanded state. */
export const DataGridRowExpander = forwardRef(function DataGridRowExpander<
  TData extends RowData = RowData,
>({
  row,
  indent = 20,
  className,
  style,
  children,
  ...props
}: DataGridRowExpanderProps<TData>) {
  const expanded = row.getIsExpanded()
  const text = row.table.getText()
  return (
    <span
      data-slot="data-grid-row-expander"
      className={cn("gap-1", className)}
      style={{
        display: "flex",
        alignItems: "center",
        minWidth: 0,
        paddingInlineStart: row.depth * indent,
        ...style,
      }}
      {...props}
    >
      {row.getCanExpand() ? (
        <Button
          variant="ghost"
          size="icon-xs"
          tabIndex={-1}
          aria-label={expanded ? text.collapseRow : text.expandRow}
          data-expanded={expanded || undefined}
          onClick={row.getToggleExpandedHandler()}
          style={{ flex: "none", width: toggleSize, height: toggleSize }}
        >
          <ChevronRightIcon
            aria-hidden
            className={cn(
              "transition-transform",
              expanded ? "rotate-90" : "rtl:-scale-x-100"
            )}
          />
        </Button>
      ) : (
        <span aria-hidden style={{ flex: "none", width: toggleSize }} />
      )}
      <span className="truncate">{children}</span>
    </span>
  )
})
