"use client"

import { SortableContext } from "@dnd-kit/sortable"
import {
  Button,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components"
import {
  ArrowDown12Regular,
  ArrowSort16Regular,
  ArrowUp12Regular,
  ChevronLeft16Regular,
  ChevronRight16Regular,
} from "@fluentui/react-icons"
import { flexRender, type RowData } from "@tanstack/react-table"
import type { ComponentProps, CSSProperties, ReactNode } from "react"

import type { GridHeader } from "@/headless/features"
import {
  DataGridColumnMenu,
  DataGridColumnMenuButton,
} from "@/fluent/data-grid-column-menu"
import { DataGridFilterRow } from "@/fluent/data-grid-filter-row"
import { DataGridHeaderFilter } from "@/fluent/data-grid-header-filter"
import { DataGridColumnResizeHandle } from "@/fluent/data-grid-column-resize-handle"
import { usePinnedEdgeClass } from "@/fluent/use-pinned-edge-class"
import { useRowStyles } from "@/fluent/use-row-styles"
import { useDataGridHeader } from "@/shared/use-data-grid-header"
import {
  useColumnGroupHeaderCell,
  useLeafHeaderCell,
} from "@/shared/use-header-cell"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  header: {
    backgroundColor: tokens.colorNeutralBackground2,
    fontWeight: tokens.fontWeightSemibold,
  },
  // cells that hide what scrolls under them match the header
  row: {
    position: "relative",
    "--data-grid-row-background": tokens.colorNeutralBackground2,
  },
  cell: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    overflow: "hidden",
    "--data-grid-header-controls": "0",
    "--data-grid-header-sort": "none",
    "@media (pointer: coarse)": { "--data-grid-header-sort": "inline-flex" },
    ":hover": {
      "--data-grid-header-controls": "1",
      "--data-grid-header-hovered": "1",
      "--data-grid-header-sort": "inline-flex",
    },
    ":focus-within": {
      "--data-grid-header-controls": "1",
      "--data-grid-header-sort": "inline-flex",
    },
    ":focus": {
      // above the row's line
      zIndex: 1,
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
    },
  },
  group: {
    borderInlineEndWidth: tokens.strokeWidthThin,
    borderInlineEndStyle: "solid",
    borderInlineEndColor: tokens.colorNeutralStroke2,
  },
  end: { justifyContent: "flex-end", textAlign: "end" },
  selected: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground2,
    // shows only in high contrast, where the background doesn't
    outline: `${tokens.strokeWidthThick} solid ${tokens.colorTransparentStrokeInteractive}`,
    outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
  },
  clickSelects: { cursor: "pointer", userSelect: "none" },
  dragging: { opacity: 0.5 },
  contents: { display: "contents" },
  label: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  truncate: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  // a plain button: Fluent's would restyle the label
  labelButton: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    height: "100%",
    margin: 0,
    padding: 0,
    border: "none",
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    textAlign: "inherit",
    cursor: "pointer",
  },
  labelButtonEnd: { flexDirection: "row-reverse" },
  // takes no room from the label until it is wanted
  unsorted: { display: "var(--data-grid-header-sort)" },
  sortIndicator: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  dropIndicator: {
    backgroundColor: tokens.colorCompoundBrandStroke,
    "@media (forced-colors: active)": {
      forcedColorAdjust: "none",
      backgroundColor: "Highlight",
    },
  },
})

export interface DataGridHeaderProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (header: GridHeader<TData>) => ReactNode
  /** The column menu; default `<DataGridColumnMenu />`, `null` for none. */
  columnMenu?: ReactNode
  /** Drawn under the column headers when the grid's `enableFilterRow` is on; default `<DataGridFilterRow />`. */
  filterRow?: ReactNode
}

const renderHeaderCell = (header: GridHeader<RowData>) => (
  <DataGridHeaderCell header={header} />
)

export const DataGridHeader = forwardRef(function DataGridHeader<
  TData extends RowData = RowData,
>({
  children,
  columnMenu = <DataGridColumnMenu />,
  filterRow = <DataGridFilterRow />,
  className,
  style,
  ...props
}: DataGridHeaderProps<TData>) {
  const styles = useStyles()
  const rowStyles = useRowStyles()
  const { headerProps, sortable, rows, hasFilterRow } = useDataGridHeader({
    renderCell: (children ?? renderHeaderCell) as typeof renderHeaderCell,
    style,
  })
  return (
    <div
      {...headerProps}
      className={mergeClasses(styles.header, className)}
      {...props}
    >
      <SortableContext {...sortable}>
        {rows.map(({ key, rowProps, cells }) => (
          <div
            key={key}
            {...rowProps}
            className={mergeClasses(styles.row, rowStyles.line)}
          >
            {cells}
          </div>
        ))}
      </SortableContext>
      {hasFilterRow ? filterRow : null}
      {columnMenu}
    </div>
  )
})

export interface DataGridHeaderCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  header: GridHeader<TData>
}

export const DataGridHeaderCell = forwardRef(function DataGridHeaderCell<
  TData extends RowData = RowData,
>(props: DataGridHeaderCellProps<TData>) {
  return props.header.column.columns.length > 0 ? (
    <ColumnGroupHeaderCell {...props} />
  ) : (
    <LeafHeaderCell {...props} />
  )
})

