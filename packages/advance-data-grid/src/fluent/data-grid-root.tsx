"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { DataGridInstance } from "@/headless/features"
import type { DataGridRowHeight } from "@/headless/use-data-grid-virtualizer"
import { DataGridDragPreview } from "@/fluent/data-grid-drag-preview"
import { DataGridFind } from "@/fluent/data-grid-find"
import { DataGridHelp } from "@/fluent/data-grid-help"
import { FollowGridDirection } from "@/fluent/follow-grid-direction"
import { ResizablePanel, ResizablePanelGroup } from "@/fluent/resizable"
import {
  ResizableAsideContext,
  type DataGridStripes,
} from "@/shared/data-grid-context"
import {
  DataGridContentContext,
  DataGridFocusGuard,
  DataGridRootContext,
  useDataGridRoot,
} from "@/shared/use-data-grid-root"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  root: {
    "--data-grid-stripe": `color-mix(in srgb, ${tokens.colorNeutralForeground1} 4%, transparent)`,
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
  /** First guess of an open Detail Row's height, in pixels. */
  estimatedDetailRowHeight?: number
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
  /** Tints every other column or row, in the `--data-grid-stripe` color. */
  striped?: DataGridStripes
  /** Draws lines between the columns too, so every cell has a border. */
  bordered?: boolean
}

export const DataGridRoot = forwardRef(function DataGridRoot<
  TData extends RowData,
>({
  grid,
  rowHeight,
  estimatedRowHeight,
  estimatedDetailRowHeight,
  headerHeight,
  toolbar,
  aside,
  find,
  animate,
  striped,
  bordered,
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
    estimatedDetailRowHeight,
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
    <>
      <div
        {...rootProps}
        className={mergeClasses(styles.root, className)}
        {...props}
      >
        <div style={contentStyle}>
          <DataGridContentContext
            context={context}
            striped={striped}
            bordered={bordered}
          >
            {children}
          </DataGridContentContext>
        </div>
      </div>
      <DataGridFocusGuard />
    </>
  )

  return (
    <FollowGridDirection direction={grid.getDirection()}>
      <DataGridRootContext
        context={context}
        animate={animate}
        striped={striped}
        bordered={bordered}
        DragPreview={DataGridDragPreview}
      >
        {toolbar}
        {find === undefined && canFind ? <DataGridFind /> : find}
        <DataGridHelp />
        {aside ? (
          <ResizablePanelGroup
            data-slot="data-grid-main"
            className={styles.main}
            resizeTargetMinimumSize={{ coarse: 20, fine: 6 }}
          >
            <ResizablePanel className={styles.flex}>
              {scrollArea}
            </ResizablePanel>
            <ResizableAsideContext.Provider value={true}>
              {aside}
            </ResizableAsideContext.Provider>
          </ResizablePanelGroup>
        ) : (
          scrollArea
        )}
      </DataGridRootContext>
    </FollowGridDirection>
  )
})
