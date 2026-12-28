"use client"

import { useHelpDialog } from "@/shared/use-help-open"

const load = () => import("@/fluent/data-grid-help-dialog")

/** The Help popup of the Grid around it. */
export function DataGridHelp() {
  const { Dialog, props } = useHelpDialog(load)
  return Dialog ? <Dialog {...props} /> : null
}
