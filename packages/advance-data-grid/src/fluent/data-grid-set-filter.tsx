"use client"

import {
  Button,
  Checkbox,
  makeStyles,
  mergeClasses,
  SearchBox,
  tokens,
} from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, CSSProperties } from "react"

import type { GridColumn } from "@/headless/features"
import { useSetFilter } from "@/shared/use-set-filter"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridSetFilterProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children"> {
  column: GridColumn<TData>
  /** Height of one entry in pixels; the list draws only the entries in view. */
  entryHeight?: number
  /** How many entries show before the list scrolls. */
  visibleEntries?: number
}

const useStyles = makeStyles({
  stack: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
  },
  search: { maxWidth: "none", minWidth: 0 },
  message: {
    margin: 0,
    paddingBlock: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalXS,
    color: tokens.colorNeutralForeground3,
  },
  failed: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalS,
    color: tokens.colorStatusDangerForeground1,
  },
  entry: {
    display: "flex",
    alignItems: "center",
    boxSizing: "border-box",
    borderRadius: tokens.borderRadiusSmall,
    paddingInlineEnd: tokens.spacingHorizontalXS,
    cursor: "pointer",
    ":hover": { backgroundColor: tokens.colorSubtleBackgroundHover },
  },
  checkbox: { flexShrink: 0, marginBlock: "-4px" },
  label: {
    flexGrow: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  count: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    fontVariantNumeric: "tabular-nums",
  },
})

/** The Set Filter for one column: tick the values to keep; changes apply at once. */
export const DataGridSetFilter = forwardRef(function DataGridSetFilter<
  TData extends RowData = RowData,
>({
  column,
  entryHeight = 28,
  visibleEntries = 8,
  className,
  ...props
}: DataGridSetFilterProps<TData>) {
  const styles = useStyles()
  const filter = useSetFilter({ column, entryHeight, visibleEntries })
  const { text, valuesState, search, setSearch } = filter
  return (
    <div
      data-slot="data-grid-set-filter"
      className={mergeClasses(styles.stack, className)}
      {...props}
    >
      <SearchBox
        size="small"
        aria-label={text.setFilterSearch}
        placeholder={text.setFilterSearch}
        className={styles.search}
        value={search}
        onChange={(_, { value }) => setSearch(value)}
      />
      {valuesState === "loading" ? (
        <p
          aria-live="polite"
          aria-busy="true"
          data-slot="data-grid-set-filter-loading"
          className={styles.message}
        >
          {text.setFilterLoading}
        </p>
      ) : valuesState === "failed" ? (
        <div
          data-slot="data-grid-set-filter-error"
          className={mergeClasses(styles.message, styles.failed)}
        >
          <span role="alert">{text.setFilterLoadFailed}</span>
          <Button size="small" onClick={filter.retry}>
            {text.setFilterRetry}
          </Button>
        </div>
      ) : filter.hasMatches ? (
        <>
          <SetFilterEntryRow {...filter.selectAll} />
          <div {...filter.listProps}>
            <div style={filter.contentStyle}>
              {filter.rows.map(({ key, ...row }) => (
                <SetFilterEntryRow key={key} {...row} />
              ))}
            </div>
          </div>
        </>
      ) : (
        <p className={styles.message}>{text.setFilterNoMatches}</p>
      )}
    </div>
  )
})

function SetFilterEntryRow({
  label,
  count,
  countId,
  checked,
  indeterminate,
  onCheckedChange,
  style,
}: {
  label: string
  count?: number
  countId?: string
  checked: boolean
  indeterminate?: boolean
  onCheckedChange: (checked: boolean) => void
  style?: CSSProperties
}) {
  const styles = useStyles()
  return (
    <label className={styles.entry} style={style}>
      <Checkbox
        aria-label={label}
        aria-describedby={countId}
        className={styles.checkbox}
        aria-checked={indeterminate ? "mixed" : undefined}
        checked={indeterminate ? "mixed" : checked}
        onChange={(_, { checked: next }) => onCheckedChange(next === true)}
      />
      <span className={styles.label}>{label}</span>
      {count === undefined ? null : (
        <span id={countId} className={styles.count}>
          {count}
        </span>
      )}
    </label>
  )
}
