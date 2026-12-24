"use client"

import { defaultCellContent } from "@/components/data-grid/data-grid-cell"
import {
  ColumnDragPreview,
  previewHeaderStyle,
  usePreviewCell,
  type ColumnDragPreviewParts,
  type ColumnDragPreviewProps,
  type PreviewCellProps,
  type PreviewHeaderProps,
} from "@/shared/column-drag-preview"
import { cn } from "@/lib/utils"

const parts: ColumnDragPreviewParts = {
  Header: PreviewHeader,
  Cell: PreviewCell,
  cellContent: defaultCellContent,
  className: "text-sm text-foreground",
  headerClassName:
    "h-full rounded-t-md font-medium shadow-md ring-1 ring-border",
  leafHeaderClassName: "h-full",
  bodyClassName: "rounded-b-md bg-background shadow-md ring-1 ring-border",
}

export function DataGridColumnDragPreview(props: ColumnDragPreviewProps) {
  return <ColumnDragPreview {...props} parts={parts} />
}

function PreviewHeader({
  column,
  width,
  className,
  children,
}: PreviewHeaderProps) {
  const align = column.getDataTypeDefinition().align
  return (
    <div
      data-slot="data-grid-drag-preview-header"
      className={cn(
        "flex items-center overflow-hidden border-e border-b border-border bg-muted",
        align === "end" && column.columns.length === 0 && "justify-end",
        className
      )}
      style={previewHeaderStyle(width)}
    >
      <span className="truncate">{children}</span>
    </div>
  )
}

export function PreviewCell({ children, ...props }: PreviewCellProps) {
  const { cellProps, labelStyle, inRange, align, wraps } = usePreviewCell(props)
  return (
    <div
      {...cellProps}
      className={cn(
        "border-b border-border bg-background",
        "data-[find-match=active]:bg-(--data-grid-find-active) data-[find-match=match]:bg-(--data-grid-find-match)",
        inRange &&
          "bg-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-background))]",
        align === "end" && "text-end tabular-nums",
        wraps && "py-2"
      )}
    >
      <div
        className={cn(
          "flex items-center",
          align === "end" && "justify-end",
          wraps && "items-start"
        )}
        style={labelStyle}
      >
        {children}
      </div>
    </div>
  )
}
