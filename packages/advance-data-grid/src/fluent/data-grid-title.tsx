"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { isShown, useTitle, type DataGridTitleContent } from "@/shared/toolbar"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  box: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: "192px",
    paddingBlock: tokens.spacingVerticalXXS,
  },
  title: {
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  description: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2,
  },
})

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
  const styles = useStyles()
  const shown = useTitle(grid, title, description)
  return (
    <div
      data-slot="data-grid-title"
      className={mergeClasses(styles.box, className)}
      {...props}
    >
      {isShown(shown.title) ? (
        <div id={titleId} className={styles.title}>
          {shown.title}
        </div>
      ) : null}
      {isShown(shown.description) ? (
        <div className={styles.description}>{shown.description}</div>
      ) : null}
    </div>
  )
})
