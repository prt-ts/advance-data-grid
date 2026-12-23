"use client"

import type {
  Cell,
  CellData,
  RowData,
  TableFeatures,
} from "@tanstack/react-table"
import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react"

import type {
  CellEditor,
  CellEditorProps,
  GridCellEditor,
  GridCellEditorProps,
} from "@/headless/cell-editing-feature"
import type { GridCell, GridColumn } from "@/headless/features"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { columnLabel } from "@/components/data-grid/data-grid-header-filter"
import { useGridContext } from "@/components/data-grid/data-grid-context"
import {
  parseLocaleCurrency,
  parseLocalePercent,
  type FormatOptions,
} from "@/headless/data-types"
import { StarIcon } from "lucide-react"
import {
  dateCellEditor,
  dateTimeCellEditor,
  longTextCellEditor,
  timeCellEditor,
} from "@/components/data-grid/data-grid-popup-editors"
import {
  multiSelectCellEditor,
  selectCellEditor,
  tagsCellEditor,
} from "@/components/data-grid/data-grid-choice-editors"
import { cn } from "@/lib/utils"

type AnyEditorProps = GridCellEditorProps<RowData, CellData>
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- built-in editors fit every row and value type
type BuiltInCellEditor = GridCellEditor<any, any>

// The locale and `Intl` options the cell is shown with.
interface EditFormat {
  locale: string | undefined
  options: FormatOptions
}

interface InputEditorOptions {
  toText: (
    value: unknown,
    locale: string | undefined,
    format: EditFormat
  ) => string
  inputMode?: "text" | "decimal"
  /** Replaces the data type's `parse`. */
  parse?: (text: string, format: EditFormat) => unknown
  /** Shown beside the input, like a currency symbol. */
  affix?: (context: AffixContext) => Affix | undefined
}

interface AffixContext {
  format: EditFormat
  text: string
  setText: (text: string) => void
}

interface Affix {
  content: ReactNode
  before: boolean
}

function editFormat({ cell }: AnyEditorProps): EditFormat {
  return {
    locale: cell.table.getLocale(),
    options: {
      ...cell.column.getDataTypeDefinition().intlOptions,
      ...cell.column.columnDef.formatOptions,
    },
  }
}

function parseText(
  props: AnyEditorProps,
  text: string,
  parse?: InputEditorOptions["parse"]
) {
  if (parse) return parse(text, editFormat(props))
  const { cell } = props
  if (cell.column.getCanUseFormulas() && text.startsWith("=")) return text
  const definition = cell.column.getDataTypeDefinition()
  if (!definition.parse) return text
  return definition.parse(text, {
    locale: cell.table.getLocale(),
    formatOptions: cell.column.columnDef.formatOptions,
    text: cell.table.getText(),
  })
}

function createInputEditor({
  toText,
  inputMode = "text",
  parse,
  affix,
}: InputEditorOptions): BuiltInCellEditor {
  function InputCellEditor(props: AnyEditorProps) {
    const { value, startKey, label, onValueChange } = props
    const format = editFormat(props)
    const [text, setText] = useState(
      () => startKey ?? toText(value, format.locale, format)
    )
    const invalid = parseText(props, text, parse) === undefined

    const report = (next: string) => {
      const parsed = parseText(props, next, parse)
      if (parsed !== undefined) onValueChange(parsed)
    }
    const fixed = affix?.({
      format,
      text,
      setText: (next) => {
        setText(next)
        report(next)
      },
    })
    useEffect(() => {
      if (startKey !== undefined) report(startKey)
      // eslint-disable-next-line react-hooks/exhaustive-deps -- report the starting key once
    }, [])

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      // An invalid value can't be saved with Enter or Tab.
      if (invalid && (event.key === "Enter" || event.key === "Tab")) {
        event.preventDefault()
      }
    }

    const input = (
      <input
        ref={(input) => {
          if (!input || !props.active || input === document.activeElement)
            return
          input.focus({ preventScroll: true })
          input.setSelectionRange(input.value.length, input.value.length)
        }}
        type="text"
        inputMode={inputMode}
        aria-label={label}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        spellCheck={false}
        value={text}
        data-slot="data-grid-cell-editor-input"
        className={cn(
          "h-full w-full min-w-0 bg-transparent p-0 text-inherit outline-none",
          "[text-align:inherit] aria-invalid:text-destructive"
        )}
        onChange={(event) => {
          setText(event.target.value)
          report(event.target.value)
        }}
        onKeyDown={onKeyDown}
      />
    )
    if (!fixed) return input
    return (
      <span className="flex h-full w-full min-w-0 items-center gap-1">
        {fixed.before ? fixed.content : null}
        {input}
        {fixed.before ? null : fixed.content}
      </span>
    )
  }
  return { component: InputCellEditor }
}

