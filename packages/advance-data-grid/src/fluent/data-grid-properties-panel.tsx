"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  Select,
  Switch,
  tokens,
} from "@fluentui/react-components"
import {
  ArrowBidirectionalLeftRight16Regular,
  ArrowCollapseAll16Regular,
  ArrowCounterclockwise16Regular,
  ArrowExpandAll16Regular,
  ArrowFit16Regular,
  Dismiss16Regular,
  FilterDismiss16Regular,
  LayoutColumnThree16Regular,
  TableCellsMerge16Regular,
  TextBulletListTree16Regular,
} from "@fluentui/react-icons"
import { Subscribe, type RowData } from "@tanstack/react-table"
import { useId, type ReactNode } from "react"

import type { DataGridPropertyItem } from "@/headless/grid-properties-feature"
import { forwardRef } from "@/lib/forward-ref"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import { getItemIcon } from "@/shared/use-column-menu"
import {
  usePropertiesPanel,
  type DataGridPropertiesPanelProps,
} from "@/shared/use-properties-panel"

export type { DataGridPropertiesPanelProps } from "@/shared/use-properties-panel"

const useStyles = makeStyles({
  panel: { display: "flex", flexDirection: "column" },
  section: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
    padding: tokens.spacingHorizontalM,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  heading: {
    margin: 0,
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightSemibold,
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    marginInline: `calc(${tokens.spacingHorizontalS} * -1)`,
  },
  action: {
    justifyContent: "flex-start",
    minHeight: "28px",
    textAlign: "start",
    fontWeight: tokens.fontWeightRegular,
  },
  actionIcon: { display: "inline-flex", fontSize: "16px" },
  setting: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalS,
    minHeight: "28px",
  },
  label: { minWidth: 0 },
  disabled: { color: tokens.colorNeutralForegroundDisabled },
  switch: {
    flexShrink: 0,
    marginBlock: `calc(${tokens.spacingVerticalS} * -1)`,
    marginInlineEnd: `calc(${tokens.spacingHorizontalS} * -1)`,
  },
  select: { flexShrink: 0, width: "112px" },
  // Fluent's select keeps the width of its longest option
  control: { minWidth: 0, width: "100%" },
  reset: { alignSelf: "flex-start", margin: tokens.spacingHorizontalM },
})

/** Lets users change how the Grid looks and works: density, stripes, totals, expand all and more. */
export const DataGridPropertiesPanel = forwardRef(
  function DataGridPropertiesPanel<TData extends RowData = RowData>({
    grid,
    className,
    ...props
  }: DataGridPropertiesPanelProps<TData>) {
    return (
      <div
        data-slot="data-grid-properties-panel"
        className={mergeClasses(useStyles().panel, className)}
        {...props}
      >
        <Subscribe source={grid.store}>
          {() => <Sections grid={grid as unknown as AnyDataGrid} />}
        </Subscribe>
      </div>
    )
  }
)

const actionIcons: Record<string, ReactNode> = {
  expandAll: <ArrowExpandAll16Regular />,
  collapseAll: <ArrowCollapseAll16Regular />,
  expandColumnGroups: <ArrowBidirectionalLeftRight16Regular />,
  collapseColumnGroups: <TableCellsMerge16Regular />,
  fitColumns: <ArrowFit16Regular />,
  clearSorting: <Dismiss16Regular />,
  clearFilters: <FilterDismiss16Regular />,
  clearGrouping: <TextBulletListTree16Regular />,
  resetColumns: <LayoutColumnThree16Regular />,
  resetGrid: <ArrowCounterclockwise16Regular />,
}

function Sections({ grid }: { grid: AnyDataGrid }) {
  const styles = useStyles()
  const id = useId()
  const { sections, reset } = usePropertiesPanel(grid)
  return (
    <>
      {sections.map(({ id: section, heading, actions, settings }, index) => (
        <div
          key={section}
          role="group"
          aria-labelledby={`${id}-${index}`}
          className={styles.section}
        >
          <h3 id={`${id}-${index}`} className={styles.heading}>
            {heading}
          </h3>
          {actions.length ? (
            <div className={styles.actions}>
              {actions.map((item) => (
                <Button
                  key={item.id}
                  appearance="subtle"
                  size="small"
                  icon={
                    <span aria-hidden className={styles.actionIcon}>
                      {item.icon ?? getItemIcon(actionIcons, item.id)}
                    </span>
                  }
                  className={styles.action}
                  disabled={item.disabled}
                  onClick={item.onSelect}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          ) : null}
          {settings.map((item) => (
            <Setting key={item.id} item={item} />
          ))}
        </div>
      ))}
      <Button
        appearance="subtle"
        size="small"
        className={styles.reset}
        disabled={reset.disabled}
        onClick={reset.onClick}
      >
        {reset.label}
      </Button>
    </>
  )
}

function Setting({
  item,
}: {
  item: Exclude<DataGridPropertyItem, { kind: "action" }>
}) {
  const styles = useStyles()
  const id = useId()
  return (
    <div className={styles.setting}>
      <label
        htmlFor={id}
        className={mergeClasses(styles.label, item.disabled && styles.disabled)}
      >
        {item.label}
      </label>
      {item.kind === "switch" ? (
        <Switch
          id={id}
          className={styles.switch}
          checked={item.checked}
          disabled={item.disabled}
          onChange={(_, { checked }) => item.onCheckedChange(checked)}
        />
      ) : (
        <Select
          id={id}
          size="small"
          className={styles.select}
          select={{ className: styles.control }}
          value={item.value}
          disabled={item.disabled}
          onChange={(_, { value }) => item.onValueChange(value)}
        >
          {item.options.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      )}
    </div>
  )
}
