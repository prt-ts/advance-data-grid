"use client"

import {
  Input,
  makeStyles,
  mergeClasses,
  Select,
  tokens,
  type InputProps,
} from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridColumn } from "@/headless/features"
import { usePinnedEdgeClass } from "@/fluent/use-pinned-edge-class"
import {
  useFilterRow,
  useFilterRowCell,
  visuallyHidden,
} from "@/shared/use-filter-row"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  row: {
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  cell: {
    display: "flex",
    alignItems: "center",
    backgroundColor: tokens.colorNeutralBackground2,
    fontWeight: tokens.fontWeightRegular,
    ":focus": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
    },
  },
  field: { width: "100%", minWidth: 0 },
})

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
  const styles = useStyles()
  const { rowProps, cells } = useFilterRow(
    (children ?? renderFilterRowCell) as (
      column: GridColumn<TData>
    ) => ReactNode,
    style
  )
  return (
    <div
      {...rowProps}
      className={mergeClasses(styles.row, className)}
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
  const styles = useStyles()
  const { cellProps, noFilter, field } = useFilterRowCell({
    column,
    style,
    onKeyDown,
  })
  const pinnedEdgeClass = usePinnedEdgeClass(cellProps["data-pinned-edge"])
  return (
    <div
      {...cellProps}
      className={mergeClasses(styles.cell, pinnedEdgeClass, className)}
      {...props}
    >
      {children ??
        (noFilter !== undefined ? (
          <span style={visuallyHidden}>{noFilter}</span>
        ) : field.kind === "select" ? (
          <Select
            {...field.fieldProps}
            size="small"
            className={styles.field}
            value={field.value}
            onChange={(_, { value }) => field.onChange(value)}
          >
            {field.options.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        ) : field.kind === "summary" ? (
          <Input
            {...field.fieldProps}
            readOnly
            title={field.value}
            size="small"
            className={styles.field}
            value={field.value}
          />
        ) : (
          <Input
            {...field.fieldProps}
            type={field.type as InputProps["type"]}
            placeholder={field.placeholder}
            size="small"
            className={styles.field}
            value={field.value}
            onChange={(_, { value }) => field.onChange(value)}
          />
        ))}
    </div>
  )
})
