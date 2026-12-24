"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridColumn } from "@/headless/features"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { pinnedEdgeClass } from "@/components/data-grid/data-grid-classes"
import {
  useFilterRow,
  useFilterRowCell,
  visuallyHidden,
} from "@/shared/use-filter-row"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridFilterRowProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (column: GridColumn<TData>) => ReactNode
}

const renderFilterRowCell = (column: GridColumn<RowData>) => (
  <DataGridFilterRowCell column={column} />
)

/** The Filter Row: one compact filter per laid-out column, under the column headers. */
export const DataGridFilterRow = forwardRef(function DataGridFilterRow<
  TData extends RowData = RowData,
>({ children, className, style, ...props }: DataGridFilterRowProps<TData>) {
  const { rowProps, cells } = useFilterRow(
    (children ?? renderFilterRowCell) as (
      column: GridColumn<TData>
    ) => ReactNode,
    style
  )
  return (
    <div
      {...rowProps}
      className={cn("border-b border-border", className)}
      {...props}
    >
      {cells}
    </div>
  )
})

export interface DataGridFilterRowCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  column: GridColumn<TData>
}

/** One column's Filter Row input, kept in sync with the column's Condition Filter. */
export const DataGridFilterRowCell = forwardRef(function DataGridFilterRowCell<
  TData extends RowData = RowData,
>({
  column,
  className,
  style,
  children,
  onKeyDown,
  ...props
}: DataGridFilterRowCellProps<TData>) {
  const { cellProps, noFilter, field } = useFilterRowCell({
    column,
    style,
    onKeyDown,
  })
  return (
    <div
      {...cellProps}
      className={cn(
        "flex items-center bg-muted font-normal focus:outline-2 focus:-outline-offset-2 focus:outline-primary",
        pinnedEdgeClass,
        className
      )}
      {...props}
    >
      {children ??
        (noFilter !== undefined ? (
          <span style={visuallyHidden}>{noFilter}</span>
        ) : field.kind === "select" ? (
          <NativeSelect
            {...field.fieldProps}
            size="sm"
            className="w-full"
            value={field.value}
            onChange={(event) => field.onChange(event.target.value)}
          >
            {field.options.map(({ value, label }) => (
              <NativeSelectOption key={value} value={value}>
                {label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : field.kind === "summary" ? (
          <Input
            {...field.fieldProps}
            readOnly
            title={field.value}
            className="h-7 text-muted-foreground"
            value={field.value}
          />
        ) : (
          <Input
            {...field.fieldProps}
            type={field.type}
            placeholder={field.placeholder}
            className="h-7"
            value={field.value}
            onChange={(event) => field.onChange(event.target.value)}
          />
        ))}
    </div>
  )
})
