"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  tokens,
  useFluent,
} from "@fluentui/react-components"
import {
  ArrowDownload16Regular,
  ArrowRedo16Regular,
  ArrowUndo16Regular,
  Code16Regular,
  PanelLeft16Regular,
  PanelRight16Regular,
} from "@fluentui/react-icons"

import { WranglerGrid } from "@/fluent/wrangler/wrangler-grid"
import { WranglerPanel } from "@/fluent/wrangler/wrangler-panel"
import {
  useViewStatus,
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
  toolbar: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    paddingBlock: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalM,
    borderBottom: line,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    marginInlineStart: "auto",
  },
  status: {
    margin: 0,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  muted: { color: tokens.colorNeutralForeground3 },
  workspace: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 0,
    "@container (min-width: 768px)": { flexDirection: "row" },
  },
  grid: {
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
  codeHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalS,
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalM,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  heading: {
    margin: 0,
    fontSize: "inherit",
    fontWeight: tokens.fontWeightSemibold,
  },
  codeText: {
    flexGrow: 1,
    minHeight: 0,
    margin: 0,
    overflow: "auto",
    padding: tokens.spacingHorizontalM,
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
    outlineStyle: "none",
    ":focus-visible": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
    },
  },
})

function ViewStatus() {
  const styles = useStyles()
  const { title, changes } = useViewStatus()
  return (
    <p role="status" className={styles.status}>
      {title}
      {changes ? (
        <span className={styles.muted}>
          {" · "}
          {changes}
        </span>
      ) : null}
    </p>
  )
}

function CodePanel() {
  const styles = useStyles()
  const { code, label, copy, copyLabel } = useWranglerCode()
  return (
    <section
      aria-label={label}
      data-slot="data-wrangler-code"
      className={styles.code}
    >
      <div className={styles.codeHeader}>
        <h2 className={styles.heading}>{label}</h2>
        <Button appearance="subtle" size="small" onClick={copy}>
          <span aria-live="polite">{copyLabel}</span>
        </Button>
      </div>
      <pre
        // scrolls, so the keyboard must reach it
        tabIndex={0}
        dir="ltr"
        className={styles.codeText}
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
  const styles = useStyles()
  const rtl = useFluent().dir === "rtl"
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
      <div
        data-slot="data-wrangler"
        className={mergeClasses(styles.frame, className)}
        style={style}
      >
        <div data-slot="data-grid-toolbar" className={styles.toolbar}>
          <Button
            appearance="subtle"
            size="small"
            icon={rtl ? <PanelRight16Regular /> : <PanelLeft16Regular />}
            aria-label={text.panel}
            aria-expanded={showPanel}
            disabled={wrangler.draft !== undefined}
            onClick={togglePanel}
          />
          <ViewStatus />
          {viewsPast ? (
            <Button size="small" onClick={() => wrangler.viewStep(null)}>
              {text.backToLatest}
            </Button>
          ) : null}
          <div className={styles.actions}>
            <Button
              appearance="subtle"
              size="small"
              icon={<ArrowUndo16Regular />}
              aria-label={text.undo}
              disabled={!wrangler.canUndo}
              onClick={wrangler.undo}
            />
            <Button
              appearance="subtle"
              size="small"
              icon={<ArrowRedo16Regular />}
              aria-label={text.redo}
              disabled={!wrangler.canRedo}
              onClick={wrangler.redo}
            />
            <Button
              appearance="subtle"
              size="small"
              icon={<Code16Regular />}
              aria-expanded={codeOpen}
              onClick={toggleCode}
            >
              {codeOpen ? text.hideCode : text.showCode}
            </Button>
            <Button
              appearance="subtle"
              size="small"
              icon={<ArrowDownload16Regular />}
              onClick={exportCsv}
            >
              {text.exportCsv}
            </Button>
            {actions?.(wrangler)}
          </div>
        </div>
        <div className={styles.workspace}>
          {showPanel ? <WranglerPanel /> : null}
          <div className={styles.grid}>
            <WranglerGrid label={ariaLabel} />
          </div>
        </div>
        {codeOpen ? <CodePanel /> : null}
      </div>
    </WranglerContext.Provider>
  )
}
