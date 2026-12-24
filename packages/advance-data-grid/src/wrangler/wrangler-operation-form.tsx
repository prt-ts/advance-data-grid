"use client"

import { PlusIcon, XIcon } from "lucide-react"
import { useId } from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import type { WranglerAggregation } from "@/shared/wrangler/operations"
import type { WranglerDraft } from "@/shared/wrangler/use-data-wrangler"
import {
  useAggregationRows,
  useWranglerForm,
  type WranglerChoiceProps,
  type WranglerField,
} from "@/shared/wrangler/use-wrangler-form"
import { useWrangler } from "@/shared/wrangler/wrangler-context"

function Choice({
  options,
  placeholder,
  onChange,
  ...props
}: WranglerChoiceProps) {
  return (
    <NativeSelect
      size="sm"
      className="w-full min-w-0"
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

function Aggregations({
  value,
  onChange,
}: {
  value: WranglerAggregation[]
  onChange: (value: WranglerAggregation[]) => void
}) {
  const { text } = useWrangler()
  const { rows, add } = useAggregationRows(value, onChange)
  return (
    <div className="flex flex-col gap-2">
      {rows.map((row, index) => (
        <div key={index} className="flex items-center gap-1">
          <Choice {...row.function} />
          <Choice {...row.column} />
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={text.removeAggregation}
            onClick={row.remove}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="xs"
        className="self-start"
        onClick={add}
      >
        <PlusIcon aria-hidden="true" />
        {text.addAggregation}
      </Button>
    </div>
  )
}

function Field({ field }: { field: WranglerField }) {
  const { text } = useWrangler()
  const id = useId()
  if (field.kind === "boolean") {
    return (
      <Label className="font-normal">
        <Checkbox checked={field.checked} onCheckedChange={field.onChange} />
        {field.label}
      </Label>
    )
  }
  if (field.kind === "columns") {
    return (
      <fieldset className="flex min-w-0 flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">{field.label}</legend>
        {field.columns.length ? (
          <div className="flex max-h-44 flex-col gap-2 overflow-y-auto rounded-lg border border-border p-2">
            {field.columns.map(({ name, checked, onChange }) => (
              <Label key={name} className="min-w-0 font-normal">
                <Checkbox checked={checked} onCheckedChange={onChange} />
                <span className="truncate">{name}</span>
              </Label>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">{text.noColumns}</p>
        )}
      </fieldset>
    )
  }
  if (field.kind === "aggregations") {
    return (
      <fieldset className="flex min-w-0 flex-col">
        <legend className="mb-1.5 text-sm font-medium">{field.label}</legend>
        <Aggregations value={field.value} onChange={field.onChange} />
      </fieldset>
    )
  }
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{field.label}</Label>
      {field.kind === "choice" ? (
        <Choice id={id} {...field.choice} />
      ) : (
        <Input
          id={id}
          {...field.input}
          className="h-7"
          onChange={(event) => field.onChange(event.target.value)}
        />
      )}
    </div>
  )
}

export function WranglerOperationForm({ draft }: { draft: WranglerDraft }) {
  const { text } = useWrangler()
  const { formProps, fields, canSubmit, submitLabel, discard } =
    useWranglerForm(draft)
  const { operation } = draft
  return (
    <form {...formProps} className="flex flex-col gap-3 p-3">
      <div>
        <h3 className="font-medium">{operation.label}</h3>
        <p className="text-xs text-muted-foreground">{operation.description}</p>
      </div>
      {fields.map((field) => (
        <Field key={field.name} field={field} />
      ))}
      <p role="alert" className="text-xs text-destructive empty:hidden">
        {draft.error}
      </p>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={!canSubmit}>
          {submitLabel}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={discard}>
          {text.discard}
        </Button>
      </div>
    </form>
  )
}
