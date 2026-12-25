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
import { columnLabel } from "@/shared/column-label"
import {
  getColumnWindow,
  pinnedColumnEdge,
  pinnedColumnStyle,
  renderColumnWindow,
} from "@/shared/column-window"
import {
  cellPaddingInline,
  ColumnIndexContext,
  useColumnIndex,
  useGridContext,
  useLayoutContext,
  useCellBorder,
} from "@/shared/data-grid-context"

/** The Filter Row's cells, one per laid-out column. */
export function useFilterRow<TData extends RowData>(
  renderCell: (column: GridColumn<TData>) => ReactNode,
  style: CSSProperties | undefined
) {
  const layout = useLayoutContext("DataGridFilterRow")
  return {
    rowProps: {
      role: "row",
      "aria-rowindex": layout.headerRowCount,
      "data-slot": "data-grid-filter-row",
      style: {
        display: "flex",
        boxSizing: "border-box",
        height: layout.filterRowHeight,
        ...style,
      } as CSSProperties,
    },
    cells: renderColumnWindow(
      getColumnWindow(layout),
      layout.columns,
      (column, index) => (
        <ColumnIndexContext.Provider key={column.id} value={index}>
          {renderCell(column as GridColumn<TData>)}
        </ColumnIndexContext.Provider>
      )
    ),
  }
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
export function useFilterRowCell<TData extends RowData>({
  column,
  style,
  onKeyDown,
}: Pick<ComponentProps<"div">, "style" | "onKeyDown"> & {
  column: GridColumn<TData>
}) {
  const grid = useGridContext("DataGridFilterRowCell")
  const columnIndex = useColumnIndex("DataGridFilterRowCell")
  const bordered = useCellBorder(column)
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

  const fieldProps = { ref: fieldRef, "aria-label": label, tabIndex: -1 }

  return {
    cellProps: {
      role: "columnheader",
      "aria-colindex": columnIndex + 1,
      "aria-label": canFilter ? label : undefined,
      tabIndex: -1,
      "data-slot": "data-grid-filter-row-cell",
      "data-filtered": filtered || undefined,
      "data-pinned": pinned || undefined,
      "data-bordered": bordered,
      "data-pinned-edge": pinnedColumnEdge(column),
      style: {
        position: "relative",
        display: "flex",
        alignItems: "center",
        flex: "none",
        width: column.getSize(),
        boxSizing: "border-box",
        paddingInline: cellPaddingInline,
        ...pinnedColumnStyle(column),
        ...style,
      } as CSSProperties,
      onKeyDown: handleKeyDown,
    },
    /** For screen readers, in a column that can't be filtered here. */
    noFilter: canFilter ? undefined : text.filterRowNone,
    field:
      field.kind === "select"
        ? {
            kind: field.kind,
            fieldProps,
            value: field.condition,
            options: [
              { value: "", label: text.filterRowAny },
              ...field.options.map((name) => ({
                value: name,
                label: conditionLabel(filterType, name, text),
              })),
            ],
            onChange: (condition: string) =>
              column.setFilterValue(
                condition ? singleCondition(condition) : undefined
              ),
          }
        : field.kind === "summary"
          ? { kind: field.kind, fieldProps, value: field.text }
          : {
              kind: field.kind,
              fieldProps,
              type: filterType.inputType,
              placeholder: conditionLabel(filterType, field.condition, text),
              value:
                draft && Object.is(draft.source, filterValue)
                  ? draft.text
                  : field.value,
              onChange: (input: string) => setInput(field.condition, input),
            },
  }
}

export const visuallyHidden: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
}
