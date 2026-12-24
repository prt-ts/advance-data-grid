"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import { useMemo } from "react"

import { defaultCellContent } from "@/fluent/data-grid-cell"
import {
  ColumnDragPreview,
  previewHeaderStyle,
  usePreviewCell,
  type ColumnDragPreviewProps,
  type PreviewCellProps,
  type PreviewHeaderProps,
} from "@/shared/column-drag-preview"

const edge = `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`

const useStyles = makeStyles({
  preview: {
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  // an outline, so the preview keeps the column's exact size
  raised: { boxShadow: tokens.shadow8, outline: edge },
  fullHeight: { height: "100%" },
  body: { backgroundColor: tokens.colorNeutralBackground1 },
  header: {
    display: "flex",
    alignItems: "center",
    overflow: "hidden",
    borderBottom: edge,
    backgroundColor: tokens.colorNeutralBackground2,
    fontWeight: tokens.fontWeightSemibold,
  },
  end: { justifyContent: "flex-end" },
  label: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  cell: {
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  inRange: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorNeutralForeground1,
  },
  match: { backgroundColor: "var(--data-grid-find-match)" },
  activeMatch: { backgroundColor: "var(--data-grid-find-active)" },
  numeric: { textAlign: "end", fontVariantNumeric: "tabular-nums" },
  wraps: { paddingBlock: tokens.spacingVerticalS },
  content: { display: "flex", alignItems: "center" },
  contentTop: { alignItems: "flex-start" },
})

/** Drag preview of a column: its header plus the cells of the rendered rows, clipped like the grid. */
export function DataGridColumnDragPreview(props: ColumnDragPreviewProps) {
  const styles = useStyles()
  const parts = useMemo(
    () => ({
      Header: PreviewHeader,
      Cell: PreviewCell,
      cellContent: defaultCellContent,
      className: styles.preview,
      headerClassName: mergeClasses(styles.fullHeight, styles.raised),
      leafHeaderClassName: styles.fullHeight,
      bodyClassName: mergeClasses(styles.body, styles.raised),
    }),
    [styles]
  )
  return <ColumnDragPreview {...props} parts={parts} />
}

function PreviewHeader({
  column,
  width,
  className,
  children,
}: PreviewHeaderProps) {
  const styles = useStyles()
  const align = column.getDataTypeDefinition().align
  return (
    <div
      data-slot="data-grid-drag-preview-header"
      className={mergeClasses(
        styles.header,
        align === "end" && column.columns.length === 0 && styles.end,
        className
      )}
      style={previewHeaderStyle(width)}
    >
      <span className={styles.label}>{children}</span>
    </div>
  )
}

export function PreviewCell({ children, ...props }: PreviewCellProps) {
  const styles = useStyles()
  const { cellProps, labelStyle, findMatch, inRange, align, wraps } =
    usePreviewCell(props)
  return (
    <div
      {...cellProps}
      className={mergeClasses(
        styles.cell,
        findMatch === "match" && styles.match,
        findMatch === "active" && styles.activeMatch,
        inRange && styles.inRange,
        align === "end" && styles.numeric,
        wraps && styles.wraps
      )}
    >
      <div
        className={mergeClasses(
          styles.content,
          align === "end" && styles.end,
          wraps && styles.contentTop
        )}
        style={labelStyle}
      >
        {children}
      </div>
    </div>
  )
}
