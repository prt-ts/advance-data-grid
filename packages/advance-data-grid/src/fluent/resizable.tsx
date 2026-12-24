"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import {
  Group,
  Panel,
  Separator,
  type GroupProps,
  type PanelProps,
  type SeparatorProps,
} from "react-resizable-panels"

const useStyles = makeStyles({
  handle: {
    borderInlineStartWidth: tokens.strokeWidthThin,
    borderInlineStartStyle: "solid",
    borderInlineStartColor: tokens.colorNeutralStroke2,
    outlineStyle: "none",
    ":hover": { borderInlineStartColor: tokens.colorCompoundBrandStroke },
    ":focus-visible": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
    },
  },
})

export function ResizablePanelGroup(props: GroupProps) {
  return <Group data-slot="resizable-panel-group" {...props} />
}

export function ResizablePanel(props: PanelProps) {
  return <Panel data-slot="resizable-panel" {...props} />
}

export function ResizableHandle({ className, ...props }: SeparatorProps) {
  return (
    <Separator
      data-slot="resizable-handle"
      className={mergeClasses(useStyles().handle, className)}
      {...props}
    />
  )
}
