"use client"

import {
  Button,
  Input,
  makeStyles,
  mergeClasses,
  Radio,
  RadioGroup,
  Select,
  tokens,
  type InputProps,
} from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { GridColumn } from "@/headless/features"
import {
  getConditionInputs,
  useConditionFilter,
  type ConditionRowProps,
} from "@/shared/use-condition-filter"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridConditionFilterProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children"> {
  column: GridColumn<TData>
}

const useStyles = makeStyles({
  stack: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
  },
  operands: { display: "flex", gap: tokens.spacingHorizontalS },
  // Fluent's input would not shrink below its 180px
  operand: { flexGrow: 1, flexBasis: 0, minWidth: 0 },
  clear: { alignSelf: "flex-end" },
})

/** The Condition Filter form for one column; changes apply as the user types. */
export const DataGridConditionFilter = forwardRef(
  function DataGridConditionFilter<TData extends RowData = RowData>({
    column,
    className,
    ...props
  }: DataGridConditionFilterProps<TData>) {
    const styles = useStyles()
    const { text, first, second, join, setJoin, clear, canClear } =
      useConditionFilter(column)
    return (
      <div
        data-slot="data-grid-condition-filter"
        className={mergeClasses(styles.stack, className)}
        {...props}
      >
        {first ? <ConditionRow {...first} /> : null}
        {second ? (
          <>
            <RadioGroup
              aria-label={text.conditionFilterJoin}
              layout="horizontal"
              value={join}
              onChange={(_, { value }) => setJoin(value)}
            >
              <Radio value="and" label={text.conditionFilterAnd} />
              <Radio value="or" label={text.conditionFilterOr} />
            </RadioGroup>
            <ConditionRow {...second} />
          </>
        ) : null}
        <Button
          appearance="subtle"
          size="small"
          className={styles.clear}
          onClick={clear}
          // keeps focus, so Escape still closes the popup
          disabledFocusable={!canClear}
        >
          {text.conditionFilterClear}
        </Button>
      </div>
    )
  }
)

function ConditionRow(props: ConditionRowProps) {
  const styles = useStyles()
  const { select, inputs } = getConditionInputs(props)
  return (
    <div className={styles.stack}>
      <Select
        size="small"
        aria-label={select.label}
        value={select.value}
        onChange={(_, { value }) => select.onChange(value)}
      >
        {select.options.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      {inputs.length > 0 ? (
        <div className={styles.operands}>
          {inputs.map(({ key, label, type, onChange, ...input }) => (
            <Input
              key={key}
              {...input}
              size="small"
              type={type as InputProps["type"]}
              aria-label={label}
              className={styles.operand}
              onChange={(_, { value }) => onChange(value)}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
