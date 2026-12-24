"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { GridHeader } from "@/headless/features"
import { getResizeHandleProps } from "@/shared/column-resize"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridColumnResizeHandleProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  header: GridHeader<TData>
}

const useStyles = makeStyles({
  handle: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    "--data-grid-resize-line": tokens.colorNeutralStroke1,
    ":hover": { "--data-grid-resize-line": tokens.colorNeutralStroke1Hover },
  },
  resizing: {
    "--data-grid-resize-line": tokens.colorCompoundBrandStroke,
    ":hover": { "--data-grid-resize-line": tokens.colorCompoundBrandStroke },
  },
  // a border, which stays visible in high contrast
  line: {
    height: "50%",
    borderInlineEndWidth: tokens.strokeWidthThick,
    borderInlineEndStyle: "solid",
    borderInlineEndColor: "var(--data-grid-resize-line)",
    opacity: "var(--data-grid-header-hovered, 0)",
    "@media (pointer: coarse)": { opacity: 1 },
  },
  resizingLine: { height: "100%", opacity: 1 },
})

/** Drag to resize the column; double-click to fit it to its content. */
export const DataGridColumnResizeHandle = forwardRef(
  function DataGridColumnResizeHandle<TData extends RowData = RowData>({
    header,
    className,
    style,
    onDoubleClick,
    onPointerDown,
    ...props
  }: DataGridColumnResizeHandleProps<TData>) {
    const styles = useStyles()
    const handleProps = getResizeHandleProps({
      header,
      style,
      onDoubleClick,
      onPointerDown,
    })
    if (!handleProps) return null
    const resizing = handleProps["data-resizing"]
    return (
      <div
        {...handleProps}
        className={mergeClasses(
          styles.handle,
          resizing && styles.resizing,
          className
        )}
        {...props}
      >
        <span
          className={mergeClasses(styles.line, resizing && styles.resizingLine)}
        />
      </div>
    )
  }
)