const editNumberFormats = new Map<string, Intl.NumberFormat>()

function cachedFormat(locale: string | undefined, options: FormatOptions) {
  const key = `${locale ?? ""}|${JSON.stringify(options)}`
  let format = editNumberFormats.get(key)
  if (!format) {
    format = new Intl.NumberFormat(locale, options)
    editNumberFormats.set(key, format)
  }
  return format
}

function numberToText(
  value: unknown,
  locale: string | undefined,
  minimumFractionDigits = 0
) {
  if (value === null || value === undefined || value === "") return ""
  const number = Number(value)
  if (Number.isNaN(number)) return String(value)
  return cachedFormat(locale, {
    useGrouping: false,
    minimumFractionDigits,
    maximumFractionDigits: 20,
  }).format(number)
}

const currencyOptions = ({ options }: EditFormat): FormatOptions => ({
  ...options,
  style: "currency",
  currency: options.currency ?? "USD",
})

// The symbol from the formatted amount, and whether the locale writes it first.
function formatAffix(
  locale: string | undefined,
  options: FormatOptions,
  type: "currency" | "percentSign"
) {
  const parts = cachedFormat(locale, options).formatToParts(1)
  const index = parts.findIndex((part) => part.type === type)
  const part = parts[index]
  if (!part) return undefined
  const integer = parts.findIndex((part) => part.type === "integer")
  return {
    content: (
      <span aria-hidden className="shrink-0 text-muted-foreground">
        {part.value}
      </span>
    ),
    before: index < integer,
  }
}

/** One-line text input. */
export const textCellEditor: BuiltInCellEditor = createInputEditor({
  toText: (value) =>
    value === null || value === undefined ? "" : String(value),
})

/** Number input that reads and shows the user's locale ("1234,5" in de-DE). */
export const numberCellEditor: BuiltInCellEditor = createInputEditor({
  toText: (value, locale) => numberToText(value, locale),
  inputMode: "decimal",
})

/** Amount input in the user's locale with the currency's decimals ("1234,50" in de-DE); accepts the symbol or code. */
export const currencyCellEditor: BuiltInCellEditor = createInputEditor({
  inputMode: "decimal",
  toText: (value, locale, format) =>
    numberToText(
      value,
      locale,
      cachedFormat(locale, currencyOptions(format)).resolvedOptions()
        .minimumFractionDigits
    ),
  parse: (text, format) =>
    parseLocaleCurrency(text, format.locale, currencyOptions(format).currency),
  affix: ({ format }) =>
    formatAffix(format.locale, currencyOptions(format), "currency"),
})

const percentOptions: FormatOptions = { style: "percent" }

/** Edits the percentage the cell shows: 0.25 reads "25" and typing "12,5" (de-DE) saves 0.125. */
export const percentCellEditor: BuiltInCellEditor = createInputEditor({
  inputMode: "decimal",
  toText: (value, locale) =>
    typeof value === "number"
      ? numberToText(Number((value * 100).toPrecision(15)), locale)
      : numberToText(value, locale),
  // the typed number is a percentage, sign or not
  parse: (text, { locale }) => parseLocalePercent(`${text}%`, locale),
  affix: ({ format }) =>
    formatAffix(format.locale, percentOptions, "percentSign"),
})

