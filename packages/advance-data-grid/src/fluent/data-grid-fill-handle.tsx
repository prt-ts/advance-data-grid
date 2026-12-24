"use client"

import { makeStyles, tokens } from "@fluentui/react-components"

import type { AnyDataGrid } from "@/shared/data-grid-context"
import {
  fillPreviewStyle,
  useFillHandle,
  type useFillHandleState,
} from "@/shared/fill-handle-state"

const useStyles = makeStyles({
  preview: { boxSizing: "border-box", color: tokens.colorCompoundBrandStroke },
  handle: {
    boxSizing: "content-box",
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralBackground1}`,
    backgroundColor: tokens.colorCompoundBrandStroke,
    // Windows high contrast replaces background colors
    "@media (forced-colors: active)": { backgroundColor: "Highlight" },
  },
})

// Dashed outline around the cells a Fill Handle drag will cover.
export function FillPreviewOutline({
  edges,
}: {
  edges: NonNullable<ReturnType<typeof useFillHandleState>["preview"]>
}) {
  return (
    <span
      aria-hidden
      data-slot="data-grid-fill-preview"
      className={useStyles().preview}
      style={fillPreviewStyle(edges)}
    />
  )
}

export function FillHandle({ grid }: { grid: AnyDataGrid }) {
  return <span {...useFillHandle(grid)} className={useStyles().handle} />
}
