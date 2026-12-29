"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import {
  Bookmark16Regular,
  Filter16Regular,
  LayoutColumnThree16Regular,
  QuestionCircle20Regular,
  Settings16Regular,
  Table16Regular,
} from "@fluentui/react-icons"
import type { RowData } from "@tanstack/react-table"
import type { KeyboardEvent, ReactNode } from "react"

import { DataGridColumnsPanel } from "@/fluent/data-grid-columns-panel"
import { DataGridSideHelp } from "@/fluent/data-grid-help"
import { DataGridPivotPanel } from "@/fluent/data-grid-pivot-panel"
import { DataGridFiltersPanel } from "@/fluent/data-grid-filters-panel"
import { DataGridPropertiesPanel } from "@/fluent/data-grid-properties-panel"
import { DataGridViewsPanel } from "@/fluent/data-grid-views-panel"
import { ResizableHandle, ResizablePanel } from "@/fluent/resizable"
import {
  useResizablePanel,
  useSidePanel,
  type BuiltInSidePanels,
  type DataGridSidePanelProps,
} from "@/shared/use-side-panel"
import { visuallyHidden } from "@/shared/use-filter-row"
import { forwardRef } from "@/lib/forward-ref"

export type {
  DataGridSidePanelContext,
  DataGridSidePanelDefinition,
  DataGridSidePanelItem,
  DataGridSidePanelProps,
} from "@/shared/use-side-panel"

const useStyles = makeStyles({
  side: {
    display: "flex",
    flexDirection: "row-reverse",
    flexShrink: 0,
    borderInlineStartWidth: tokens.strokeWidthThin,
    borderInlineStartStyle: "solid",
    borderInlineStartColor: tokens.colorNeutralStroke2,
  },
  surface: {
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  // takes the Grid's height instead of adding to it
  content: {
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
    height: 0,
    minHeight: "100%",
    overflowY: "auto",
  },
  resizable: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 },
  fixed: {
    width: "256px",
    borderInlineEndWidth: tokens.strokeWidthThin,
    borderInlineEndStyle: "solid",
    borderInlineEndColor: tokens.colorNeutralStroke2,
  },
  fixedHelp: { width: "352px" },
  strip: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    width: "36px",
    backgroundColor: tokens.colorNeutralBackground2,
  },
  // a plain button: Fluent's has no vertical text
  button: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: tokens.spacingHorizontalS,
    margin: 0,
    width: "100%",
    paddingBlock: tokens.spacingHorizontalS,
    paddingInline: tokens.spacingVerticalL,
    border: "none",
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    writingMode: "vertical-rl",
    font: "inherit",
    color: tokens.colorNeutralForeground2,
    backgroundColor: "transparent",
    cursor: "pointer",
    ":hover": { color: tokens.colorNeutralForeground2BrandHover },
    ":focus-visible": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
    },
  },
  help: {
    justifyContent: "center",
    flexShrink: 0,
    marginTop: "auto",
    height: "36px",
    // the panel buttons' own padding would leave the icon no room
    paddingBlock: 0,
    paddingInline: 0,
    borderBottomStyle: "none",
    writingMode: "horizontal-tb",
  },
  open: {
    color: tokens.colorNeutralForeground1,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: `inset 0 0 0 ${tokens.strokeWidthThin} ${tokens.colorCompoundBrandStroke}`,
    fontWeight: tokens.fontWeightSemibold,
  },
  flex: { display: "flex" },
})

const builtInPanels: BuiltInSidePanels = {
  columns: {
    icon: <LayoutColumnThree16Regular />,
    content: (grid, { hasPivotPanel }) => (
      <DataGridColumnsPanel grid={grid} grouping={!hasPivotPanel} />
    ),
  },
  filters: {
    icon: <Filter16Regular />,
    content: (grid) => <DataGridFiltersPanel grid={grid} />,
  },
  pivot: {
    icon: <Table16Regular />,
    content: (grid) => <DataGridPivotPanel grid={grid} />,
  },
  views: {
    icon: <Bookmark16Regular />,
    content: (grid) => <DataGridViewsPanel grid={grid} />,
  },
  properties: {
    icon: <Settings16Regular />,
    content: (grid) => <DataGridPropertiesPanel grid={grid} />,
  },
  help: (props) => <DataGridSideHelp {...props} />,
}

/** Panels beside the Grid (columns, filters and your own), opened from a strip of buttons. */
export const DataGridSidePanel = forwardRef(function DataGridSidePanel<
  TData extends RowData = RowData,
>({
  grid,
  panels,
  openPanel,
  defaultOpenPanel,
  onOpenPanelChange,
  className,
  onKeyDown,
  ...props
}: DataGridSidePanelProps<TData>) {
  const styles = useStyles()
  const side = useSidePanel(
    {
      grid,
      panels,
      openPanel,
      defaultOpenPanel,
      onOpenPanelChange,
      onKeyDown,
    },
    builtInPanels
  )
  const { active, resizable } = side

  const content = active ? (
    <section
      {...active.sectionProps}
      className={mergeClasses(
        styles.surface,
        styles.content,
        resizable ? styles.resizable : styles.fixed,
        !resizable && side.showsHelp && styles.fixedHelp
      )}
    >
      <h2 style={visuallyHidden}>{active.label}</h2>
      {active.content}
    </section>
  ) : null

  return (
    <>
      {resizable && content ? (
        <>
          <ResizableHandle aria-label={side.resizeLabel} />
          <ResizableContent
            key={side.sizeKey}
            width={side.width}
            onWidthChange={side.setWidth}
            onKeyDown={side.onKeyDown}
          >
            {content}
          </ResizableContent>
        </>
      ) : null}
      <div
        data-slot="data-grid-side-panel"
        dir={side.dir}
        className={mergeClasses(styles.surface, styles.side, className)}
        onKeyDown={side.onKeyDown}
        {...props}
      >
        <div {...side.stripProps} className={styles.strip}>
          {side.buttons.map(({ key, icon, label, buttonProps }) => (
            <button
              key={key}
              {...buttonProps}
              className={mergeClasses(
                styles.button,
                buttonProps["aria-expanded"] && styles.open
              )}
            >
              {icon}
              {label}
            </button>
          ))}
          {side.helpButtonProps ? (
            <button
              {...side.helpButtonProps}
              className={mergeClasses(
                styles.button,
                styles.help,
                side.showsHelp && styles.open
              )}
            >
              <QuestionCircle20Regular />
            </button>
          ) : null}
        </div>
        {resizable ? null : content}
      </div>
    </>
  )
})

function ResizableContent({
  width,
  onWidthChange,
  onKeyDown,
  children,
}: {
  width: number | string
  onWidthChange: (width: number) => void
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void
  children: ReactNode
}) {
  return (
    <ResizablePanel
      className={useStyles().flex}
      onKeyDown={onKeyDown}
      {...useResizablePanel(width, onWidthChange)}
    >
      {children}
    </ResizablePanel>
  )
}
