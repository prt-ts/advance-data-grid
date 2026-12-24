"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react"

import type { GridColumn } from "@/headless/features"
import {
  getConditionLabel,
  parseFilterOperand,
  getOperandCount,
  isConditionFilterModel,
  type ConditionFilterModel,
  type FilterOperand,
  type FilterTypeDefinition,
} from "@/headless/filter-types"
import type { DataGridText } from "@/headless/grid-text"
import { isSetFilterModel } from "@/headless/set-filter"
import {
  cellPaddingInline,
  ColumnIndexContext,
  useColumnIndex,
  useGridContext,
  useLayoutContext,
} from "@/shared/data-grid-context"
import {
  getColumnWindow,
  pinnedColumnEdge,
  pinnedColumnStyle,
  renderColumnWindow,
} from "@/shared/column-window"
import { columnLabel } from "@/shared/column-label"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { pinnedEdgeClass } from "@/components/data-grid/data-grid-classes"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridFilterRowProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (column: GridColumn<TData>) => ReactNode
}

const renderFilterRowCell = (column: GridColumn<RowData>) => (
  <DataGridFilterRowCell column={column} />
)

/** The Filter Row: one compact filter per laid-out column, under the column headers. */
export const DataGridFilterRow = forwardRef(function DataGridFilterRow<
  TData extends RowData = RowData,
>({ children, className, style, ...props }: DataGridFilterRowProps<TData>) {
  const render = (children ?? renderFilterRowCell) as (
    column: GridColumn<TData>
  ) => ReactNode
  const layout = useLayoutContext("DataGridFilterRow")
  return (
    <div
      role="row"
      aria-rowindex={layout.headerRowCount}
      data-slot="data-grid-filter-row"
      className={cn("border-b border-border", className)}
      style={{
        display: "flex",
        boxSizing: "border-box",
        height: layout.headerHeight,
        ...style,
      }}
      {...props}
    >
      {renderColumnWindow(
        getColumnWindow(layout),
        layout.columns,
        (column, index) => (
          <ColumnIndexContext.Provider key={column.id} value={index}>
            {render(column as GridColumn<TData>)}
          </ColumnIndexContext.Provider>
        )
      )}
    </div>
  )
})

export interface DataGridFilterRowCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  column: GridColumn<TData>
}

type FilterRowField =
  | { kind: "input"; condition: string; value: string }
  | { kind: "select"; condition: string; options: string[] }
  | { kind: "summary"; text: string }

const conditionsWith = (filterType: FilterTypeDefinition, count: number) =>
  Object.keys(filterType.conditions).filter(
    (name) => getOperandCount(filterType, name) === count
  )

function conditionLabel(
  filterType: FilterTypeDefinition,
  name: string,
  text: DataGridText
) {
  const definition = filterType.conditions[name]
  return definition ? getConditionLabel(definition, text) : name
}

function summarize(
  value: unknown,
  filterType: FilterTypeDefinition,
  text: DataGridText
) {
  if (isSetFilterModel(value)) {
    return text.filterRowSetSelected({ count: value.values.length })
  }
  if (!isConditionFilterModel(value)) {
    return typeof value === "string" || typeof value === "number"
      ? String(value)
      : text.filterRowCustom
  }
  return text.filterRowJoin({
    join: value.join,
    conditions: value.conditions.map(({ condition, values = [] }) =>
      text.filterRowCondition({
        condition: conditionLabel(filterType, condition, text),
        values: values
          .slice(0, getOperandCount(filterType, condition))
          .map((operand) => (operand == null ? "" : String(operand))),
      })
    ),
  })
}

function filterRowField(
  value: unknown,
  filterType: FilterTypeDefinition,
  text: DataGridText
): FilterRowField {
  const single =
    isConditionFilterModel(value) && value.conditions.length === 1
      ? value.conditions[0]!
      : undefined
  const inputConditions = conditionsWith(filterType, 1)
  if (!inputConditions.length) {
    const options = conditionsWith(filterType, 0)
    if (value === undefined) return { kind: "select", condition: "", options }
    if (single && options.includes(single.condition)) {
      return { kind: "select", condition: single.condition, options }
    }
  } else {
    if (value === undefined) {
      return { kind: "input", condition: inputConditions[0]!, value: "" }
    }
    if (single && inputConditions.includes(single.condition)) {
      const operand = single.values?.[0]
      return {
        kind: "input",
        condition: single.condition,
        value: operand == null ? "" : String(operand),
      }
    }
  }
  return { kind: "summary", text: summarize(value, filterType, text) }
}

