"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import { ReOrderDotsVertical16Regular } from "@fluentui/react-icons"
import type { RowData } from "@tanstack/react-table"

import type { GridCell, GridRow } from "@/headless/features"
import { defaultCellContent } from "@/fluent/data-grid-cell"
import { cellPaddingInline } from "@/shared/data-grid-context"
import { RowDragPreviewLayout } from "@/shared/row-drag-preview-layout"

const useStyles = makeStyles({
  row: {
    borderRadius: tokens.borderRadiusMedium,
    outline: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    boxShadow: tokens.shadow16,
  },
  handle: {
    display: "flex",
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    color: tokens.colorNeutralForeground3,
  },
  cell: {
    display: "flex",
    flexShrink: 0,
    alignItems: "center",
    boxSizing: "border-box",
    overflow: "hidden",
    whiteSpace: "nowrap",
    backgroundColor: tokens.colorNeutralBackground1,
  },
  end: {
    justifyContent: "flex-end",
    textAlign: "end",
    fontVariantNumeric: "tabular-nums",
  },
  wraps: {
    alignItems: "flex-start",
    paddingBlock: tokens.spacingVerticalS,
    whiteSpace: "normal",
    overflowWrap: "anywhere",
  },
})

/** Drag preview of a row: every cell in view at its width, laid out like the grid. */
export function DataGridRowDragPreview({ row }: { row: GridRow<RowData> }) {
  const styles = useStyles()
  return (
    <RowDragPreviewLayout
      row={row}
      className={styles.row}
      handle={(width, height) => (
        <div className={styles.handle} style={{ width, height }}>
          <ReOrderDotsVertical16Regular aria-hidden />
        </div>
      )}
      cell={(cell, height) => <PreviewCell cell={cell} height={height} />}
    />
  )
}

function PreviewCell({
  cell,
  height,
}: {
  cell: GridCell<RowData>
  height: number
}) {
  const styles = useStyles()
  const { column } = cell
  return (
    <div
      data-slot="data-grid-drag-preview-cell"
      className={mergeClasses(
        styles.cell,
        column.getDataTypeDefinition().align === "end" && styles.end,
        column.getWrapsText() && styles.wraps
      )}
      style={{
        width: column.getSize(),
        height,
        paddingInline: cellPaddingInline,
      }}
    >
      {defaultCellContent(cell)}
    </div>
  )
}
