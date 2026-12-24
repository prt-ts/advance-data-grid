"use client"

import { version, type HTMLAttributes } from "react"

import type { AnyDataGrid } from "@/shared/data-grid-context"

// React 19 takes a boolean, React 18 passes a string through
const inert = (Number.parseInt(version) >= 19
  ? { inert: true }
  : { inert: "" }) as unknown as HTMLAttributes<HTMLElement>

/** While the saved views load, the Grid shows its skeleton and takes no input. */
export function useWaitingForViews(grid: unknown) {
  const table = grid as AnyDataGrid
  const waiting = table.getIsWaitingForViews()
  return {
    waiting,
    frameProps: waiting ? { ...inert, "aria-busy": true } : undefined,
    message: waiting ? table.getText().viewsLoading : undefined,
  }
}
