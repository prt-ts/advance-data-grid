"use client"

import { PlusIcon, XIcon } from "lucide-react"
import { useEffect, useId, useRef } from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
  isVisible,
  optionsOf,
  wranglerAggregations,
  type WranglerAggregation,
  type WranglerOption,
  type WranglerParam,
} from "@/wrangler/operations"
import type { WranglerTable } from "@/wrangler/table"
import type { WranglerDraft } from "@/wrangler/use-data-wrangler"
import { useWrangler } from "@/wrangler/wrangler-context"

function Choice({
  options,
  placeholder,
  value,
  onChange,
  ...props
}: {
  options: readonly WranglerOption[]
  placeholder?: string
  value: string
  onChange: (value: string) => void
  id?: string
  "aria-label"?: string
}) {
  return (
    <NativeSelect
      size="sm"
      className="w-full min-w-0"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      {...props}
    >
      {placeholder === undefined ? null : (
        <NativeSelectOption value="">{placeholder}</NativeSelectOption>
      )}
      {options.map((option) => (
        <NativeSelectOption key={option.value} value={option.value}>
          {option.label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  )
}

const columnOptions = (
  table: WranglerTable,
  types?: readonly string[]
): WranglerOption[] =>
  table.columns
    .filter((column) => !types || types.includes(column.type))
    .map((column) => ({ value: column.name, label: column.name }))

function Aggregations({
  value,
  onChange,
}: {
  value: WranglerAggregation[]
  onChange: (value: WranglerAggregation[]) => void
}) {
  const { wrangler, text } = useWrangler()
  const table = wrangler.draft!.table
  const update = (index: number, change: Partial<WranglerAggregation>) =>
    onChange(
      value.map((item, at) => (at === index ? { ...item, ...change } : item))
    )
  return (
    <div className="flex flex-col gap-2">
      {value.map((item, index) => {
        const definition = wranglerAggregations.find(
          (option) => option.value === item.function
        )
        return (
          <div key={index} className="flex items-center gap-1">
            <Choice
              aria-label={text.aggregationFunction}
              options={wranglerAggregations}
              value={item.function}
              onChange={(next) => update(index, { function: next })}
            />
            <Choice
              aria-label={text.aggregationColumn}
              placeholder={text.chooseColumn}
              options={columnOptions(
                table,
                definition?.numbersOnly ? ["number"] : undefined
              )}
              value={item.column}
              onChange={(next) => update(index, { column: next })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={text.removeAggregation}
              onClick={() => onChange(value.filter((_, at) => at !== index))}
            >
              <XIcon aria-hidden="true" />
            </Button>
          </div>
        )
      })}
      <Button
        type="button"
        variant="outline"
        size="xs"
        className="self-start"
        onClick={() => onChange([...value, { function: "count", column: "" }])}
      >
        <PlusIcon aria-hidden="true" />
        {text.addAggregation}
      </Button>
    </div>
  )
}

function Field({
  param,
  draft,
}: {
  param: WranglerParam
  draft: WranglerDraft
}) {
  const { wrangler, text } = useWrangler()
  const id = useId()
  const { params, table } = draft
  const value = params[param.name]
  const set = (next: unknown) =>
    wrangler.setDraftParams({ ...params, [param.name]: next })
  const stringValue = String(value ?? "")

  if (param.kind === "boolean") {
    return (
      <Label className="font-normal">
        <Checkbox
          checked={value === true}
          onCheckedChange={(checked) => set(checked)}
        />
        {param.label}
      </Label>
    )
  }
  if (param.kind === "columns") {
    const options = columnOptions(table, param.types)
    const chosen = (value as string[] | undefined) ?? []
    return (
      <fieldset className="flex min-w-0 flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">{param.label}</legend>
        {options.length ? (
          <div className="flex max-h-44 flex-col gap-2 overflow-y-auto rounded-lg border border-border p-2">
            {options.map((option) => (
              <Label key={option.value} className="min-w-0 font-normal">
                <Checkbox
                  checked={chosen.includes(option.value)}
                  onCheckedChange={(checked) =>
                    set(
                      checked
                        ? [...chosen, option.value]
                        : chosen.filter((name) => name !== option.value)
                    )
                  }
                />
                <span className="truncate">{option.label}</span>
              </Label>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">{text.noColumns}</p>
        )}
      </fieldset>
    )
  }
  if (param.kind === "aggregations") {
    return (
      <fieldset className="flex min-w-0 flex-col">
        <legend className="mb-1.5 text-sm font-medium">{param.label}</legend>
        <Aggregations
          value={(value as WranglerAggregation[] | undefined) ?? []}
          onChange={set}
        />
      </fieldset>
    )
  }

  const input = () => {
    if (param.kind === "column") {
      const options = columnOptions(table, param.types)
      return (
        <Choice
          id={id}
          placeholder={options.length ? text.chooseColumn : text.noColumns}
          options={options}
          value={stringValue}
          onChange={set}
        />
      )
    }
    if (param.kind === "select") {
      return (
        <Choice
          id={id}
          options={optionsOf(param, params, table)}
          value={stringValue}
          onChange={set}
        />
      )
    }
    const type =
      param.kind === "value"
        ? table.columns.find((column) => column.name === params[param.column])
            ?.type
        : param.kind
    if (type === "boolean") {
      return (
        <Choice
          id={id}
          placeholder=""
          options={[
            { value: "true", label: text.yes },
            { value: "false", label: text.no },
          ]}
          value={stringValue}
          onChange={set}
        />
      )
    }
    return (
      <Input
        id={id}
        type={type === "number" || type === "date" ? type : "text"}
        step={type === "number" ? "any" : undefined}
        min={param.kind === "number" ? param.min : undefined}
        max={param.kind === "number" ? param.max : undefined}
        placeholder={param.kind === "text" ? param.placeholder : undefined}
        className="h-7"
        value={stringValue}
        onChange={(event) => set(event.target.value)}
      />
    )
  }
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{param.label}</Label>
      {input()}
    </div>
  )
}

export function WranglerOperationForm({ draft }: { draft: WranglerDraft }) {
  const { wrangler, text } = useWrangler()
  const formRef = useRef<HTMLFormElement>(null)
  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>("select, input, [role=checkbox], button")
      ?.focus()
  }, [])
  const { operation, params, table } = draft
  return (
    <form
      ref={formRef}
      noValidate
      aria-label={operation.label}
      data-slot="data-wrangler-operation-form"
      className="flex flex-col gap-3 p-3"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        wrangler.applyDraft()
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented) return
        event.preventDefault()
        wrangler.discardDraft()
      }}
    >
      <div>
        <h3 className="font-medium">{operation.label}</h3>
        <p className="text-xs text-muted-foreground">{operation.description}</p>
      </div>
      {operation.params
        .filter((param) => isVisible(param, params, table))
        .map((param) => (
          <Field key={param.name} param={param} draft={draft} />
        ))}
      <p role="alert" className="text-xs text-destructive empty:hidden">
        {draft.error}
      </p>
      <div className="flex gap-2">
        <Button
          type="submit"
          size="sm"
          disabled={!draft.complete || draft.error !== undefined}
        >
          {draft.stepId ? text.update : text.apply}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={wrangler.discardDraft}
        >
          {text.discard}
        </Button>
      </div>
    </form>
  )
}
