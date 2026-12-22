"use client"

import type { ComponentProps } from "react"

export type DataGridProps = Pick<
  ComponentProps<"div">,
  "aria-label" | "aria-labelledby" | "className"
>

export function DataGrid(props: DataGridProps) {
  return <div role="grid" {...props} />
}
