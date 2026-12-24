"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { ComponentProps } from "react"

import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  frame: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
    overflow: "hidden",
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  grid: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    minHeight: 0,
    borderRadius: 0,
    border: "none",
    ":focus-visible": {
      outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
    },
  },
})

/** Makes a `<DataGridRoot>` fill a `<DataGridFrame>`, which draws the border instead. */
export const useFramedGridClass = () => useStyles().grid

/** One bordered box around the grid and its toolbar, side panel, status bar and page controls. */
export const DataGridFrame = forwardRef(function DataGridFrame({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="data-grid-frame"
      className={mergeClasses(useStyles().frame, className)}
      {...props}
    />
  )
})
