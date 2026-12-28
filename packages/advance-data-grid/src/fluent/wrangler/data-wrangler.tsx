"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components"
import type { ComponentProps, ReactNode } from "react"

import { WranglerAnalysis } from "@/fluent/wrangler/wrangler-analysis"
import { WranglerMain } from "@/fluent/wrangler/wrangler-main"
import { WranglerPanel } from "@/fluent/wrangler/wrangler-panel"
import { WranglerPath } from "@/fluent/wrangler/wrangler-path"
import { WranglerSheetTabs } from "@/fluent/wrangler/wrangler-sheet-tabs"
import { useCodeStyles } from "@/fluent/wrangler/wrangler-styles"
import { inert } from "@/lib/inert"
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

export type { DataWranglerProps } from "@/shared/wrangler/use-wrangler-workspace"

const line = `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`

const useStyles = makeStyles({
  frame: {
    containerType: "inline-size",
    position: "relative",
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
    minHeight: "384px",
    overflow: "hidden",
    border: line,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  workspace: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 0,
    overflowY: "auto",
    "@container (min-width: 768px)": {
      flexDirection: "row",
      overflowY: "visible",
    },
  },
  main: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 0,
    minHeight: "352px",
    "@container (min-width: 768px)": { minHeight: 0 },
  },
  code: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    maxHeight: "224px",
    borderTop: line,
  },
  heading: {
    margin: 0,
    fontSize: "inherit",
    fontWeight: tokens.fontWeightSemibold,
  },
  levels: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 0,
  },
  level: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 0,
  },
  nested: {
    position: "absolute",
    inset: 0,
    outlineStyle: "none",
    backgroundColor: tokens.colorNeutralBackground1,
  },
})

function CodePanel() {
  const styles = useStyles()
  const codeStyles = useCodeStyles()
  const { code, label, copy, copyLabel } = useWranglerCode()
  return (
    <section
      aria-label={label}
      data-slot="data-wrangler-code"
      className={styles.code}
    >
      <div className={codeStyles.header}>
        <h2 className={styles.heading}>{label}</h2>
        <Button appearance="subtle" size="small" onClick={copy}>
          <span aria-live="polite">{copyLabel}</span>
        </Button>
      </div>
      <pre
        // scrolls, so the keyboard must reach it
        tabIndex={0}
        dir="ltr"
        className={codeStyles.text}
      >
        <code>{code}</code>
      </pre>
    </section>
  )
}

const hidden = { visibility: "hidden" } as const

/** The tools, the grid and the analysis of the data itself or of one opened level. */
function Workspace({ label, ...main }: ComponentProps<typeof WranglerMain>) {
  const styles = useStyles()
  const { wrangler, layout, readOnly } = useWrangler()
  return (
    <div className={styles.workspace}>
      {layout.showPanel ? <WranglerPanel /> : null}
      <div className={styles.main}>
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
  const styles = useStyles()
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
      <div
        data-slot="data-wrangler"
        onFocusCapture={trackFocus(context)}
        onKeyDownCapture={openNestedOnEnter}
        className={mergeClasses(styles.frame, className)}
        style={style}
      >
        <div
          ref={containerRef}
          {...getSheetPanelProps(context)}
          className={styles.levels}
        >
          <NestedContext.Provider value={openFrom(0)}>
            <div
              data-level={0}
              // stays as it is under an opened value
              inert={depth ? inert : undefined}
              onKeyDown={undoStepOnKey(context)}
              style={depth ? hidden : undefined}
              className={styles.level}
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
                  className={mergeClasses(styles.level, styles.nested)}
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
      </div>
    </WranglerContext.Provider>
  )
}
