"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  Select,
  Tooltip,
  tokens,
} from "@fluentui/react-components"
import { Dismiss16Regular } from "@fluentui/react-icons"
import { Subscribe, type RowData } from "@tanstack/react-table"
import { useId, type ComponentProps, type ReactNode } from "react"

import type { DataGridInstance } from "@/headless/features"
import { DataGridAdvancedFilter } from "@/fluent/data-grid-advanced-filter"
import { DataGridColumnFilter } from "@/fluent/data-grid-column-filter"
import { tooltipContent } from "@/fluent/tooltip-content"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import { filtersPanelState, useFiltersPanel } from "@/shared/use-filters-panel"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  panel: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
    minHeight: 0,
    padding: tokens.spacingHorizontalM,
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
  add: { flexGrow: 1, minWidth: 0 },
  muted: { margin: 0, color: tokens.colorNeutralForeground3 },
  truncate: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  entry: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
    paddingTop: tokens.spacingVerticalM,
    borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  label: {
    flexGrow: 1,
    minWidth: 0,
    fontWeight: tokens.fontWeightSemibold,
  },
})

export interface DataGridFiltersPanelProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
}

/** Lists the active filters, each with its column's filter UI and a clear button. */
export const DataGridFiltersPanel = forwardRef(function DataGridFiltersPanel<
  TData extends RowData = RowData,
>({ grid, className, ...props }: DataGridFiltersPanelProps<TData>) {
  return (
    <div
      data-slot="data-grid-filters-panel"
      className={mergeClasses(useStyles().panel, className)}
      {...props}
    >
      <Subscribe source={grid.store} selector={filtersPanelState}>
        {() => <FilterList grid={grid as unknown as AnyDataGrid} />}
      </Subscribe>
    </div>
  )
})

function FilterList({ grid }: { grid: AnyDataGrid }) {
  const styles = useStyles()
  const { add, clearAll, emptyText, search, advanced, columns } =
    useFiltersPanel(grid)
  return (
    <>
      <div className={styles.row}>
        <Select
          aria-label={add.label}
          size="small"
          className={styles.add}
          value=""
          disabled={add.disabled}
          onChange={(_, { value }) => add.onChange(value)}
        >
          {add.options.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        {clearAll ? (
          <Tooltip
            relationship="label"
            content={tooltipContent(clearAll.label)}
          >
            <Button
              appearance="subtle"
              size="small"
              icon={<Dismiss16Regular />}
              aria-label={clearAll.label}
              onClick={clearAll.onClick}
            />
          </Tooltip>
        ) : null}
      </div>
      {emptyText ? <p className={styles.muted}>{emptyText}</p> : null}
      {search ? (
        <FilterEntry {...search}>
          <p className={mergeClasses(styles.muted, styles.truncate)}>
            “{search.query}”
          </p>
        </FilterEntry>
      ) : null}
      {advanced ? (
        <FilterEntry {...advanced}>
          <DataGridAdvancedFilter grid={grid} />
        </FilterEntry>
      ) : null}
      {columns.map(({ column, entry }) => (
        <FilterEntry key={column.id} {...entry}>
          <DataGridColumnFilter column={column} />
        </FilterEntry>
      ))}
    </>
  )
}

function FilterEntry({
  label,
  clearLabel,
  onClear,
  onFocus,
  children,
}: {
  label: string
  clearLabel: string
  onClear: () => void
  onFocus?: () => void
  children: ReactNode
}) {
  const styles = useStyles()
  const id = useId()
  return (
    <div
      role="group"
      aria-labelledby={id}
      data-slot="data-grid-filters-panel-entry"
      className={styles.entry}
      onFocusCapture={onFocus}
    >
      <div className={styles.row}>
        <span id={id} className={mergeClasses(styles.label, styles.truncate)}>
          {label}
        </span>
        <Button
          appearance="subtle"
          size="small"
          icon={<Dismiss16Regular />}
          aria-label={clearLabel}
          onClick={onClear}
        />
      </div>
      {children}
    </div>
  )
}
