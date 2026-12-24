"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { GridColumn } from "@/headless/features"
import {
  getConditionInputs,
  useConditionFilter,
  type ConditionRowProps,
} from "@/shared/use-condition-filter"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridConditionFilterProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children"> {
  column: GridColumn<TData>
}

/** The Condition Filter form for one column; changes apply as the user types. */
export const DataGridConditionFilter = forwardRef(
  function DataGridConditionFilter<TData extends RowData = RowData>({
    column,
    className,
    ...props
  }: DataGridConditionFilterProps<TData>) {
    const { text, first, second, join, setJoin, clear, canClear } =
      useConditionFilter(column)
    return (
      <div
        data-slot="data-grid-condition-filter"
        className={cn("flex flex-col gap-2", className)}
        {...props}
      >
        {first ? <ConditionRow {...first} /> : null}
        {second ? (
          <>
            <RadioGroup
              aria-label={text.conditionFilterJoin}
              value={join}
              onValueChange={setJoin}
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
            <ConditionRow {...second} />
          </>
        ) : null}
        <Button
          variant="ghost"
          size="sm"
          className="self-end"
          onClick={clear}
          disabled={!canClear}
        >
          {text.conditionFilterClear}
        </Button>
      </div>
    )
  }
)

function ConditionRow(props: ConditionRowProps) {
  const { select, inputs } = getConditionInputs(props)
  return (
    <div className="flex flex-col gap-2">
      <NativeSelect
        aria-label={select.label}
        size="sm"
        className="w-full"
        value={select.value}
        onChange={(event) => select.onChange(event.target.value)}
      >
        {select.options.map(({ value, label }) => (
          <NativeSelectOption key={value} value={value}>
            {label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {inputs.length > 0 ? (
        <div className="flex gap-2">
          {inputs.map(({ key, label, onChange, ...input }) => (
            <Input
              key={key}
              {...input}
              aria-label={label}
              className="h-7 placeholder-shown:text-ellipsis"
              onChange={(event) => onChange(event.target.value)}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
