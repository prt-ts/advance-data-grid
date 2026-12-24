"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import { ReOrderDotsVertical16Regular } from "@fluentui/react-icons"
import type { RowData } from "@tanstack/react-table"

import {
  rowDragColumn,
  useRowDragHandle,
  type DataGridRowDragHandleProps,
} from "@/shared/use-row-drag-handle"
import { forwardRef } from "@/lib/forward-ref"

export type { DataGridRowDragHandleProps } from "@/shared/use-row-drag-handle"

const useStyles = makeStyles({
  handle: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexGrow: 1,
    minWidth: 0,
    height: "24px",
    padding: 0,
    border: "none",
    borderRadius: tokens.borderRadiusSmall,
    backgroundColor: "transparent",
    color: tokens.colorNeutralForeground3,
    cursor: "grab",
    touchAction: "none",
    ":hover": {
      backgroundColor: tokens.colorSubtleBackgroundHover,
      color: tokens.colorNeutralForeground2,
    },
    ":focus-visible": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
    },
    ":disabled": {
      cursor: "not-allowed",
      backgroundColor: "transparent",
      color: tokens.colorNeutralForegroundDisabled,
    },
  },
  hidden: {
    position: "absolute",
    width: "1px",
    height: "1px",
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
  },
})

/** Renders nothing for pinned rows, which keep their place. */
export const DataGridRowDragHandle = forwardRef(function DataGridRowDragHandle<
  TData extends RowData = RowData,
>(props: DataGridRowDragHandleProps<TData>) {
  return props.row.getIsPinned() ? null : <RowDragHandle {...props} />
})

const RowDragHandle = forwardRef(function RowDragHandle<
  TData extends RowData = RowData,
>({ row, className, style, ref, ...props }: DataGridRowDragHandleProps<TData>) {
  const handleProps = useRowDragHandle({ row, style, ref })
  return (
    <button
      {...handleProps}
      className={mergeClasses(useStyles().handle, className)}
      {...props}
    >
      <ReOrderDotsVertical16Regular aria-hidden />
    </button>
  )
})

function HiddenLabel({ children }: { children: string }) {
  return <span className={useStyles().hidden}>{children}</span>
}

/** The drag handle column; the ready-made grid adds it when `enableRowDragging` is set. */
export const createRowDragColumn = <TData extends RowData>() =>
  rowDragColumn<TData>({
    header: (label) => <HiddenLabel>{label}</HiddenLabel>,
    handle: (row) => <DataGridRowDragHandle row={row} />,
  })
