import { useMemo, useState, type CSSProperties, type ReactNode } from "react"

import { downloadFile } from "@/headless/download-file"
import { wranglerCsv } from "@/shared/wrangler/csv"
import type { WranglerChange } from "@/shared/wrangler/diff"
import {
  useDataWrangler,
  type DataWranglerInstance,
  type DataWranglerOptions,
} from "@/shared/wrangler/use-data-wrangler"
import {
  formatNumber,
  useWrangler,
  type WranglerContextValue,
} from "@/shared/wrangler/wrangler-context"
import {
  defaultWranglerText,
  type WranglerText,
} from "@/shared/wrangler/wrangler-text"

export interface DataWranglerProps extends DataWranglerOptions {
  /** Names the grid for assistive technology. */
  "aria-label": string
  className?: string
  style?: CSSProperties
  /** Formats counts and statistics. Values in cells show as they are. */
  locale?: string
  /** Translates the texts; missing keys stay English. */
  text?: Partial<WranglerText>
  /** File name of the CSV export. */
  fileName?: string
  defaultPanelOpen?: boolean
  defaultCodeOpen?: boolean
  /** Extra controls in the toolbar, e.g. a save button that reads `wranglerRecords(wrangler.table)`. */
  actions?: (wrangler: DataWranglerInstance) => ReactNode
}

/** The state of `<DataWrangler>`: its context, what is open, and what its toolbar does. */
export function useWranglerWorkspace({
  locale,
  text: textProp,
  fileName = "cleaned.csv",
  defaultPanelOpen = true,
  defaultCodeOpen = false,
  ...options
}: Omit<DataWranglerProps, "aria-label" | "className" | "style" | "actions">) {
  const wrangler = useDataWrangler(options)
  const [panelOpen, setPanelOpen] = useState(defaultPanelOpen)
  const [codeOpen, setCodeOpen] = useState(defaultCodeOpen)
  const text: WranglerText = useMemo(
    () => ({ ...defaultWranglerText, ...textProp }),
    [textProp]
  )
  const context: WranglerContextValue = { wrangler, text, locale }
  return {
    context,
    // a form needs the panel, e.g. when it was opened from a column's menu
    showPanel: panelOpen || wrangler.draft !== undefined,
    togglePanel: () => setPanelOpen(!panelOpen),
    codeOpen,
    toggleCode: () => setCodeOpen(!codeOpen),
    viewsPast: wrangler.viewing === "step" || wrangler.viewing === "original",
    exportCsv: () =>
      downloadFile(
        new Blob([`\uFEFF${wranglerCsv(wrangler.table)}`], {
          type: "text/csv;charset=utf-8",
        }),
        fileName
      ),
  }
}

/** What the grid shows now, and what the shown step or preview changes. */
export function useViewStatus() {
  const { wrangler, text, locale } = useWrangler()
  const { view, viewing, draft, table } = wrangler
  const show = (count: number) => ({
    count,
    label: formatNumber(count, locale),
  })
  const viewed = wrangler.results.find(
    ({ step }) => step.id === wrangler.viewedStepId
  )
  const title =
    viewing === "preview"
      ? text.preview({ operation: draft!.operation.label })
      : viewing === "original"
        ? text.viewingOriginal
        : viewing === "step"
          ? text.viewingStep({
              step: viewed!.operation!.describe(viewed!.step.params),
            })
          : text.shape({
              rows: show(table.rowIds.length),
              columns: show(table.columns.length),
            })
  const count = (change: WranglerChange) =>
    view.columns.filter((column) => column.change === change).length
  const changes = view.replaced
    ? [text.rowsReplaced(show(view.rows.length))]
    : [
        view.removedRows && text.rowsRemoved(show(view.removedRows)),
        count("added") && text.columnsAdded(show(count("added"))),
        count("removed") && text.columnsRemoved(show(count("removed"))),
        count("changed") && text.columnsChanged(show(count("changed"))),
      ].filter(Boolean)
  const compares = viewing === "step" || (viewing === "preview" && draft!.ready)
  return {
    title,
    changes: compares
      ? changes.length
        ? changes.join(", ")
        : text.noChanges
      : undefined,
  }
}

/** The generated code, and a button label that says whether it was copied. */
export function useWranglerCode() {
  const { wrangler, text } = useWrangler()
  const [copied, setCopied] = useState<{ code: string; ok: boolean }>()
  const { code } = wrangler
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied({ code, ok: true })
    } catch {
      setCopied({ code, ok: false })
    }
  }
  return {
    code,
    label: text.code,
    copy,
    copyLabel:
      copied?.code !== code
        ? text.copyCode
        : copied.ok
          ? text.codeCopied
          : text.copyFailed,
  }
}
