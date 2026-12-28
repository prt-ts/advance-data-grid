"use client"

import {
  Button,
  makeStyles,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  mergeClasses,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Switch,
  Tab,
  TabList,
  ToggleButton,
  tokens,
  useFluent,
} from "@fluentui/react-components"
import {
  ArrowDownload16Regular,
  ArrowRedo16Regular,
  ArrowUndo16Regular,
  Braces16Regular,
  DataHistogram16Regular,
  Dismiss16Regular,
  Filter16Regular,
  Options16Regular,
  PanelLeft16Regular,
  PanelRight16Regular,
  Table16Regular,
  TableAdd16Regular,
  TableDeleteColumn16Regular,
  TableDeleteRow16Regular,
  TableSwitch16Regular,
} from "@fluentui/react-icons"
import { useRef, type ReactNode } from "react"

import { DataGridQuickSearch } from "@/fluent/data-grid-quick-search"
import { createRowSelectionColumn } from "@/fluent/data-grid-row-selection"
import { renderContent, WranglerGrid } from "@/fluent/wrangler/wrangler-grid"
import { useCodeStyles } from "@/fluent/wrangler/wrangler-styles"
import { GridContext, type AnyDataGrid } from "@/shared/data-grid-context"
import type { WranglerDiffRow } from "@/shared/wrangler/diff"
import {
  useWranglerGrid,
  useWranglerSelection,
} from "@/shared/wrangler/use-wrangler-grid"
import {
  useViewStatus,
  useViewTabs,
  useViewSwitches,
  useWranglerExports,
  useWranglerJson,
  type DataWranglerProps,
} from "@/shared/wrangler/use-wrangler-workspace"
import { useKeptFocus, useWrangler } from "@/shared/wrangler/wrangler-context"

const checkboxColumn = createRowSelectionColumn<WranglerDiffRow>()

const line = `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`

const useStyles = makeStyles({
  toolbar: {
    display: "flex",
    flexShrink: 0,
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    paddingBlock: tokens.spacingVerticalSNudge,
    paddingInline: tokens.spacingHorizontalS,
    borderBottom: line,
  },
  tabs: { paddingBlock: tokens.spacingVerticalNone },
  end: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    marginInlineStart: "auto",
  },
  search: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: "128px",
    width: "auto",
    minWidth: 0,
    maxWidth: "224px",
  },
  filtered: {
    display: "flex",
    alignItems: "center",
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    whiteSpace: "nowrap",
  },
  status: {
    margin: 0,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  muted: { color: tokens.colorNeutralForeground3 },
  switches: {
    display: "flex",
    flexDirection: "column",
    width: "272px",
    padding: tokens.spacingHorizontalS,
  },
  switch: { justifyContent: "space-between" },
  json: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 0,
  },
  grid: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 0,
  },
  empty: {
    display: "flex",
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: tokens.spacingHorizontalXXL,
  },
  selectionPlace: {
    containerType: "inline-size",
    containerName: "selection",
    position: "absolute",
    insetInline: tokens.spacingHorizontalS,
    bottom: tokens.spacingVerticalL,
    zIndex: 20,
    display: "flex",
    justifyContent: "center",
    pointerEvents: "none",
  },
  selection: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacingHorizontalXXS,
    boxSizing: "border-box",
    maxWidth: "100%",
    padding: tokens.spacingHorizontalXS,
    border: line,
    borderRadius: tokens.borderRadiusXLarge,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow16,
    whiteSpace: "nowrap",
    pointerEvents: "auto",
  },
  selectionTitle: {
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalMNudge,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground2,
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
    fontVariantNumeric: "tabular-nums",
  },
  divider: {
    flexShrink: 0,
    width: tokens.strokeWidthThin,
    height: "20px",
    marginInline: tokens.spacingHorizontalXS,
    backgroundColor: tokens.colorNeutralStroke2,
  },
  action: { minWidth: 0 },
  remove: { color: tokens.colorPaletteRedForeground1 },
  actionText: {
    display: "none",
    "@container selection (min-width: 512px)": { display: "inline" },
  },
  manyActions: {
    "@container selection (min-width: 512px)": { display: "none" },
    "@container selection (min-width: 768px)": { display: "inline" },
  },
})

