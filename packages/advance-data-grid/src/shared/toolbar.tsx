"use client"

import type { RowData } from "@tanstack/react-table"
import { useSyncExternalStore, type ReactNode } from "react"

import type { DataGridInstance } from "@/headless/features"
import { getGridRowModel } from "@/headless/grid-row-model"
import { sharedSubscribe } from "@/lib/shared-subscribe"
import { useGridProp } from "@/shared/use-grid-prop"

export interface DataGridTitleContext<TData extends RowData = RowData> {
  grid: DataGridInstance<TData, unknown>
  /** Rows left by the filters, and all rows; undefined while a Data Source hasn't said how many there are. */
  rows: { shown: number; total: number } | undefined
}

/** Text or elements, or a function that draws them from the Grid's state. */
export type DataGridTitleContent<TData extends RowData = RowData> =
  ReactNode | ((context: DataGridTitleContext<TData>) => ReactNode)

export interface DataGridToolbarContext<
  TData extends RowData = RowData,
> extends DataGridTitleContext<TData> {
  /** The built-in pieces, to place where you want them; placing one is enough to show it. */
  parts: {
    /** The `title` and `description`. */
    title: ReactNode
    groupPanel: ReactNode
    undoRedo: ReactNode
    /** Save and Cancel of `editMode="row"`. */
    rowEditActions: ReactNode
    /** Save and Discard of `commitMode="batch"`. */
    draftActions: ReactNode
    /** Downloads as CSV, and as Excel with `excelExport`. */
    exportMenu: ReactNode
    quickSearch: ReactNode
    advancedFilter: ReactNode
  }
}

/** Draws the content of the bar above the grid. */
export type DataGridToolbarTemplate<TData extends RowData = RowData> = (
  context: DataGridToolbarContext<TData>
) => ReactNode

/** What the title and toolbar templates get; redraws them as selection, edits and rows change. */
export function useTitleContext(gridProp: unknown, part: string) {
  const grid = useGridProp(gridProp, part)
  const { atoms } = grid
  useSyncExternalStore(
    sharedSubscribe(atoms, "cellSelection"),
    () => atoms.cellSelection.get(),
    () => atoms.cellSelection.get()
  )
  useSyncExternalStore(
    sharedSubscribe(atoms, "editingRow"),
    () => atoms.editingRow.get(),
    () => atoms.editingRow.get()
  )
  useSyncExternalStore(
    sharedSubscribe(atoms, "editDraft"),
    () => atoms.editDraft.get(),
    () => atoms.editDraft.get()
  )
  useSyncExternalStore(
    sharedSubscribe(atoms, "editHistory"),
    () => atoms.editHistory.get(),
    () => atoms.editHistory.get()
  )
  useSyncExternalStore(
    grid.subscribeServerRows,
    grid.getServerRowsVersion,
    grid.getServerRowsVersion
  )
  return { grid, rows: getGridRowModel(grid).getRowCounts() }
}

export const isShown = (content: unknown) =>
  content !== undefined &&
  content !== null &&
  content !== false &&
  content !== ""

/** The title's parts, drawn. */
export function useTitle<TData extends RowData>(
  gridProp: unknown,
  title: DataGridTitleContent<TData>,
  description: DataGridTitleContent<TData>
) {
  const context = useTitleContext(
    gridProp,
    "DataGridTitle"
  ) as unknown as DataGridTitleContext<TData>
  const draw = (content: DataGridTitleContent<TData>) =>
    typeof content === "function" ? content(context) : content
  return { title: draw(title), description: draw(description) }
}

/** Runs a toolbar template inside the grid's contexts. */
export function ToolbarContent<TData extends RowData>({
  grid,
  template,
  parts,
}: {
  grid: DataGridInstance<TData, unknown>
  template: DataGridToolbarTemplate<TData>
  parts: DataGridToolbarContext["parts"]
}) {
  const context = useTitleContext(grid, "toolbar")
  return template({
    ...(context as unknown as DataGridTitleContext<TData>),
    parts,
  })
}

/** A Grid without its own label is named by its title. */
export function titleLabel(
  title: unknown,
  id: string,
  label: { "aria-label"?: string; "aria-labelledby"?: string }
) {
  if (label["aria-label"] || label["aria-labelledby"] || !isShown(title)) {
    return label
  }
  return typeof title === "string"
    ? { "aria-label": title }
    : { "aria-labelledby": id }
}
