"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { isShown, useTitle, type DataGridTitleContent } from "@/shared/toolbar"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridTitleProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "title" | "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
  title?: DataGridTitleContent<TData>
  /** Smaller text under the title. */
  description?: DataGridTitleContent<TData>
  /** Id of the title's element, e.g. for `aria-labelledby` on the grid. */
  titleId?: string
}

/** A Grid's title and description. Put it first in `<DataGridToolbar>`. */
export const DataGridTitle = forwardRef(function DataGridTitle<
  TData extends RowData = RowData,
>({
  grid,
  title,
  description,
  titleId,
  className,
  ...props
}: DataGridTitleProps<TData>) {
  const shown = useTitle(grid, title, description)
  return (
    <div
      data-slot="data-grid-title"
      className={cn("min-w-48 flex-1 py-0.5", className)}
      {...props}
    >
      {isShown(shown.title) ? (
        <div id={titleId} className="text-sm font-semibold text-foreground">
          {shown.title}
        </div>
      ) : null}
      {isShown(shown.description) ? (
        <div className="text-xs text-muted-foreground">{shown.description}</div>
      ) : null}
    </div>
  )
})
