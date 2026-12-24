"use client"

import {
  useEffect,
  useState,
  type KeyboardEvent,
  type PropsWithChildren,
  type ReactNode,
} from "react"

import {
  parseLocaleCurrency,
  parseLocalePercent,
  type FormatOptions,
} from "@/headless/data-types"
import type {
  AnyEditorProps,
  CellEditorParts,
} from "@/shared/cell-editors/parts"
import { builtInToggles } from "@/shared/cell-toggle"
import { useGridContext } from "@/shared/data-grid-context"
import type { BuiltInCellEditor } from "@/shared/resolve-cell-editor"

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

const percentOptions: FormatOptions = { style: "percent" }

// "#0f0" and "0F0" read as "#00ff00"
function parseHexColour(text: string) {
  const trimmed = text.trim()
  if (trimmed === "") return null
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(trimmed)
  if (!match?.[1]) return undefined
  const hex = match[1].toLowerCase()
  return `#${hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex}`
}

export interface RatingCellEditorOptions {
  /** Number of stars; 5 when omitted. */
  max?: number
}

/** The Cell Editors that sit in the cell. */
export function createInlineCellEditors({
  useClasses,
  Checkbox,
  Switch,
  Star,
}: Pick<CellEditorParts, "useClasses" | "Checkbox" | "Switch" | "Star">) {
  function FormatSign({ children }: PropsWithChildren) {
    return (
      <span aria-hidden className={useClasses().affix}>
        {children}
      </span>
    )
  }

  function createInputEditor({
    toText,
    inputMode = "text",
    parse,
    affix,
  }: InputEditorOptions): BuiltInCellEditor {
    function InputCellEditor(props: AnyEditorProps) {
      const { value, startKey, label, onValueChange } = props
      const classes = useClasses()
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
          className={classes.inlineInput}
          onChange={(event) => {
            setText(event.target.value)
            report(event.target.value)
          }}
          onKeyDown={onKeyDown}
        />
      )
      if (!fixed) return input
      return (
        <span className={classes.inlineRow}>
          {fixed.before ? fixed.content : null}
          {input}
          {fixed.before ? null : fixed.content}
        </span>
      )
    }
    return { component: InputCellEditor }
  }

  // The symbol from the formatted amount, and whether the locale writes it first.
  function formatAffix(
    locale: string | undefined,
    options: FormatOptions,
    type: "currency" | "percentSign"
  ): Affix | undefined {
    const parts = cachedFormat(locale, options).formatToParts(1)
    const index = parts.findIndex((part) => part.type === type)
    const part = parts[index]
    if (!part) return undefined
    const integer = parts.findIndex((part) => part.type === "integer")
    return {
      content: <FormatSign>{part.value}</FormatSign>,
      before: index < integer,
    }
  }

  /** One-line text input. */
  const textCellEditor: BuiltInCellEditor = createInputEditor({
    toText: (value) =>
      value === null || value === undefined ? "" : String(value),
  })

  /** Number input that reads and shows the user's locale ("1234,5" in de-DE). */
  const numberCellEditor: BuiltInCellEditor = createInputEditor({
    toText: (value, locale) => numberToText(value, locale),
    inputMode: "decimal",
  })

  /** Amount input in the user's locale with the currency's decimals ("1234,50" in de-DE); accepts the symbol or code. */
  const currencyCellEditor: BuiltInCellEditor = createInputEditor({
    inputMode: "decimal",
    toText: (value, locale, format) =>
      numberToText(
        value,
        locale,
        cachedFormat(locale, currencyOptions(format)).resolvedOptions()
          .minimumFractionDigits
      ),
    parse: (text, format) =>
      parseLocaleCurrency(
        text,
        format.locale,
        currencyOptions(format).currency
      ),
    affix: ({ format }) =>
      formatAffix(format.locale, currencyOptions(format), "currency"),
  })

  /** Edits the percentage the cell shows: 0.25 reads "25" and typing "12,5" (de-DE) saves 0.125. */
  const percentCellEditor: BuiltInCellEditor = createInputEditor({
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
        label={label}
        checked={value === true}
        onCheckedChange={(checked) => save({ value: checked })}
      />
    )
  }

  /** A checkbox shown in the cell; Space or a click toggles it without opening an editor. */
  const checkboxCellEditor: BuiltInCellEditor = {
    component: CheckboxCellEditor,
    toggle: builtInToggles.checkbox,
  }

  function SwitchCellEditor({ value, label, save }: AnyEditorProps) {
    return (
      <Switch
        label={label}
        checked={value === true}
        onCheckedChange={(checked) => save({ value: checked })}
      />
    )
  }

  /** A switch shown in the cell; Space or a click toggles it without opening an editor. */
  const switchCellEditor: BuiltInCellEditor = {
    component: SwitchCellEditor,
    toggle: builtInToggles.switch,
  }

  /** Stars from 0 to `max`: arrows, Home/End and digits set the rating, a click on a star saves it. */
  function createRatingCellEditor({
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
      const classes = useClasses()
      const digit = (key: string | undefined) => {
        const number = key && /^\d$/.test(key) ? Number(key) : undefined
        return number !== undefined && number <= max ? number : undefined
      }
      const [rating, setRating] = useState(() => {
        const initial = digit(startKey) ?? Number(value ?? 0)
        return Number.isFinite(initial)
          ? Math.min(max, Math.max(0, initial))
          : 0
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
          className={classes.rating}
          onKeyDown={onKeyDown}
        >
          {Array.from({ length: max }, (_, index) => (
            <span
              key={index}
              aria-hidden
              data-slot="data-grid-rating-star"
              data-filled={index < rating || undefined}
              className={classes.ratingStar}
              onClick={() => {
                setRating(index + 1)
                save({ value: index + 1 })
              }}
            >
              <Star filled={index < rating} />
            </span>
          ))}
        </div>
      )
    }
    return { component: RatingCellEditor }
  }

  /** Five stars; see `createRatingCellEditor` for another count. */
  const ratingCellEditor: BuiltInCellEditor = createRatingCellEditor()

  /** Hex colour input with a swatch that opens the browser's colour picker. */
  const colourCellEditor: BuiltInCellEditor = createInputEditor({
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
    const classes = useClasses()
    const grid = useGridContext("ColourSwatch")
    const colour = parseHexColour(text)
    return (
      <input
        type="color"
        tabIndex={-1}
        aria-label={grid.getText().pickColour}
        value={colour ?? "#000000"}
        data-slot="data-grid-colour-swatch"
        className={classes.colourSwatch}
        onChange={(event) => setText(event.target.value)}
      />
    )
  }

  return {
    textCellEditor,
    numberCellEditor,
    currencyCellEditor,
    percentCellEditor,
    checkboxCellEditor,
    switchCellEditor,
    createRatingCellEditor,
    ratingCellEditor,
    colourCellEditor,
  }
}
