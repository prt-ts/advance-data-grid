"use client"

import { makeStyles, tokens } from "@fluentui/react-components"
import { flexRender } from "@tanstack/react-table"

import { DataGridColumnDragPreview } from "@/fluent/data-grid-column-drag-preview"
import { DataGridRowDragPreview } from "@/fluent/data-grid-row-drag-preview"
import type { DragPreview } from "@/shared/data-grid-dnd"

const useStyles = makeStyles({
  header: {
    display: "flex",
    alignItems: "center",
    boxSizing: "border-box",
    height: "100%",
    paddingInline: tokens.spacingHorizontalM,
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightSemibold,
    boxShadow: tokens.shadow8,
  },
})

/** What follows the pointer: the dragged column, header or row. */
export function DataGridDragPreview({ preview }: { preview: DragPreview }) {
  const styles = useStyles()
  if (preview.kind === "row")
    return <DataGridRowDragPreview row={preview.row} />
  const { header } = preview
  if (preview.kind === "columns") {
    return (
      <DataGridColumnDragPreview
        grid={preview.grid}
        layout={preview.layout}
        header={header}
        columns={preview.columns}
      />
    )
  }
  return (
    <div
      aria-hidden
      data-slot="data-grid-drag-preview"
      className={styles.header}
    >
      {flexRender(header.column.columnDef.header, header.getContext())}
    </div>
  )
}
