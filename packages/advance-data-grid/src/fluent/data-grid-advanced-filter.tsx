"use client"

import {
  Button,
  Input,
  makeStyles,
  mergeClasses,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Select,
  Tooltip,
  tokens,
  type InputProps,
} from "@fluentui/react-components"
import {
  Add16Regular,
  Dismiss16Regular,
  Filter16Filled,
  Filter16Regular,
} from "@fluentui/react-icons"
import { Subscribe, type RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { AdvancedFilterModel } from "@/headless/advanced-filter"
import type { DataGridInstance } from "@/headless/features"
import { tooltipContent } from "@/fluent/tooltip-content"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import {
  getConditionEditor,
  getGroupEditor,
  pathKey,
  useAdvancedFilter,
  type ConditionEditorProps,
  type GroupEditorProps,
} from "@/shared/use-advanced-filter"
import { useGridProp } from "@/shared/use-grid-prop"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  builder: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
  },
  clear: { alignSelf: "flex-end" },
  group: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
  },
  nested: {
    padding: tokens.spacingVerticalS,
    paddingInlineStart: tokens.spacingHorizontalM,
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  row: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
  remove: { marginInlineStart: "auto" },
  empty: { margin: 0, color: tokens.colorNeutralForeground3 },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
    margin: 0,
    padding: 0,
    listStyleType: "none",
  },
  join: { width: "128px" },
  column: { width: "144px" },
  operator: { width: "160px" },
  // Fluent's input would not shrink below its 180px
  input: { width: "128px", minWidth: 0 },
  filtered: { color: tokens.colorCompoundBrandForeground1 },
  popup: { boxSizing: "border-box", maxWidth: "calc(100vw - 32px)" },
})

export interface DataGridAdvancedFilterProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
}

/** The Advanced Filter builder; changes apply as the user edits. */
export const DataGridAdvancedFilter = forwardRef(
  function DataGridAdvancedFilter<TData extends RowData = RowData>({
    grid: gridProp,
    ...props
  }: DataGridAdvancedFilterProps<TData>) {
    const grid = useGridProp(gridProp, "DataGridAdvancedFilter")
    return (
      <Subscribe source={grid.atoms.advancedFilter}>
        {(model) => <Builder grid={grid} model={model} {...props} />}
      </Subscribe>
    )
  }
)

const Builder = forwardRef(function Builder({
  grid,
  model,
  className,
  ref,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  grid: AnyDataGrid
  model: AdvancedFilterModel | null
}) {
  const styles = useStyles()
  const { containerRef, rootGroup, clear } = useAdvancedFilter(grid, model, ref)
  return (
    <div
      ref={containerRef}
      data-slot="data-grid-advanced-filter"
      className={mergeClasses(styles.builder, className)}
      {...props}
    >
      <GroupEditor {...rootGroup} />
      <Button
        appearance="subtle"
        size="small"
        className={styles.clear}
        // keeps focus, so Escape still closes the popup
        disabledFocusable={clear.disabled}
        onClick={clear.onClick}
      >
        {clear.label}
      </Button>
    </div>
  )
})

interface SelectField {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}

function SelectFieldControl({
  field: { label, value, options, onChange },
  ...props
}: {
  field: SelectField
  className: string
  "data-advanced-filter-focus"?: string
}) {
  return (
    <Select
      aria-label={label}
      size="small"
      value={value}
      onChange={(_, data) => onChange(data.value)}
      {...props}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  )
}