function ViewStatus() {
  const styles = useStyles()
  const { text } = useWrangler()
  const { title, changes, backToLatest } = useViewStatus()
  return (
    <>
      <p role="status" className={styles.status}>
        {title}
        {changes ? (
          <span className={styles.muted}>
            {" · "}
            {changes}
          </span>
        ) : null}
      </p>
      {backToLatest ? (
        <Button size="small" onClick={backToLatest}>
          {text.backToLatest}
        </Button>
      ) : null}
    </>
  )
}

function ViewMenu() {
  const styles = useStyles()
  const { text } = useWrangler()
  const switches = useViewSwitches()
  return (
    <Popover positioning="below-end" trapFocus>
      <PopoverTrigger disableButtonEnhancement>
        <Button appearance="subtle" size="small" icon={<Options16Regular />}>
          {text.view}
        </Button>
      </PopoverTrigger>
      <PopoverSurface aria-label={text.view} className={styles.switches}>
        {switches.map(({ part, label, checked, toggle }) => (
          <Switch
            key={part}
            label={label}
            labelPosition="before"
            className={styles.switch}
            checked={checked}
            onChange={toggle}
          />
        ))}
      </PopoverSurface>
    </Popover>
  )
}

function ExportMenu(props: Pick<DataWranglerProps, "fileName" | "excel">) {
  const { text } = useWrangler()
  const formats = useWranglerExports(props)
  return (
    <Menu positioning="below-end">
      <MenuTrigger disableButtonEnhancement>
        <Button
          appearance="subtle"
          size="small"
          icon={<ArrowDownload16Regular />}
        >
          {text.export}
        </Button>
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          {formats.map(({ label, run }) => (
            <MenuItem key={label} onClick={() => run()}>
              {label}
            </MenuItem>
          ))}
        </MenuList>
      </MenuPopover>
    </Menu>
  )
}

function JsonView() {
  const styles = useStyles()
  const codeStyles = useCodeStyles()
  const { json, View, label, note, copy, copyLabel } = useWranglerJson()
  return (
    <section aria-label={label} className={styles.json}>
      <div className={mergeClasses(codeStyles.header, styles.muted)}>
        <span>{note}</span>
        <Button appearance="subtle" size="small" onClick={copy}>
          <span aria-live="polite">{copyLabel}</span>
        </Button>
      </div>
      {View ? (
        <div dir="ltr" className={styles.json}>
          <View value={json} label={label} />
        </div>
      ) : (
        <pre
          // scrolls, so the keyboard must reach it
          tabIndex={0}
          dir="ltr"
          className={codeStyles.text}
        >
          {json}
        </pre>
      )}
    </section>
  )
}

const actionIcons = {
  removeRows: <TableDeleteRow16Regular />,
  removeColumns: <TableDeleteColumn16Regular />,
  extract: <TableAdd16Regular />,
  transpose: <TableSwitch16Regular />,
}

function SelectionBar({
  selection,
}: {
  selection: NonNullable<ReturnType<typeof useWranglerSelection>["selection"]>
}) {
  const styles = useStyles()
  const { label, title, actions, clear, clearLabel } = selection
  const divider = <span aria-hidden className={styles.divider} />
  return (
    <div className={styles.selectionPlace}>
      <section
        aria-label={label}
        data-slot="data-wrangler-selection"
        className={styles.selection}
      >
        <span className={styles.selectionTitle}>{title}</span>
        {divider}
        {actions.map(
          ({ id, label: name, shortLabel, title: tip, disabled, run }) => (
            <Button
              key={id}
              appearance="subtle"
              size="small"
              icon={actionIcons[id]}
              aria-label={name}
              title={tip}
              disabled={disabled}
              onClick={run}
              className={mergeClasses(
                styles.action,
                (id === "removeRows" || id === "removeColumns") && styles.remove
              )}
            >
              <span
                className={mergeClasses(
                  styles.actionText,
                  actions.length > 3 && styles.manyActions
                )}
              >
                {shortLabel}
              </span>
            </Button>
          )
        )}
        {divider}
        <Button
          appearance="subtle"
          size="small"
          icon={<Dismiss16Regular />}
          aria-label={clearLabel}
          title={clearLabel}
          onClick={clear}
        />
      </section>
    </div>
  )
}

