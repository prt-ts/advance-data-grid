"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { DataGridInstance } from "@/headless/features"
import type { DataGridRowHeight } from "@/headless/use-data-grid-virtualizer"
import { DataGridDragPreview } from "@/fluent/data-grid-drag-preview"
import { DataGridFind } from "@/fluent/data-grid-find"
import { ResizablePanel, ResizablePanelGroup } from "@/fluent/resizable"
import { ResizableAsideContext } from "@/shared/data-grid-context"
import {
  DataGridContentContext,
  DataGridRootContext,
  useDataGridRoot,
} from "@/shared/use-data-grid-root"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  root: {
    isolation: "isolate",
    boxSizing: "border-box",
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    outlineStyle: "none",
    ":focus-visible": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
    },
  },
  main: {
    display: "flex",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minHeight: 0,
  },
  flex: { display: "flex" },
})

export interface DataGridRootProps<TData extends RowData> extends Omit<
  ComponentProps<"div">,
  "role"
> {
  grid: DataGridInstance<TData, unknown>
  /** Row height in pixels, a function per row, or automatic; the density's height when omitted. */
  rowHeight?: DataGridRowHeight<TData>
  /** First guess of an automatic row height, in pixels. */
  estimatedRowHeight?: number
  /** Height of a header row in pixels; the density's when omitted. */
  headerHeight?: number
  /** Rendered above the scroll area, inside the grid's contexts. */
  toolbar?: ReactNode
  /** Rendered beside the scroll area at its end (e.g. `<DataGridSidePanel />`, which must not be wrapped in another element). */
  aside?: ReactNode
  /** The find bar Ctrl/Cmd+F opens; `<DataGridFind />` when omitted, `null` for none. */
  find?: ReactNode
  /** Rows and columns glide when they move (filter, drags, expand, resize, pin; not sort); default true. Off with `prefers-reduced-motion`. */
  animate?: boolean
}

export const DataGridRoot = forwardRef(function DataGridRoot<
  TData extends RowData,
>({
  grid,
  rowHeight,
  estimatedRowHeight,
  headerHeight,
  toolbar,
  aside,
  find,
  animate,
  className,
  style,
  children,
  onKeyDown,
  onFocus,
  onBlur,
  onMouseDown,
  onMouseUp,
  onContextMenu,
  ref,
  ...props
}: DataGridRootProps<TData>) {
  const styles = useStyles()
  const { rootProps, contentStyle, canFind, context } = useDataGridRoot({
    grid,
    rowHeight,
    estimatedRowHeight,
    headerHeight,
    style,
    onKeyDown,
    onFocus,
    onBlur,
    onMouseDown,
    onMouseUp,
    onContextMenu,
    ref,
  })

  const scrollArea = (
    <div
      {...rootProps}
      className={mergeClasses(styles.root, className)}
      {...props}
    >
      <div style={contentStyle}>
        <DataGridContentContext context={context} striped={undefined}>
          {children}
        </DataGridContentContext>
      </div>
    </div>
  )

  return (
    <DataGridRootContext
      context={context}
      animate={animate}
      DragPreview={DataGridDragPreview}
    >
      {toolbar}
      {find === undefined && canFind ? <DataGridFind /> : find}
      {aside ? (
        <ResizablePanelGroup
          data-slot="data-grid-main"
          className={styles.main}
          resizeTargetMinimumSize={{ coarse: 20, fine: 6 }}
        >
          <ResizablePanel className={styles.flex}>{scrollArea}</ResizablePanel>
          <ResizableAsideContext.Provider value={true}>
            {aside}
          </ResizableAsideContext.Provider>
        </ResizablePanelGroup>
      ) : (
        scrollArea
      )}
    </DataGridRootContext>
  )
})