const ColumnGroupHeaderCell = forwardRef(function ColumnGroupHeaderCell<
  TData extends RowData,
>({
  header,
  className,
  style,
  children,
  onKeyDown,
  onMouseDown,
  onClick,
  ref,
  ...props
}: DataGridHeaderCellProps<TData>) {
  const styles = useStyles()
  const rowStyles = useRowStyles()
  const {
    cellProps,
    labelId,
    collapsed,
    toggleProps,
    dragging,
    pinned,
    selected,
    clickSelects,
    dropIndicatorStyle,
  } = useColumnGroupHeaderCell({
    header,
    hasChildren: Boolean(children),
    style,
    onKeyDown,
    onMouseDown,
    onClick,
    ref,
  })
  const pinnedEdgeClass = usePinnedEdgeClass(cellProps["data-pinned-edge"])
  const pointsRight =
    (header.getContext().table.getDirection() === "rtl") !== collapsed
  const Chevron = pointsRight ? ChevronRight16Regular : ChevronLeft16Regular

  return (
    <div
      {...cellProps}
      className={mergeClasses(
        styles.cell,
        styles.group,
        dragging && styles.dragging,
        pinned && rowStyles.pinnedCell,
        selected && styles.selected,
        clickSelects && styles.clickSelects,
        pinnedEdgeClass,
        className
      )}
      {...props}
    >
      {children ?? (
        <>
          <span
            id={labelId}
            className={mergeClasses(styles.label, styles.truncate)}
          >
            {flexRender(header.column.columnDef.header, header.getContext())}
          </span>
          {toggleProps ? (
            <Button
              {...toggleProps}
              appearance="subtle"
              size="small"
              icon={<Chevron />}
            />
          ) : null}
        </>
      )}
      {dropIndicatorStyle ? <DropIndicator style={dropIndicatorStyle} /> : null}
    </div>
  )
})

const LeafHeaderCell = forwardRef(function LeafHeaderCell<
  TData extends RowData,
>({
  header,
  className,
  style,
  children,
  onKeyDown,
  onContextMenu,
  onMouseDown,
  onClick,
  ref,
  ...props
}: DataGridHeaderCellProps<TData>) {
  const styles = useStyles()
  const rowStyles = useRowStyles()
  const {
    cellProps,
    labelId,
    align,
    sorted,
    sortIndex,
    labelSortProps,
    sortButtonProps,
    hasFilter,
    hasMenuButton,
    dragging,
    overlaps,
    selected,
    clickSelects,
    dropIndicatorStyle,
  } = useLeafHeaderCell({
    header,
    hasChildren: children !== undefined,
    style,
    onKeyDown,
    onContextMenu,
    onMouseDown,
    onClick,
    ref,
  })
  const pinnedEdgeClass = usePinnedEdgeClass(cellProps["data-pinned-edge"])
  const label = header.isPlaceholder
    ? null
    : flexRender(header.column.columnDef.header, header.getContext())
  const sortIndicator = sorted ? (
    <SortIndicator direction={sorted} index={sortIndex} />
  ) : null

  return (
    <div
      {...cellProps}
      className={mergeClasses(
        styles.cell,
        align === "end" && styles.end,
        dragging && styles.dragging,
        overlaps && rowStyles.pinnedCell,
        selected && styles.selected,
        clickSelects && styles.clickSelects,
        pinnedEdgeClass,
        className
      )}
      {...props}
    >
      <span id={labelId} className={styles.contents}>
        {children ??
          (labelSortProps ? (
            <button
              {...labelSortProps}
              className={mergeClasses(
                styles.labelButton,
                styles.label,
                align === "end" && styles.labelButtonEnd
              )}
            >
              <span className={styles.truncate}>{label}</span>
              {sortIndicator}
            </button>
          ) : (
            <span className={mergeClasses(styles.label, styles.truncate)}>
              {label}
            </span>
          ))}
      </span>
      {sortButtonProps ? (
        <Button
          {...sortButtonProps}
          appearance="subtle"
          size="small"
          icon={sortIndicator ?? <ArrowSort16Regular />}
          className={sorted ? undefined : styles.unsorted}
        />
      ) : null}
      {hasFilter ? <DataGridHeaderFilter header={header} /> : null}
      {hasMenuButton ? <DataGridColumnMenuButton header={header} /> : null}
      {dropIndicatorStyle ? <DropIndicator style={dropIndicatorStyle} /> : null}
      <DataGridColumnResizeHandle header={header} />
    </div>
  )
})

function SortIndicator({
  direction,
  index,
}: {
  direction: "asc" | "desc"
  index: number | undefined
}) {
  const styles = useStyles()
  const Arrow = direction === "asc" ? ArrowUp12Regular : ArrowDown12Regular
  return (
    <span
      aria-hidden
      data-slot="data-grid-sort-indicator"
      data-direction={direction}
      className={styles.sortIndicator}
    >
      <Arrow />
      {index === undefined ? null : <span>{index}</span>}
    </span>
  )
}

function DropIndicator({ style }: { style: CSSProperties }) {
  return (
    <span
      aria-hidden
      data-slot="data-grid-drop-indicator"
      className={useStyles().dropIndicator}
      style={style}
    />
  )
}