function CheckboxCellEditor({ value, label, save }: AnyEditorProps) {
  return (
    <Checkbox
      tabIndex={-1}
      aria-label={label}
      checked={value === true}
      onCheckedChange={(checked) => save({ value: checked })}
    />
  )
}

/** A checkbox shown in the cell; Space or a click toggles it without opening an editor. */
export const checkboxCellEditor: BuiltInCellEditor = {
  component: CheckboxCellEditor,
  toggle: (value) => !value,
}

function SwitchCellEditor({ value, label, save }: AnyEditorProps) {
  return (
    <Switch
      tabIndex={-1}
      aria-label={label}
      checked={value === true}
      onCheckedChange={(checked) => save({ value: checked })}
    />
  )
}

/** A switch shown in the cell; Space or a click toggles it without opening an editor. */
export const switchCellEditor: BuiltInCellEditor = {
  component: SwitchCellEditor,
  toggle: (value) => !value,
}

export interface RatingCellEditorOptions {
  /** Number of stars; 5 when omitted. */
  max?: number
}

/** Stars from 0 to `max`: arrows, Home/End and digits set the rating, a click on a star saves it. */
export function createRatingCellEditor({
  max = 5,
}: RatingCellEditorOptions = {}): BuiltInCellEditor {
  function RatingCellEditor({
    cell,
    value,
    startKey,
    label,
    onValueChange,
    save,
  }: AnyEditorProps) {
    const digit = (key: string | undefined) => {
      const number = key && /^\d$/.test(key) ? Number(key) : undefined
      return number !== undefined && number <= max ? number : undefined
    }
    const [rating, setRating] = useState(() => {
      const initial = digit(startKey) ?? Number(value ?? 0)
      return Number.isFinite(initial) ? Math.min(max, Math.max(0, initial)) : 0
    })
    const change = (next: number) => {
      const clamped = Math.min(max, Math.max(0, next))
      setRating(clamped)
      onValueChange(clamped)
    }
    useEffect(() => {
      if (digit(startKey) !== undefined) onValueChange(rating)
      // eslint-disable-next-line react-hooks/exhaustive-deps -- report the starting key once
    }, [])

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      const forward = cell.table.getDirection() === "rtl" ? -1 : 1
      const steps: Record<string, number | undefined> = {
        ArrowRight: rating + forward,
        ArrowLeft: rating - forward,
        ArrowUp: rating + 1,
        ArrowDown: rating - 1,
        PageUp: rating + 1,
        PageDown: rating - 1,
        Home: 0,
        End: max,
      }
      const next = steps[event.key] ?? digit(event.key)
      if (next === undefined) return
      // keep arrows from moving the Focused Cell
      event.preventDefault()
      change(next)
    }

    return (
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={rating}
        aria-valuetext={cell.table
          .getText()
          .ratingValue({ value: rating, max })}
        data-slot="data-grid-rating-editor"
        className="flex h-full items-center gap-0.5 outline-none"
        onKeyDown={onKeyDown}
      >
        {Array.from({ length: max }, (_, index) => (
          <span
            key={index}
            aria-hidden
            data-slot="data-grid-rating-star"
            data-filled={index < rating || undefined}
            className="cursor-pointer text-muted-foreground data-filled:text-primary"
            onClick={() => {
              setRating(index + 1)
              save({ value: index + 1 })
            }}
          >
            <StarIcon
              className="size-4"
              fill={index < rating ? "currentColor" : "none"}
            />
          </span>
        ))}
      </div>
    )
  }
  return { component: RatingCellEditor }
}

/** Five stars; see `createRatingCellEditor` for another count. */
export const ratingCellEditor: BuiltInCellEditor = createRatingCellEditor()

