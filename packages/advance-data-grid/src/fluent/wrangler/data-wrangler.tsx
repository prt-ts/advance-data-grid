"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  Tab,
  TabList,
  tokens,
} from "@fluentui/react-components"
import { Delete16Regular } from "@fluentui/react-icons"

import { WranglerAnalysis } from "@/fluent/wrangler/wrangler-analysis"
import { WranglerMain } from "@/fluent/wrangler/wrangler-main"
import { WranglerNested } from "@/fluent/wrangler/wrangler-nested"
import { WranglerPanel } from "@/fluent/wrangler/wrangler-panel"
import { useCodeStyles } from "@/fluent/wrangler/wrangler-styles"
import { inert } from "@/lib/inert"
import {
  NestedContext,
  openNestedOnEnter,
  useWranglerNested,
} from "@/shared/wrangler/use-wrangler-nested"
import {
  getSheetPanelProps,
  undoStepOnKey,
  useSheetTabs,
  useWranglerCode,
  useWranglerWorkspace,
  type DataWranglerProps,
} from "@/shared/wrangler/use-wrangler-workspace"
import { trackFocus, WranglerContext } from "@/shared/wrangler/wrangler-context"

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
  covered: { visibility: "hidden" },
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
  sheet: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 0,
  },
  sheets: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    flexShrink: 0,
    overflowX: "auto",
    borderTop: line,
    paddingInline: tokens.spacingHorizontalS,
    backgroundColor: tokens.colorNeutralBackground2,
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

function SheetTabs() {
  const styles = useStyles()
  const { label, active, select, tabs, removal } = useSheetTabs()
  if (!tabs.length) return null
  return (
    <div className={styles.sheets}>
      <TabList
        size="small"
        aria-label={label}
        selectedValue={active}
        onTabSelect={(_, { value }) => select(String(value))}
      >
        {tabs.map(({ name, props }) => (
          <Tab key={props.id} {...props}>
            {name}
          </Tab>
        ))}
      </TabList>
      {removal ? (
        <Button
          appearance="subtle"
          size="small"
          icon={<Delete16Regular />}
          title={removal.label}
          aria-label={removal.label}
          onClick={removal.remove}
        />
      ) : null}
    </div>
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
  ...options
}: DataWranglerProps) {
  const styles = useStyles()
  const context = useWranglerWorkspace(options)
  const { wrangler, layout } = context
  const nested = useWranglerNested(wrangler.viewedTable)
  const covered = nested.levels.length > 0
  return (
    <WranglerContext.Provider value={context}>
      <div
        data-slot="data-wrangler"
        onFocusCapture={trackFocus(context)}
        onKeyDownCapture={openNestedOnEnter}
        className={mergeClasses(styles.frame, className)}
        style={style}
      >
        <NestedContext.Provider value={nested.open}>
          <div
            // stays as it is under an opened value
            inert={covered ? inert : undefined}
            onKeyDown={undoStepOnKey(context)}
            className={mergeClasses(
              styles.workspace,
              covered && styles.covered
            )}
          >
            {layout.showPanel ? <WranglerPanel /> : null}
            <div className={styles.main}>
              <div {...getSheetPanelProps(context)} className={styles.sheet}>
                <WranglerMain
                  // each sheet has its own search, filters and selection
                  key={wrangler.activeSheetId}
                  label={ariaLabel}
                  actions={actions?.(wrangler)}
                  fileName={fileName}
                  excel={excel}
                />
                {layout.parts.code ? <CodePanel /> : null}
              </div>
              <SheetTabs />
            </div>
            {layout.showAnalysis ? <WranglerAnalysis /> : null}
          </div>
          {covered ? <WranglerNested nested={nested} /> : null}
        </NestedContext.Provider>
      </div>
    </WranglerContext.Provider>
  )
}
