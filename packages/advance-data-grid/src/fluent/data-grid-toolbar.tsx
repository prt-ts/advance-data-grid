"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { ComponentProps } from "react"

import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  toolbar: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    paddingBlock: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalM,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
  },
})

/** A row of grid controls (quick search, export, Draft actions) above the grid; put it first in `<DataGridFrame>`. */
export const DataGridToolbar = forwardRef(function DataGridToolbar({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="data-grid-toolbar"
      className={mergeClasses(useStyles().toolbar, className)}
      {...props}
    />
  )
})