// "#0f0" and "0F0" read as "#00ff00"
function parseHexColour(text: string) {
  const trimmed = text.trim()
  if (trimmed === "") return null
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(trimmed)
  if (!match?.[1]) return undefined
  const hex = match[1].toLowerCase()
  return `#${hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex}`
}

/** Hex colour input with a swatch that opens the browser's colour picker. */
export const colourCellEditor: BuiltInCellEditor = createInputEditor({
  toText: (value) =>
    value === null || value === undefined ? "" : String(value),
  parse: parseHexColour,
  affix: ({ text, setText }) => ({
    before: true,
    content: <ColourSwatch text={text} setText={setText} />,
  }),
})

function ColourSwatch({
  text,
  setText,
}: Pick<AffixContext, "text" | "setText">) {
  const grid = useGridContext("ColourSwatch")
  const colour = parseHexColour(text)
  return (
    <input
      type="color"
      tabIndex={-1}
      aria-label={grid.getText().pickColour}
      value={colour ?? "#000000"}
      data-slot="data-grid-colour-swatch"
      className="size-5 shrink-0 cursor-pointer rounded-sm border border-border bg-transparent p-0"
      onChange={(event) => setText(event.target.value)}
    />
  )
}

/** Cell Editors a column or data type can name in `cellEditor`. */
export const builtInCellEditors: Record<string, BuiltInCellEditor> = {
  text: textCellEditor,
  number: numberCellEditor,
  currency: currencyCellEditor,
  percent: percentCellEditor,
  checkbox: checkboxCellEditor,
  switch: switchCellEditor,
  rating: ratingCellEditor,
  colour: colourCellEditor,
  color: colourCellEditor,
  longText: longTextCellEditor,
  date: dateCellEditor,
  datetime: dateTimeCellEditor,
  time: timeCellEditor,
  select: selectCellEditor,
  multiSelect: multiSelectCellEditor,
  tags: tagsCellEditor,
}

export function resolveCellEditor<TData extends RowData>(
  column: GridColumn<TData>
): CellEditor | undefined {
  const editor = column.getCellEditor()
  if (editor === undefined) return undefined
  const resolved =
    typeof editor === "string"
      ? (column.table.options.cellEditors?.[editor] ??
        builtInCellEditors[editor] ??
        textCellEditor)
      : editor
  return resolved as unknown as CellEditor
}

/** The cell's in-place editor (checkbox, switch), when the cell can be edited. */
export function getToggleCellEditor<TData extends RowData>(
  cell: GridCell<TData>
): CellEditor | undefined {
  const editor = resolveCellEditor(cell.column)
  return editor?.toggle && cell.getCanEdit() ? editor : undefined
}

/** Space on an in-place editor's cell; false when the cell has none. */
export function toggleCellValue<TData extends RowData>(cell: GridCell<TData>) {
  const toggle = getToggleCellEditor(cell)?.toggle
  if (!toggle) return false
  cell.table.saveCellValue(cell.row.id, cell.column.id, toggle(cell.getValue()))
  return true
}

const keepValue = () => {}

export function ToggleCellEditor<TData extends RowData>({
  cell,
  editor,
}: {
  cell: GridCell<TData>
  editor: CellEditor
}) {
  const Editor = editor.component
  const saveValue = (value: unknown) =>
    cell.table.saveCellValue(cell.row.id, cell.column.id, value)
  const props: CellEditorProps<TableFeatures, RowData> = {
    cell: cell as unknown as Cell<TableFeatures, RowData, CellData>,
    value: cell.getValue() as CellData,
    label: columnLabel(cell.column),
    // in-place toggles never take focus
    active: false,
    onValueChange: saveValue,
    save: (options = {}) => {
      if ("value" in options) saveValue(options.value)
    },
    cancel: keepValue,
  }
  return <Editor {...props} />
}
