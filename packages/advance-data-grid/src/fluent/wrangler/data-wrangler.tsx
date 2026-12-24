"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  Tab,
  TabList,
  tokens,
} from "@fluentui/react-components"
import { Dismiss12Regular } from "@fluentui/react-icons"
import { Fragment } from "react"

import { WranglerAnalysis } from "@/fluent/wrangler/wrangler-analysis"
import { WranglerMain } from "@/fluent/wrangler/wrangler-main"
import { WranglerPanel } from "@/fluent/wrangler/wrangler-panel"
import { useCodeStyles } from "@/fluent/wrangler/wrangler-styles"
import {
  useSheetTabs,
  useWranglerCode,
  useWranglerWorkspace,
  type DataWranglerProps,
} from "@/shared/wrangler/use-wrangler-workspace"
import { WranglerContext } from "@/shared/wrangler/wrangler-context"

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
    "@container (min-width: 768px)": { flexDirection: "row" },
  },
  main: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 0,
    minHeight: 0,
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
  sheets: {
    flexShrink: 0,
    overflowX: "auto",
    borderTop: line,
    paddingInline: tokens.spacingHorizontalS,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  remove: { alignSelf: "center", minWidth: "20px" },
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
  const { label, active, select, tabs, getName, getRemove } = useSheetTabs()
  if (!tabs.length) return null
  return (
    <TabList
      size="small"
      aria-label={label}
      selectedValue={active}
      onTabSelect={(_, { value }) => select(String(value))}
      className={styles.sheets}
    >
      {tabs.map((sheet) => {
        const removal = getRemove(sheet)
        return (
          <Fragment key={sheet.id}>
            <Tab value={sheet.id}>{getName(sheet)}</Tab>
            {removal ? (
              <Button
                appearance="subtle"
                size="small"
                className={styles.remove}
                icon={<Dismiss12Regular />}
                aria-label={removal.label}
                onClick={removal.remove}
              />
            ) : null}
          </Fragment>
        )
      })}
    </TabList>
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
  return (
    <WranglerContext.Provider value={context}>
      <div
        data-slot="data-wrangler"
        className={mergeClasses(styles.frame, className)}
        style={style}
      >
        <div className={styles.workspace}>
          {layout.showPanel ? <WranglerPanel /> : null}
          <div className={styles.main}>
            <WranglerMain
              // each sheet has its own search, filters and selection
              key={wrangler.activeSheetId}
              label={ariaLabel}
              actions={actions?.(wrangler)}
              fileName={fileName}
              excel={excel}
            />
            {layout.parts.code ? <CodePanel /> : null}
            <SheetTabs />
          </div>
          {layout.showAnalysis ? <WranglerAnalysis /> : null}
        </div>
      </div>
    </WranglerContext.Provider>
  )
}