/** The toolbars and the grid of one sheet or opened level. */
export function WranglerMain({
  label,
  actions,
  path,
  ...files
}: {
  label: string
  actions?: ReactNode
  /** The breadcrumb of an opened level. */
  path?: ReactNode
} & Pick<DataWranglerProps, "fileName" | "excel">) {
  const styles = useStyles()
  const rtl = useFluent().dir === "rtl"
  const { wrangler, text, layout, readOnly, look } = useWrangler()
  const { tab, select, showsGrid, getTabProps, panelProps } = useViewTabs()
  const model = useWranglerGrid(renderContent, checkboxColumn)
  const { grid, filters } = model
  const { filter, selection, removeOnKey } = useWranglerSelection(grid)
  const homeRef = useRef<HTMLDivElement>(null)
  useKeptFocus(() =>
    homeRef.current?.parentElement?.querySelector<HTMLElement>(
      "[role=grid], pre"
    )
  )
  return (
    <GridContext.Provider value={grid as unknown as AnyDataGrid}>
      <div
        ref={homeRef}
        data-slot="data-grid-toolbar"
        className={styles.toolbar}
      >
        <Button
          appearance="subtle"
          size="small"
          icon={rtl ? <PanelRight16Regular /> : <PanelLeft16Regular />}
          aria-label={readOnly ? text.summary : text.panel}
          aria-expanded={layout.showPanel}
          disabled={wrangler.draft !== undefined || look.loading}
          onClick={() => layout.toggle("panel")}
        />
        {showsGrid ? (
          <>
            <DataGridQuickSearch className={styles.search} />
            <ToggleButton
              appearance="subtle"
              size="small"
              icon={<Filter16Regular />}
              checked={filters.open}
              onClick={filters.toggle}
            >
              {filters.label}
            </ToggleButton>
          </>
        ) : null}
        {showsGrid && filter ? (
          <span className={styles.filtered}>
            <span aria-live="polite">{filter.label}</span>
            {filter.extract ? (
              <Button
                appearance="subtle"
                size="small"
                icon={<TableAdd16Regular />}
                title={text.extract}
                aria-label={text.extract}
                onClick={filter.extract}
              />
            ) : null}
            <Button
              appearance="subtle"
              size="small"
              icon={<Dismiss16Regular />}
              title={text.clearFilters}
              aria-label={text.clearFilters}
              onClick={filter.clear}
            />
          </span>
        ) : null}
        <div className={styles.end}>
          <ToggleButton
            appearance="subtle"
            size="small"
            icon={<DataHistogram16Regular />}
            checked={layout.showAnalysis}
            onClick={layout.toggleAnalysis}
          >
            {text.analysis}
          </ToggleButton>
          {actions}
        </div>
      </div>
      <div className={mergeClasses(styles.toolbar, styles.tabs)}>
        <TabList
          size="small"
          aria-label={text.view}
          selectedValue={tab}
          onTabSelect={(_, { value }) => select(value)}
        >
          <Tab {...getTabProps("grid")} icon={<Table16Regular />}>
            {text.gridTab}
          </Tab>
          <Tab {...getTabProps("json")} icon={<Braces16Regular />}>
            {text.json}
          </Tab>
        </TabList>
        <ViewStatus />
        <div className={styles.end}>
          {readOnly ? null : (
            <>
              <Button
                appearance="subtle"
                size="small"
                icon={<ArrowUndo16Regular />}
                aria-label={text.undo}
                aria-keyshortcuts="Control+Z Meta+Z"
                disabled={!wrangler.canUndo}
                onClick={wrangler.undo}
              />
              <Button
                appearance="subtle"
                size="small"
                icon={<ArrowRedo16Regular />}
                aria-label={text.redo}
                aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y Meta+Y"
                disabled={!wrangler.canRedo}
                onClick={wrangler.redo}
              />
            </>
          )}
          <ViewMenu />
          <ExportMenu {...files} />
        </div>
      </div>
      {path}
      <div {...panelProps} className={styles.grid}>
        {!wrangler.view.columns.length &&
        // rows without any field are still JSON
        (showsGrid || !wrangler.view.rows.length) ? (
          <div className={mergeClasses(styles.empty, styles.muted)}>
            {look.loading ? text.loadingData : (look.emptyState ?? text.noData)}
          </div>
        ) : showsGrid ? (
          <>
            <WranglerGrid label={label} model={model} onKeyDown={removeOnKey} />
            {selection ? <SelectionBar selection={selection} /> : null}
          </>
        ) : (
          <JsonView />
        )}
      </div>
    </GridContext.Provider>
  )
}
