"use client"

import {
  useHelpDialog,
  useHelpPanel,
  type HelpPanelProps,
} from "@/shared/use-help-open"

const load = () => import("@/components/data-grid/data-grid-help-dialog")
const loadPanel = () =>
  load().then(({ DataGridHelpPanel }) => ({ default: DataGridHelpPanel }))

/** The Help popup of the Grid around it. */
export function DataGridHelp() {
  const { Dialog, props } = useHelpDialog(load)
  return Dialog ? <Dialog {...props} /> : null
}

/** Help inside the side panel. */
export function DataGridSideHelp(props: HelpPanelProps) {
  const { Panel } = useHelpPanel(props.grid, loadPanel)
  return Panel ? <Panel {...props} /> : null
}
