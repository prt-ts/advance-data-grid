"use client"

import { makeStyles, tokens } from "@fluentui/react-components"
import { ReOrderDotsVertical16Regular } from "@fluentui/react-icons"
import type { RowData } from "@tanstack/react-table"

import type { GridRow } from "@/headless/features"
import { defaultCellContent } from "@/fluent/data-grid-cell"
import { PreviewCell } from "@/fluent/data-grid-column-drag-preview"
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
      cell={(cell, height) => (
        <PreviewCell
          cell={cell}
          width={cell.column.getSize()}
          height={height}
          labelOffset={0}
          labelHeight={height}
        >
          {defaultCellContent(cell)}
        </PreviewCell>
      )}
    />
  )
}
