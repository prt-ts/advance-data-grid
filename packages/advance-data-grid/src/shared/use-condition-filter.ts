"use client"

import type { RowData } from "@tanstack/react-table"
import { useState } from "react"

import type { GridColumn } from "@/headless/features"
import {
  getConditionLabel,
  parseFilterOperand,
  getOperandCount,
  isConditionComplete,
  isConditionFilterModel,
  type ConditionFilterModel,
  type FilterCondition,
  type FilterTypeDefinition,
} from "@/headless/filter-types"
import type { DataGridText } from "@/headless/grid-text"
import { columnLabel } from "@/shared/column-label"

// "" (no choice yet) when the first condition would already filter, like "Yes"
function defaultCondition(filterType: FilterTypeDefinition) {
  const first = Object.keys(filterType.conditions)[0] ?? ""
  return isConditionComplete(filterType, { condition: first }) ? "" : first
}

function initialDraft(
  value: unknown,
  filterType: FilterTypeDefinition
): ConditionFilterModel {
  if (isConditionFilterModel(value)) return value
  return {
    kind: "condition",
    join: "and",
    conditions: [{ condition: defaultCondition(filterType) }],
  }
}

// The model as applied: only complete conditions, the second only after a complete first.
function applied(
  model: ConditionFilterModel | undefined,
  filterType: FilterTypeDefinition
): ConditionFilterModel | undefined {
  const [a, b] = model?.conditions ?? []
  if (!model || !a || !isConditionComplete(filterType, a)) return undefined
  const conditions = b && isConditionComplete(filterType, b) ? [a, b] : [a]
  return { ...model, conditions }
}

const sameFilter = (a: unknown, b: unknown) =>
  a === b || JSON.stringify(a) === JSON.stringify(b)

export interface ConditionRowProps {
  columnName: string
  filterType: FilterTypeDefinition
  condition: FilterCondition
  text: DataGridText
  /** The second condition's inputs say so in their names. */
  second: boolean
  onChange: (condition: FilterCondition) => void
}

/** The Condition Filter form of a column: one condition, and a second once the first is complete. */
export function useConditionFilter<TData extends RowData>(
  column: GridColumn<TData>
) {
  const filterType = column.getFilterTypeDefinition()
  const filterValue = column.getFilterValue()
  const text: DataGridText = column.table.getText()
  const columnName = columnLabel(column as unknown as GridColumn<RowData>)
  const [draft, setDraft] = useState(() =>
    initialDraft(filterValue, filterType)
  )
  // follow filters set elsewhere (the Filter Row, the consumer)
  const outside = isConditionFilterModel(filterValue) ? filterValue : undefined
  if (!sameFilter(applied(draft, filterType), applied(outside, filterType))) {
    setDraft(initialDraft(filterValue, filterType))
  }
  const [first, second] = draft.conditions
  const firstComplete = !!first && isConditionComplete(filterType, first)

  function update(next: ConditionFilterModel) {
    setDraft(next)
    column.setFilterValue(applied(next, filterType))
  }

  function updateCondition(index: number, condition: FilterCondition) {
    const conditions = [...draft.conditions]
    conditions[index] = condition
    update({ ...draft, conditions })
  }

  function clear() {
    setDraft(initialDraft(undefined, filterType))
    column.setFilterValue(undefined)
  }

  const rowProps = (
    condition: FilterCondition | undefined,
    index: number
  ): ConditionRowProps => ({
    columnName,
    filterType,
    condition: condition ?? { condition: defaultCondition(filterType) },
    text,
    second: index === 1,
    onChange: (next) => updateCondition(index, next),
  })

  return {
    text,
    first: first ? rowProps(first, 0) : undefined,
    second: firstComplete ? rowProps(second, 1) : undefined,
    join: draft.join,
    setJoin: (join: string) =>
      update({ ...draft, join: join === "or" ? "or" : "and" }),
    clear,
    canClear: column.getIsFiltered(),
  }
}

/** One condition's select and value inputs. */
export function getConditionInputs({
  columnName,
  filterType,
  condition,
  text,
  second,
  onChange,
}: ConditionRowProps) {
  const count = condition.condition
    ? getOperandCount(filterType, condition.condition)
    : 0
  const name = (label: string) =>
    second ? text.conditionFilterSecond({ label }) : label
  const labels =
    count === 2
      ? [text.conditionFilterFrom, text.conditionFilterTo]
      : [text.conditionFilterValue]
  const values = condition.values ?? []
  const definition = filterType.conditions[condition.condition]
  // two inputs share the width, so they only say From and To
  const placeholder = (label: string) =>
    count === 1 && definition
      ? text.conditionFilterPlaceholder({
          column: columnName,
          condition: getConditionLabel(definition, text),
        })
      : label

  function setValue(index: number, input: string) {
    const next = [...values]
    next[index] = parseFilterOperand(input, filterType)
    onChange({ ...condition, values: next })
  }

  return {
    select: {
      label: name(text.conditionFilterCondition),
      value: condition.condition,
      onChange: (next: string) => onChange({ ...condition, condition: next }),
      options: [
        ...(defaultCondition(filterType) === ""
          ? [{ value: "", label: text.filterRowAny }]
          : []),
        ...Object.entries(filterType.conditions).map(([value, definition]) => ({
          value,
          label: getConditionLabel(definition, text),
        })),
      ],
    },
    inputs: labels.slice(0, count).map((label, index) => ({
      key: label,
      label: name(label),
      type: filterType.inputType,
      placeholder: placeholder(label),
      value: values[index] == null ? "" : String(values[index]),
      onChange: (next: string) => setValue(index, next),
    })),
  }
}