const singleCondition = (
  condition: string,
  values?: FilterOperand[]
): ConditionFilterModel => ({
  kind: "condition",
  join: "and",
  conditions: [values ? { condition, values } : { condition }],
})

/** One column's Filter Row input, kept in sync with the column's Condition Filter. */
export const DataGridFilterRowCell = forwardRef(function DataGridFilterRowCell<
  TData extends RowData = RowData,
>({
  column,
  className,
  style,
  children,
  onKeyDown,
  ...props
}: DataGridFilterRowCellProps<TData>) {
  const grid = useGridContext("DataGridFilterRowCell")
  const columnIndex = useColumnIndex("DataGridFilterRowCell")
  const fieldRef = useRef<HTMLInputElement & HTMLSelectElement>(null)
  const text = grid.getText()
  const canFilter = column.getCanFilterRow()
  const filterValue = column.getFilterValue()
  const filterType = column.getFilterTypeDefinition()
  const field = filterRowField(filterValue, filterType, text)
  // the typed text while it maps to the current filter (number inputs report "" mid-entry)
  const [draft, setDraft] = useState<{ source: unknown; text: string }>()
  const label = text.filterRowInput({
    column: columnLabel(column as unknown as GridColumn<RowData>),
  })
  const pinned = column.getIsPinned()
  const filtered = column.getIsFiltered()

  const setInput = (condition: string, input: string) => {
    const operand = parseFilterOperand(input, filterType)
    const next =
      input === "" ? undefined : singleCondition(condition, [operand])
    setDraft({ source: next, text: input })
    column.setFilterValue(next)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const field = fieldRef.current
    if (!field) return
    if (event.target !== event.currentTarget) {
      // the field keeps its keys; Escape goes back to the cell
      event.stopPropagation()
      if (event.key === "Escape") {
        event.preventDefault()
        event.currentTarget.focus()
      }
      return
    }
    const typed =
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    if (event.key === "Enter" || event.key === "F2") {
      event.preventDefault()
      event.stopPropagation()
      field.focus()
      if (field.tagName === "INPUT" && !field.readOnly) field.select()
    } else if (typed) {
      event.stopPropagation()
      // Space only moves in; other characters land in the field
      if (event.key === " ") event.preventDefault()
      field.focus()
    }
  }

  return (
    <div
      role="columnheader"
      aria-colindex={columnIndex + 1}
      aria-label={canFilter ? label : undefined}
      tabIndex={-1}
      data-slot="data-grid-filter-row-cell"
      data-filtered={filtered || undefined}
      data-pinned={pinned || undefined}
      data-pinned-edge={pinnedColumnEdge(column)}
      className={cn(
        "flex items-center bg-muted font-normal focus:outline-2 focus:-outline-offset-2 focus:outline-primary",
        pinnedEdgeClass,
        className
      )}
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        flex: "none",
        width: column.getSize(),
        boxSizing: "border-box",
        paddingInline: cellPaddingInline,
        ...pinnedColumnStyle(column),
        ...style,
      }}
      onKeyDown={handleKeyDown}
      {...props}
    >
      {children ??
        (!canFilter ? (
          <span style={visuallyHidden}>{text.filterRowNone}</span>
        ) : field.kind === "select" ? (
          <NativeSelect
            ref={fieldRef}
            aria-label={label}
            tabIndex={-1}
            size="sm"
            className="w-full"
            value={field.condition}
            onChange={(event) =>
              column.setFilterValue(
                event.target.value
                  ? singleCondition(event.target.value)
                  : undefined
              )
            }
          >
            <NativeSelectOption value="">
              {text.filterRowAny}
            </NativeSelectOption>
            {field.options.map((name) => (
              <NativeSelectOption key={name} value={name}>
                {conditionLabel(filterType, name, text)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : field.kind === "summary" ? (
          <Input
            ref={fieldRef}
            aria-label={label}
            tabIndex={-1}
            readOnly
            title={field.text}
            className="h-7 text-muted-foreground"
            value={field.text}
          />
        ) : (
          <Input
            ref={fieldRef}
            aria-label={label}
            tabIndex={-1}
            type={filterType.inputType}
            placeholder={conditionLabel(filterType, field.condition, text)}
            className="h-7"
            value={
              draft && Object.is(draft.source, filterValue)
                ? draft.text
                : field.value
            }
            onChange={(event) => setInput(field.condition, event.target.value)}
          />
        ))}
    </div>
  )
})

const visuallyHidden: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
}