function GroupEditor(props: GroupEditorProps) {
  const styles = useStyles()
  const { path, label, onRemove } = props
  const { join, removeLabel, emptyText, children, addCondition, addGroup } =
    getGroupEditor(props)
  return (
    <div
      role="group"
      aria-label={label}
      data-advanced-filter-path={pathKey(path)}
      className={mergeClasses(styles.group, path.length > 0 && styles.nested)}
    >
      <div className={styles.row}>
        <SelectFieldControl field={join} className={styles.join} />
        {onRemove ? (
          <Button
            appearance="subtle"
            size="small"
            className={styles.remove}
            icon={<Dismiss16Regular />}
            onClick={onRemove}
          >
            {removeLabel}
          </Button>
        ) : null}
      </div>
      {children.length === 0 ? (
        <p className={styles.empty}>{emptyText}</p>
      ) : (
        <ul className={styles.list}>
          {children.map((child, index) => (
            <li key={index}>
              {child.kind === "group" ? (
                <GroupEditor {...child.props} />
              ) : (
                <ConditionEditor {...child.props} />
              )}
            </li>
          ))}
        </ul>
      )}
      <div className={styles.row}>
        <Button
          size="small"
          icon={<Add16Regular />}
          data-advanced-filter-focus="add"
          disabled={addCondition.disabled}
          onClick={addCondition.onClick}
        >
          {addCondition.label}
        </Button>
        <Button
          size="small"
          icon={<Add16Regular />}
          disabled={addGroup.disabled}
          onClick={addGroup.onClick}
        >
          {addGroup.label}
        </Button>
      </div>
    </div>
  )
}

function ConditionEditor(props: ConditionEditorProps) {
  const styles = useStyles()
  const { path, label, onRemove } = props
  const { column, operator, inputs, removeLabel } = getConditionEditor(props)
  return (
    <div
      role="group"
      aria-label={label}
      data-advanced-filter-path={pathKey(path)}
      className={styles.row}
    >
      <SelectFieldControl
        field={column}
        className={styles.column}
        data-advanced-filter-focus="column"
      />
      <SelectFieldControl field={operator} className={styles.operator} />
      {inputs.map((input) => (
        <Input
          key={input.label}
          aria-label={input.label}
          type={input.type as InputProps["type"]}
          size="small"
          className={styles.input}
          value={input.value}
          onChange={(_, { value }) => input.onChange(value)}
        />
      ))}
      <Button
        appearance="subtle"
        size="small"
        icon={<Dismiss16Regular />}
        aria-label={removeLabel}
        onClick={onRemove}
      />
    </div>
  )
}

export interface DataGridAdvancedFilterButtonProps<
  TData extends RowData = RowData,
> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
  /** Replaces the popup's content; the Advanced Filter builder by default. */
  children?: ReactNode
  /** Shows only the icon, with the label in a tooltip. */
  iconOnly?: boolean
  className?: string
}

/** A button, marked while the Advanced Filter filters rows, that opens the builder. */
export function DataGridAdvancedFilterButton<TData extends RowData = RowData>({
  grid: gridProp,
  children,
  iconOnly = false,
  className,
}: DataGridAdvancedFilterButtonProps<TData>) {
  const styles = useStyles()
  const grid = useGridProp(gridProp, "DataGridAdvancedFilterButton")
  return (
    <Subscribe source={grid.atoms.advancedFilter}>
      {() => {
        const text = grid.getText()
        const filtered = grid.getIsAdvancedFiltered()
        const label = filtered
          ? text.advancedFilterFiltered
          : text.advancedFilter
        const button = (
          <Button
            icon={filtered ? <Filter16Filled /> : <Filter16Regular />}
            aria-haspopup="dialog"
            aria-label={label}
            data-filtered={filtered || undefined}
            data-slot="data-grid-advanced-filter-button"
            className={mergeClasses(filtered && styles.filtered, className)}
          >
            {iconOnly ? undefined : text.advancedFilter}
          </Button>
        )
        return (
          <Popover
            size="small"
            positioning={{
              position: "below",
              align: iconOnly ? "end" : "start",
              offset: 4,
            }}
          >
            <PopoverTrigger disableButtonEnhancement>
              {iconOnly ? (
                <Tooltip relationship="label" content={tooltipContent(label)}>
                  {button}
                </Tooltip>
              ) : (
                button
              )}
            </PopoverTrigger>
            <PopoverSurface
              // not trapFocus: that hides the filtered Grid from screen readers
              role="dialog"
              aria-label={text.advancedFilter}
              className={styles.popup}
            >
              {children ?? <DataGridAdvancedFilter grid={grid} />}
            </PopoverSurface>
          </Popover>
        )
      }}
    </Subscribe>
  )
}
