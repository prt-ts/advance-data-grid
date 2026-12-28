"use client"

import type { ComponentProps, ReactNode } from "react"

import { DataGridFrame } from "@/components/data-grid/data-grid-frame"
import { Button } from "@/components/ui/button"
import { inert } from "@/lib/inert"
import { cn } from "@/lib/utils"
import {
  NestedContext,
  openNestedOnEnter,
  useNestedWorkspace,
  useWranglerNested,
  type NestedCell,
} from "@/shared/wrangler/use-wrangler-nested"
import {
  getSheetPanelProps,
  undoStepOnKey,
  useWranglerCode,
  useWranglerWorkspace,
  type DataWranglerProps,
} from "@/shared/wrangler/use-wrangler-workspace"
import {
  trackFocus,
  useWrangler,
  WranglerContext,
} from "@/shared/wrangler/wrangler-context"
import { WranglerAnalysis } from "@/wrangler/wrangler-analysis"
import { WranglerMain } from "@/wrangler/wrangler-main"
import { WranglerPanel } from "@/wrangler/wrangler-panel"
import { WranglerPath } from "@/wrangler/wrangler-path"
import { WranglerSheetTabs } from "@/wrangler/wrangler-sheet-tabs"

export type { DataWranglerProps } from "@/shared/wrangler/use-wrangler-workspace"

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

const hidden = { visibility: "hidden" } as const

/** The tools, the grid and the analysis of the data itself or of one opened level. */
function Workspace({
  label,
  className,
  ...main
}: ComponentProps<typeof WranglerMain> & { className?: string }) {
  const { wrangler, layout, readOnly } = useWrangler()
  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col overflow-y-auto @3xl:flex-row @3xl:overflow-visible",
        className
      )}
    >
      {layout.showPanel ? <WranglerPanel /> : null}
      <div className="flex min-h-88 min-w-0 flex-1 flex-col @3xl:min-h-0">
        <WranglerMain
          // each sheet has its own search, filters and selection
          key={wrangler.activeSheetId}
          label={label}
          {...main}
        />
        {layout.parts.code && !readOnly ? <CodePanel /> : null}
      </div>
      {layout.showAnalysis ? <WranglerAnalysis /> : null}
    </div>
  )
}

/** An opened object or list, over the level it came from. */
function NestedLevel({
  cell,
  children,
}: {
  cell: NestedCell
  children: ReactNode
}) {
  const context = useNestedWorkspace(cell, useWrangler())
  return (
    <WranglerContext.Provider value={context}>
      {children}
    </WranglerContext.Provider>
  )
}

/**
 * Explores and cleans tabular data, step by step: a summary of the data, an analysis of each column,
 * operations with a preview of what they change, steps that can be edited, and pandas code that does the same.
 */
export function DataWrangler({
  "aria-label": ariaLabel,
  className,
  style,
  actions,
  fileName,
  excel,
  sheetMenuItems,
  ...options
}: DataWranglerProps) {
  const context = useWranglerWorkspace(options)
  const { wrangler } = context
  const nested = useWranglerNested(context)
  const { levels, containerRef, openFrom, goBackOnEscape } = nested
  const depth = levels.length
  const files = { fileName, excel }
  // the level on top has the app's actions, which are about the data itself
  const top = {
    actions: actions?.(wrangler),
    path: depth ? <WranglerPath nested={nested} /> : undefined,
  }
  return (
    <WranglerContext.Provider value={context}>
      <DataGridFrame
        data-slot="data-wrangler"
        onFocusCapture={trackFocus(context)}
        onKeyDownCapture={openNestedOnEnter}
        className={cn("@container min-h-96", className)}
        style={style}
      >
        <div
          ref={containerRef}
          {...getSheetPanelProps(context)}
          className="relative flex min-h-0 flex-1 flex-col"
        >
          <NestedContext.Provider value={openFrom(0)}>
            <div
              data-level={0}
              // stays as it is under an opened value
              inert={depth ? inert : undefined}
              onKeyDown={undoStepOnKey(context)}
              style={depth ? hidden : undefined}
              className="flex min-h-0 flex-1 flex-col"
            >
              <Workspace
                label={ariaLabel}
                {...files}
                {...(depth ? undefined : top)}
              />
            </div>
          </NestedContext.Provider>
          {levels.map((cell, index) => {
            const covered = index < depth - 1
            return (
              <NestedContext.Provider
                // kept while a deeper one is open, so it comes back as it was
                key={index}
                value={openFrom(index + 1)}
              >
                <div
                  data-level={index + 1}
                  tabIndex={-1}
                  inert={covered ? inert : undefined}
                  onKeyDown={goBackOnEscape}
                  style={covered ? hidden : undefined}
                  className="absolute inset-0 flex flex-col bg-background outline-none"
                >
                  <NestedLevel cell={cell}>
                    <Workspace
                      label={cell.name}
                      {...files}
                      {...(covered ? undefined : top)}
                    />
                  </NestedLevel>
                </div>
              </NestedContext.Provider>
            )
          })}
        </div>
        <WranglerSheetTabs getMenuItems={sheetMenuItems} />
      </DataGridFrame>
    </WranglerContext.Provider>
  )
}
