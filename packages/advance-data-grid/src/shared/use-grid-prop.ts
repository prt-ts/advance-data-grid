"use client"

import { useContext } from "react"

import { GridContext, type AnyDataGrid } from "@/shared/data-grid-context"

/** A part's `grid` prop, else the grid of the `<DataGridRoot>` around it. */
export function useGridProp(grid: unknown, part: string): AnyDataGrid {
  const contextGrid = useContext(GridContext)
  const found = (grid ?? contextGrid) as AnyDataGrid | null
  if (!found) {
    throw new Error(`${part} needs a grid prop outside <DataGridRoot>.`)
  }
  return found
}
