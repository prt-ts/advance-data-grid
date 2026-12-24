"use client"

import {
  CodeXmlIcon,
  DownloadIcon,
  PanelLeftIcon,
  RedoIcon,
  UndoIcon,
} from "lucide-react"

import { DataGridFrame } from "@/components/data-grid/data-grid-frame"
import { DataGridToolbar } from "@/components/data-grid/data-grid-toolbar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  useViewStatus,
  useWranglerCode,
  useWranglerWorkspace,
  type DataWranglerProps,
} from "@/shared/wrangler/use-wrangler-workspace"
import { WranglerContext } from "@/shared/wrangler/wrangler-context"
import { WranglerGrid } from "@/wrangler/wrangler-grid"
import { WranglerPanel } from "@/wrangler/wrangler-panel"

export type { DataWranglerProps } from "@/shared/wrangler/use-wrangler-workspace"

function ViewStatus() {
  const { title, changes } = useViewStatus()
  return (
    <p role="status" className="min-w-0 truncate text-sm">
      {title}
      {changes ? (
        <span className="text-muted-foreground">
          {" · "}
          {changes}
        </span>
      ) : null}
    </p>
  )
}

function CodePanel() {
  const { code, label, copy, copyLabel } = useWranglerCode()
  return (
    <section
      aria-label={label}
      data-slot="data-wrangler-code"
      className="flex max-h-56 flex-none flex-col border-t border-border"
    >
      <div className="flex items-center justify-between gap-2 bg-muted/50 px-3 py-1">
        <h2 className="text-sm font-medium">{label}</h2>
        <Button variant="ghost" size="xs" onClick={copy}>
          <span aria-live="polite">{copyLabel}</span>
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
  actions,
  ...options
}: DataWranglerProps) {
  const {
    context,
    showPanel,
    togglePanel,
    codeOpen,
    toggleCode,
    viewsPast,
    exportCsv,
  } = useWranglerWorkspace(options)
  const { wrangler, text } = context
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
            onClick={togglePanel}
          >
            <PanelLeftIcon aria-hidden="true" className="rtl:rotate-180" />
          </Button>
          <ViewStatus />
          {viewsPast ? (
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
              onClick={toggleCode}
            >
              <CodeXmlIcon aria-hidden="true" />
              {codeOpen ? text.hideCode : text.showCode}
            </Button>
            <Button variant="ghost" size="sm" onClick={exportCsv}>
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
