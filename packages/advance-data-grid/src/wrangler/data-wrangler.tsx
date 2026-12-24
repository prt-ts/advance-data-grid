"use client"

import {
  CodeXmlIcon,
  DownloadIcon,
  PanelLeftIcon,
  RedoIcon,
  UndoIcon,
} from "lucide-react"
import { useMemo, useState, type CSSProperties, type ReactNode } from "react"

import { DataGridFrame } from "@/components/data-grid/data-grid-frame"
import { DataGridToolbar } from "@/components/data-grid/data-grid-toolbar"
import { Button } from "@/components/ui/button"
import { downloadFile } from "@/headless/download-file"
import { cn } from "@/lib/utils"
import { wranglerCsv } from "@/wrangler/csv"
import type { WranglerChange } from "@/wrangler/diff"
import {
  useDataWrangler,
  type DataWranglerInstance,
  type DataWranglerOptions,
} from "@/wrangler/use-data-wrangler"
import {
  formatNumber,
  useWrangler,
  WranglerContext,
} from "@/wrangler/wrangler-context"
import { WranglerGrid } from "@/wrangler/wrangler-grid"
import { WranglerPanel } from "@/wrangler/wrangler-panel"
import {
  defaultWranglerText,
  type WranglerText,
} from "@/wrangler/wrangler-text"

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

function ViewStatus() {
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
  return (
    <p role="status" className="min-w-0 truncate text-sm">
      {title}
      {compares ? (
        <span className="text-muted-foreground">
          {" · "}
          {changes.length ? changes.join(", ") : text.noChanges}
        </span>
      ) : null}
    </p>
  )
}

function CodePanel() {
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
  return (
    <section
      aria-label={text.code}
      data-slot="data-wrangler-code"
      className="flex max-h-56 flex-none flex-col border-t border-border"
    >
      <div className="flex items-center justify-between gap-2 bg-muted/50 px-3 py-1">
        <h2 className="text-sm font-medium">{text.code}</h2>
        <Button variant="ghost" size="xs" onClick={copy}>
          <span aria-live="polite">
            {copied?.code !== code
              ? text.copyCode
              : copied.ok
                ? text.codeCopied
                : text.copyFailed}
          </span>
        </Button>
      </div>
      <pre
        // scrolls, so the keyboard must reach it
        tabIndex={0}
        dir="ltr"
        className="min-h-0 flex-1 overflow-auto p-3 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <code>{code}</code>
      </pre>
    </section>
  )
}

/**
 * Explores and cleans tabular data, step by step: statistics per column, operations with a preview of
 * what they change, a list of steps that can be edited, and pandas code that does the same.
 */
export function DataWrangler({
  "aria-label": ariaLabel,
  className,
  style,
  locale,
  text: textProp,
  fileName = "cleaned.csv",
  defaultPanelOpen = true,
  defaultCodeOpen = false,
  actions,
  ...options
}: DataWranglerProps) {
  const wrangler = useDataWrangler(options)
  const [panelOpen, setPanelOpen] = useState(defaultPanelOpen)
  const [codeOpen, setCodeOpen] = useState(defaultCodeOpen)
  const text = useMemo(
    () => ({ ...defaultWranglerText, ...textProp }),
    [textProp]
  )
  const context = { wrangler, text, locale }
  // a form needs the panel, e.g. when it was opened from a column's menu
  const showPanel = panelOpen || wrangler.draft !== undefined
  return (
    <WranglerContext.Provider value={context}>
      <DataGridFrame
        data-slot="data-wrangler"
        className={cn("@container min-h-96", className)}
        style={style}
      >
        <DataGridToolbar>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={text.panel}
            aria-expanded={showPanel}
            disabled={wrangler.draft !== undefined}
            onClick={() => setPanelOpen(!panelOpen)}
          >
            <PanelLeftIcon aria-hidden="true" className="rtl:rotate-180" />
          </Button>
          <ViewStatus />
          {wrangler.viewing === "step" || wrangler.viewing === "original" ? (
            <Button
              variant="outline"
              size="xs"
              onClick={() => wrangler.viewStep(null)}
            >
              {text.backToLatest}
            </Button>
          ) : null}
          <div className="ms-auto flex flex-wrap items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={text.undo}
              disabled={!wrangler.canUndo}
              onClick={wrangler.undo}
            >
              <UndoIcon aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={text.redo}
              disabled={!wrangler.canRedo}
              onClick={wrangler.redo}
            >
              <RedoIcon aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-expanded={codeOpen}
              onClick={() => setCodeOpen(!codeOpen)}
            >
              <CodeXmlIcon aria-hidden="true" />
              {codeOpen ? text.hideCode : text.showCode}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                downloadFile(
                  new Blob([`\uFEFF${wranglerCsv(wrangler.table)}`], {
                    type: "text/csv;charset=utf-8",
                  }),
                  fileName
                )
              }
            >
              <DownloadIcon aria-hidden="true" />
              {text.exportCsv}
            </Button>
            {actions?.(wrangler)}
          </div>
        </DataGridToolbar>
        <div className="flex min-h-0 flex-1 flex-col @3xl:flex-row">
          {showPanel ? <WranglerPanel /> : null}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <WranglerGrid label={ariaLabel} />
          </div>
        </div>
        {codeOpen ? <CodePanel /> : null}
      </DataGridFrame>
    </WranglerContext.Provider>
  )
}
