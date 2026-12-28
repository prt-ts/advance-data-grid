import {
  useEffect,
  useRef,
  type FormEvent,
  type HTMLInputTypeAttribute,
  type KeyboardEvent,
} from "react"

import {
  isVisible,
  optionsOf,
  takesColumn,
  wranglerAggregations,
  type WranglerAggregation,
  type WranglerOption,
  type WranglerParam,
} from "@/shared/wrangler/operations"
import type { WranglerTable } from "@/shared/wrangler/table"
import type { WranglerDraft } from "@/shared/wrangler/use-data-wrangler"
import { useWrangler } from "@/shared/wrangler/wrangler-context"

export interface WranglerChoiceProps {
  options: readonly WranglerOption[]
  /** An empty first option. */
  placeholder?: string
  value: string
  onChange: (value: string) => void
  id?: string
  "aria-label"?: string
}

type FieldKind =
  | { kind: "boolean"; checked: boolean; onChange: (checked: boolean) => void }
  | {
      kind: "columns"
      columns: {
        name: string
        checked: boolean
        onChange: (checked: boolean) => void
      }[]
    }
  | {
      kind: "aggregations"
      value: WranglerAggregation[]
      onChange: (value: WranglerAggregation[]) => void
    }
  | { kind: "choice"; choice: WranglerChoiceProps }
  | {
      kind: "input"
      input: {
        type: Extract<
          HTMLInputTypeAttribute,
          "number" | "date" | "datetime-local" | "text"
        >
        step?: string
        min?: number
        max?: number
        placeholder?: string
        value: string
      }
      onChange: (value: string) => void
    }

export type WranglerField = { name: string; label: string } & FieldKind

const columnOptions = (
  table: WranglerTable,
  accepts: Parameters<typeof takesColumn>[0]
): WranglerOption[] =>
  table.columns
    .filter((column) => takesColumn(accepts, column))
    .map((column) => ({ value: column.name, label: column.name }))

/** An operation's form: its fields as they apply now, and what submitting and Escape do. */
export function useWranglerForm(draft: WranglerDraft) {
  const { wrangler, text } = useWrangler()
  const formRef = useRef<HTMLFormElement>(null)
  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>("select, input, [role=checkbox], button")
      ?.focus()
  }, [])
  const { operation, params, table } = draft

  const fieldKind = (param: WranglerParam): FieldKind => {
    const value = params[param.name]
    const set = (next: unknown) =>
      wrangler.setDraftParams({ ...params, [param.name]: next })
    const stringValue = String(value ?? "")
    const choice = (
      options: readonly WranglerOption[],
      placeholder?: string
    ): FieldKind => ({
      kind: "choice",
      choice: { options, placeholder, value: stringValue, onChange: set },
    })
    if (param.kind === "boolean") {
      return { kind: "boolean", checked: value === true, onChange: set }
    }
    if (param.kind === "columns") {
      const chosen = (value as string[] | undefined) ?? []
      return {
        kind: "columns",
        columns: columnOptions(table, param).map(({ value: name }) => ({
          name,
          checked: chosen.includes(name),
          onChange: (checked) =>
            set(
              checked
                ? [...chosen, name]
                : chosen.filter((other) => other !== name)
            ),
        })),
      }
    }
    if (param.kind === "aggregations") {
      return {
        kind: "aggregations",
        value: (value as WranglerAggregation[] | undefined) ?? [],
        onChange: set,
      }
    }
    if (param.kind === "column") {
      const options = columnOptions(table, param)
      return choice(
        options,
        options.length ? text.chooseColumn : text.noColumns
      )
    }
    if (param.kind === "select") {
      return choice(optionsOf(param, params, table))
    }
    const type =
      param.kind === "value"
        ? table.columns.find((column) => column.name === params[param.column])
            ?.type
        : param.kind
    if (type === "boolean") {
      return choice(
        [
          { value: "true", label: text.yes },
          { value: "false", label: text.no },
        ],
        ""
      )
    }
    return {
      kind: "input",
      input: {
        type:
          type === "date" && stringValue.includes("T")
            ? "datetime-local"
            : type === "number" || type === "date"
              ? type
              : "text",
        step: type === "number" || type === "date" ? "any" : undefined,
        min: param.kind === "number" ? param.min : undefined,
        max: param.kind === "number" ? param.max : undefined,
        placeholder: param.kind === "text" ? param.placeholder : undefined,
        value: stringValue,
      },
      onChange: set,
    }
  }

  return {
    formProps: {
      ref: formRef,
      noValidate: true,
      "aria-label": operation.label,
      "data-slot": "data-wrangler-operation-form",
      onSubmit: (event: FormEvent) => {
        event.preventDefault()
        event.stopPropagation()
        wrangler.applyDraft()
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key !== "Escape" || event.defaultPrevented) return
        event.preventDefault()
        wrangler.discardDraft()
      },
    },
    fields: operation.params
      .filter((param) => isVisible(param, params, table))
      .map((param): WranglerField => ({
        name: param.name,
        label: param.label,
        ...fieldKind(param),
      })),
    canSubmit: draft.complete && draft.error === undefined,
    submitLabel: draft.stepId ? text.update : text.apply,
    discard: wrangler.discardDraft,
  }
}

/** The rows of an aggregations field, each a function and a column. */
export function useAggregationRows(
  value: WranglerAggregation[],
  onChange: (value: WranglerAggregation[]) => void
) {
  const { wrangler, text } = useWrangler()
  const table = wrangler.draft!.table
  const update = (index: number, change: Partial<WranglerAggregation>) =>
    onChange(
      value.map((item, at) => (at === index ? { ...item, ...change } : item))
    )
  return {
    add: () => onChange([...value, { function: "count", column: "" }]),
    rows: value.map((item, index) => ({
      function: {
        "aria-label": text.aggregationFunction,
        options: wranglerAggregations,
        value: item.function,
        onChange: (next) => update(index, { function: next }),
      } satisfies WranglerChoiceProps as WranglerChoiceProps,
      column: {
        "aria-label": text.aggregationColumn,
        placeholder: text.chooseColumn,
        options: columnOptions(
          table,
          wranglerAggregations.find((option) => option.value === item.function)
            ?.numbersOnly
            ? { types: ["number"] }
            : {}
        ),
        value: item.column,
        onChange: (next) => update(index, { column: next }),
      } satisfies WranglerChoiceProps as WranglerChoiceProps,
      remove: () => onChange(value.filter((_, at) => at !== index)),
    })),
  }
}
