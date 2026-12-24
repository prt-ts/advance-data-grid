"use client"

import {
  Button,
  Checkbox,
  Input,
  Label,
  makeStyles,
  Select,
  tokens,
} from "@fluentui/react-components"
import { Add16Regular, Dismiss16Regular } from "@fluentui/react-icons"
import { useId } from "react"

import type { WranglerAggregation } from "@/shared/wrangler/operations"
import type { WranglerDraft } from "@/shared/wrangler/use-data-wrangler"
import {
  useAggregationRows,
  useWranglerForm,
  type WranglerChoiceProps,
  type WranglerField,
} from "@/shared/wrangler/use-wrangler-form"
import { useWrangler } from "@/shared/wrangler/wrangler-context"

const useStyles = makeStyles({
  form: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingHorizontalM,
  },
  title: {
    margin: 0,
    fontSize: "inherit",
    fontWeight: tokens.fontWeightSemibold,
  },
  note: {
    margin: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  stack: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalSNudge,
    minWidth: 0,
  },
  fieldset: { margin: 0, padding: 0, border: "none", minWidth: 0 },
  legend: {
    padding: 0,
    marginBottom: tokens.spacingVerticalSNudge,
    fontWeight: tokens.fontWeightSemibold,
  },
  columns: {
    display: "flex",
    flexDirection: "column",
    maxHeight: "176px",
    overflowY: "auto",
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusMedium,
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
  },
  choice: { flexGrow: 1, flexBasis: 0, minWidth: 0 },
  input: { width: "100%", minWidth: 0 },
  start: { alignSelf: "flex-start" },
  error: {
    margin: 0,
    color: tokens.colorStatusDangerForeground1,
    fontSize: tokens.fontSizeBase200,
    ":empty": { display: "none" },
  },
  buttons: { display: "flex", gap: tokens.spacingHorizontalS },
})

function Choice({
  options,
  placeholder,
  onChange,
  inRow,
  ...props
}: WranglerChoiceProps & { inRow?: boolean }) {
  const styles = useStyles()
  return (
    <Select
      size="small"
      className={inRow ? styles.choice : undefined}
      onChange={(_, { value }) => onChange(value)}
      {...props}
    >
      {placeholder === undefined ? null : (
        <option value="">{placeholder}</option>
      )}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  )
}

function Aggregations({
  value,
  onChange,
}: {
  value: WranglerAggregation[]
  onChange: (value: WranglerAggregation[]) => void
}) {
  const styles = useStyles()
  const { text } = useWrangler()
  const { rows, add } = useAggregationRows(value, onChange)
  return (
    <div className={styles.stack}>
      {rows.map((row, index) => (
        <div key={index} className={styles.row}>
          <Choice inRow {...row.function} />
          <Choice inRow {...row.column} />
          <Button
            appearance="subtle"
            size="small"
            icon={<Dismiss16Regular />}
            aria-label={text.removeAggregation}
            onClick={row.remove}
          />
        </div>
      ))}
      <Button
        size="small"
        icon={<Add16Regular />}
        className={styles.start}
        onClick={add}
      >
        {text.addAggregation}
      </Button>
    </div>
  )
}

function Field({ field }: { field: WranglerField }) {
  const styles = useStyles()
  const { text } = useWrangler()
  const id = useId()
  if (field.kind === "boolean") {
    return (
      <Checkbox
        label={field.label}
        checked={field.checked}
        onChange={(_, { checked }) => field.onChange(checked === true)}
      />
    )
  }
  if (field.kind === "columns" || field.kind === "aggregations") {
    return (
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{field.label}</legend>
        {field.kind === "aggregations" ? (
          <Aggregations value={field.value} onChange={field.onChange} />
        ) : field.columns.length ? (
          <div className={styles.columns}>
            {field.columns.map(({ name, checked, onChange }) => (
              <Checkbox
                key={name}
                label={name}
                checked={checked}
                onChange={(_, data) => onChange(data.checked === true)}
              />
            ))}
          </div>
        ) : (
          <p className={styles.note}>{text.noColumns}</p>
        )}
      </fieldset>
    )
  }
  return (
    <div className={styles.stack}>
      <Label htmlFor={id}>{field.label}</Label>
      {field.kind === "choice" ? (
        <Choice id={id} {...field.choice} />
      ) : (
        <Input
          id={id}
          size="small"
          className={styles.input}
          {...field.input}
          onChange={(_, { value }) => field.onChange(value)}
        />
      )}
    </div>
  )
}

export function WranglerOperationForm({ draft }: { draft: WranglerDraft }) {
  const styles = useStyles()
  const { text } = useWrangler()
  const { formProps, fields, canSubmit, submitLabel, discard } =
    useWranglerForm(draft)
  const { operation } = draft
  return (
    <form {...formProps} className={styles.form}>
      <div>
        <h3 className={styles.title}>{operation.label}</h3>
        <p className={styles.note}>{operation.description}</p>
      </div>
      {fields.map((field) => (
        <Field key={field.name} field={field} />
      ))}
      <p role="alert" className={styles.error}>
        {draft.error}
      </p>
      <div className={styles.buttons}>
        <Button
          type="submit"
          appearance="primary"
          size="small"
          disabled={!canSubmit}
        >
          {submitLabel}
        </Button>
        <Button size="small" onClick={discard}>
          {text.discard}
        </Button>
      </div>
    </form>
  )
}
