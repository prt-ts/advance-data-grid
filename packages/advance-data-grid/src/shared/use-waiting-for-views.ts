"use client"

import { version, type HTMLAttributes } from "react"

import type { AnyDataGrid } from "@/shared/data-grid-context"

// React 19 takes a boolean, React 18 passes a string through
const inert = (Number.parseInt(version) >= 19
  ? { inert: true }
  : { inert: "" }) as unknown as HTMLAttributes<HTMLElement>

/** While the saved views or a remembered state load, the Grid shows its skeleton and takes no input. */
export function useWaitingForViews(grid: unknown) {
  const table = grid as AnyDataGrid
  const forViews = table.getIsWaitingForViews()
  const waiting = forViews || table.getIsWaitingForState()
  return {
    waiting,
    frameProps: waiting ? { ...inert, "aria-busy": true } : undefined,
    message: forViews ? table.getText().viewsLoading : undefined,
  }
}
