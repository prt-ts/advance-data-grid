"use client"

import type { RowData } from "@tanstack/react-table"
import { useState, type ComponentProps } from "react"

import type { GridColumn } from "@/headless/features"
import type { DataGridText } from "@/headless/grid-text"
import {
  getConditionLabel,
  getOperandCount,
  isConditionComplete,
  isConditionFilterModel,
  type ConditionFilterModel,
  type FilterCondition,
  type FilterJoin,
  type FilterOperand,
  type FilterTypeDefinition,
} from "@/headless/filter-types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"

export interface DataGridConditionFilterProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children"> {
  column: GridColumn<TData>
}

function initialDraft(
  value: unknown,
  filterType: FilterTypeDefinition
): ConditionFilterModel {
  if (isConditionFilterModel(value)) return value
  return {
    kind: "condition",
    join: "and",
    conditions: [{ condition: Object.keys(filterType.conditions)[0] ?? "" }],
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

/** The Condition Filter form for one column; changes apply as the user types. */
export function DataGridConditionFilter<TData extends RowData = RowData>({
  column,
  className,
  ...props
}: DataGridConditionFilterProps<TData>) {
  const filterType = column.getFilterTypeDefinition()
  const filterValue = column.getFilterValue()
  const text = column.table.getText()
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

  return (
    <div
      data-slot="data-grid-condition-filter"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    >
      {first ? (
        <ConditionRow
          filterType={filterType}
          condition={first}
          text={text}
          second={false}
          onChange={(condition) => updateCondition(0, condition)}
        />
      ) : null}
      {firstComplete ? (
        <>
          <RadioGroup
            aria-label={text.conditionFilterJoin}
            value={draft.join}
            onValueChange={(join) =>
              update({ ...draft, join: join as FilterJoin })
            }
            className="flex gap-4"
          >
            <Label className="font-normal">
              <RadioGroupItem value="and" />
              {text.conditionFilterAnd}
            </Label>
            <Label className="font-normal">
              <RadioGroupItem value="or" />
              {text.conditionFilterOr}
            </Label>
          </RadioGroup>
          <ConditionRow
            filterType={filterType}
            condition={
              second ?? {
                condition: Object.keys(filterType.conditions)[0] ?? "",
              }
            }
            text={text}
            second
            onChange={(condition) => updateCondition(1, condition)}
          />
        </>
      ) : null}
      <Button
        variant="ghost"
        size="sm"
        className="self-end"
        onClick={clear}
        disabled={!column.getIsFiltered()}
      >
        {text.conditionFilterClear}
      </Button>
    </div>
  )
}

function ConditionRow({
  filterType,
  condition,
  text,
  second,
  onChange,
}: {
  filterType: FilterTypeDefinition
  condition: FilterCondition
  text: DataGridText
  second: boolean
  onChange: (condition: FilterCondition) => void
}) {
  const count = getOperandCount(filterType, condition.condition)
  const name = (label: string) =>
    second ? text.conditionFilterSecond({ label }) : label
  const labels =
    count === 2
      ? [text.conditionFilterFrom, text.conditionFilterTo]
      : [text.conditionFilterValue]
  const values = condition.values ?? []

  function setValue(index: number, input: string) {
    const next = [...values]
    next[index] = toOperand(input, filterType)
    onChange({ ...condition, values: next })
  }

  return (
    <div className="flex flex-col gap-2">
      <NativeSelect
        aria-label={name(text.conditionFilterCondition)}
        size="sm"
        className="w-full"
        value={condition.condition}
        onChange={(event) =>
          onChange({ ...condition, condition: event.target.value })
        }
      >
        {Object.entries(filterType.conditions).map(([name, definition]) => (
          <NativeSelectOption key={name} value={name}>
            {getConditionLabel(definition, text)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {count > 0 ? (
        <div className="flex gap-2">
          {labels.slice(0, count).map((label, index) => (
            <Input
              key={label}
              aria-label={name(label)}
              type={filterType.inputType}
              className="h-7"
              value={values[index] == null ? "" : String(values[index])}
              onChange={(event) => setValue(index, event.target.value)}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}

function toOperand(
  input: string,
  filterType: FilterTypeDefinition
): FilterOperand {
  if (input === "") return null
  return filterType.inputType === "number" ? Number(input) : input
}
