"use client"

import type {
  Cell,
  CellData,
  RowData,
  TableFeatures,
} from "@tanstack/react-table"
import { CheckIcon, XIcon } from "lucide-react"
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react"

import type {
  CellEditorOption,
  GridCellEditor,
  GridCellEditorProps,
} from "@/headless/cell-editing-feature"
import { cn } from "@/lib/utils"

type AnyEditorProps = GridCellEditorProps<RowData, CellData>
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- built-in editors fit every row and value type
type BuiltInCellEditor = GridCellEditor<any, any>

interface Choice {
  value: unknown
  label: string
}

const toChoice = (option: CellEditorOption): Choice =>
  typeof option === "object"
    ? { value: option.value, label: option.label ?? String(option.value) }
    : { value: option, label: String(option) }

const sameValue = (a: unknown, b: unknown) =>
  Object.is(a, b) ||
  (a instanceof Date && b instanceof Date && a.getTime() === b.getTime())

const toArray = (value: unknown): unknown[] =>
  Array.isArray(value)
    ? value
    : value === null || value === undefined
      ? []
      : [value]

// Keeps the old array when nothing changed, so no Edit Transaction is made.
const keepIfSame = (old: unknown, next: unknown[]) => {
  const before = toArray(old)
  return Array.isArray(old) &&
    before.length === next.length &&
    before.every((value, index) => sameValue(value, next[index]))
    ? old
    : next
}

// A stable ref callback, so it focuses only on mount.
const focusAtEnd = (field: HTMLInputElement | null) => {
  if (!field || field === document.activeElement) return
  field.focus({ preventScroll: true })
  field.setSelectionRange(field.value.length, field.value.length)
}

const listClass = cn(
  "flex max-h-56 min-w-40 flex-col overflow-y-auto rounded-md outline-none",
  "focus-visible:ring-2 focus-visible:ring-ring/40"
)

const optionClass = cn(
  "flex cursor-default items-center gap-2 rounded-md px-2 py-1 data-active:bg-muted",
  "aria-selected:font-medium"
)

const fieldClass = cn(
  "h-8 w-full min-w-0 rounded-md border border-border bg-background px-2 text-foreground outline-none",
  "focus-visible:ring-2 focus-visible:ring-ring/40"
)

const step = (key: string, index: number, count: number) => {
  const moves: Record<string, number> = {
    ArrowDown: index + 1,
    ArrowUp: index - 1,
    Home: 0,
    End: count - 1,
    PageDown: index + 8,
    PageUp: index - 8,
  }
  const target = moves[key]
  return target === undefined
    ? undefined
    : Math.max(0, Math.min(count - 1, target))
}

// Type-to-find over option labels, like a native select.
function useTypeahead(choices: Choice[], locale: string | undefined) {
  const buffer = useRef("")
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return (key: string, from: number) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => (buffer.current = ""), 600)
    buffer.current += key.toLocaleLowerCase(locale)
    const query = buffer.current
    const start = query.length === 1 ? from + 1 : from
    for (let offset = 0; offset < choices.length; offset++) {
      const index = (start + offset + choices.length) % choices.length
      if (choices[index]!.label.toLocaleLowerCase(locale).startsWith(query)) {
        return index
      }
    }
    return -1
  }
}

// The option a typed starting key jumps to, or -1.
function findStartKey(
  choices: Choice[],
  startKey: string | undefined,
  locale: string | undefined
) {
  const key = startKey?.trim().toLocaleLowerCase(locale)
  if (!key) return -1
  return choices.findIndex((choice) =>
    choice.label.toLocaleLowerCase(locale).startsWith(key)
  )
}

const isPrintable = (event: KeyboardEvent) =>
  event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey

interface OptionListProps {
  id: string
  label: string
  choices: Choice[]
  active: number
  isSelected: (value: unknown) => boolean
  multiple?: boolean
  focusable?: boolean
  autoFocus?: boolean
  describedBy?: string
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void
  onActiveChange: (index: number) => void
  onPick: (index: number) => void
}

function OptionList({
  id,
  label,
  choices,
  active,
  isSelected,
  multiple,
  focusable,
  autoFocus,
  describedBy,
  onKeyDown,
  onActiveChange,
  onPick,
}: OptionListProps) {
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (focusable && autoFocus) list.current?.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- focus when it becomes active
  }, [autoFocus])
  useLayoutEffect(() => {
    list.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" })
  }, [active])

  return (
    <div
      ref={list}
      id={id}
      role="listbox"
      aria-label={label}
      aria-multiselectable={multiple || undefined}
      aria-activedescendant={
        focusable && choices[active] ? `${id}-${active}` : undefined
      }
      aria-describedby={describedBy}
      tabIndex={focusable ? 0 : -1}
      data-slot="data-grid-cell-editor-options"
      className={listClass}
      onKeyDown={onKeyDown}
    >
      {choices.map((choice, index) => {
        const selected = isSelected(choice.value)
        return (
          <div
            key={index}
            id={`${id}-${index}`}
            role="option"
            data-index={index}
            data-active={index === active || undefined}
            aria-selected={selected}
            className={optionClass}
            onPointerMove={() => onActiveChange(index)}
            // keep focus on the list or input
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onPick(index)}
          >
            <CheckIcon
              aria-hidden="true"
              className={cn("size-4 shrink-0", !selected && "invisible")}
            />
            {choice.label}
          </div>
        )
      })}
    </div>
  )
}

const columnChoices = (cell: AnyEditorProps["cell"]) =>
  (cell.column.columnDef.editorOptions ?? []).map(toChoice)

function SelectCellEditor({
  cell,
  value,
  startKey,
  active: editing,
  onValueChange,
  save,
}: AnyEditorProps) {
  const id = useId()
  const locale = cell.table.getLocale()
  const choices = columnChoices(cell)
  const find = useTypeahead(choices, locale)
  const [start] = useState(() => findStartKey(choices, startKey, locale))
  const [selected, setSelected] = useState<unknown>(() =>
    start >= 0 ? choices[start]!.value : value
  )
  const [active, setActive] = useState(() =>
    start >= 0
      ? start
      : Math.max(
          0,
          choices.findIndex((choice) => sameValue(choice.value, value))
        )
  )

  const select = (index: number) => {
    const choice = choices[index]
    if (!choice) return
    setActive(index)
    setSelected(choice.value)
    onValueChange(choice.value)
  }
  useEffect(() => {
    if (start >= 0) onValueChange(choices[start]!.value)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- report the starting key once
  }, [])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = step(event.key, active, choices.length)
    if (target !== undefined) {
      event.preventDefault()
      select(target)
    } else if (isPrintable(event) && event.key !== " ") {
      const found = find(event.key, active)
      if (found >= 0) select(found)
    }
    // Enter is left to the editor wrapper, which saves the selection
  }

  return (
    <OptionList
      id={id}
      label={cell.table.getText().editOptions}
      choices={choices}
      active={active}
      focusable
      autoFocus={editing}
      isSelected={(option) => sameValue(option, selected)}
      onKeyDown={onKeyDown}
      onActiveChange={setActive}
      onPick={(index) => save({ value: choices[index]!.value })}
    />
  )
}

/** Picks one value from the column's `editorOptions`. */
export const selectCellEditor: BuiltInCellEditor = {
  component: SelectCellEditor,
  placement: "popup",
}

function MultiSelectCellEditor({
  cell,
  value,
  startKey,
  active: editing,
  onValueChange,
}: AnyEditorProps) {
  const id = useId()
  const hint = useId()
  const locale = cell.table.getLocale()
  const text = cell.table.getText()
  const choices = columnChoices(cell)
  const find = useTypeahead(choices, locale)
  const [selected, setSelected] = useState(() => toArray(value))
  const [active, setActive] = useState(() => {
    const start = findStartKey(choices, startKey, locale)
    if (start >= 0) return start
    return Math.max(
      0,
      choices.findIndex((choice) =>
        toArray(value).some((item) => sameValue(item, choice.value))
      )
    )
  })
  const isSelected = (option: unknown) =>
    selected.some((item) => sameValue(item, option))

  const toggle = (index: number) => {
    const choice = choices[index]
    if (!choice) return
    setActive(index)
    const ticked = !isSelected(choice.value)
    // keep the options' order
    const next = choices
      .filter((option) =>
        option === choice ? ticked : isSelected(option.value)
      )
      .map((option) => option.value)
    setSelected(next)
    onValueChange(keepIfSame(value, next))
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = step(event.key, active, choices.length)
    if (target !== undefined) {
      event.preventDefault()
      setActive(target)
    } else if (event.key === " ") {
      event.preventDefault()
      toggle(active)
    } else if (isPrintable(event)) {
      const found = find(event.key, active)
      if (found >= 0) setActive(found)
    }
  }

  return (
    <>
      <OptionList
        id={id}
        label={text.editOptions}
        choices={choices}
        active={active}
        multiple
        focusable
        autoFocus={editing}
        describedBy={hint}
        isSelected={isSelected}
        onKeyDown={onKeyDown}
        onActiveChange={setActive}
        onPick={toggle}
      />
      <span id={hint} className="text-xs text-muted-foreground">
        {text.editMultiSelectHint}
      </span>
    </>
  )
}

/** Ticks any number of values from the column's `editorOptions`; saves them as an array. */
export const multiSelectCellEditor: BuiltInCellEditor = {
  component: MultiSelectCellEditor,
  placement: "popup",
}

export interface AsyncPickerLoadContext<
  TData extends RowData = RowData,
  TValue extends CellData = CellData,
> {
  /** Aborted when the user types again or the editor closes. */
  signal: AbortSignal
  cell: Cell<TableFeatures, TData, TValue>
}

export interface AsyncPickerCellEditorOptions<
  TData extends RowData = RowData,
  TValue extends CellData = CellData,
> {
  /** Loads the options for what the user typed. */
  loadOptions: (
    query: string,
    context: AsyncPickerLoadContext<TData, TValue>
  ) => Promise<readonly CellEditorOption[]>
  /** Milliseconds to wait after the last key before loading; 250 when omitted. */
  delay?: number
}

/** A search-as-you-type picker that loads its options, e.g. from a server. */
export function createAsyncPickerCellEditor<
  TData extends RowData = RowData,
  TValue extends CellData = CellData,
>({
  loadOptions,
  delay = 250,
}: AsyncPickerCellEditorOptions<TData, TValue>): GridCellEditor<TData, TValue> {
  function AsyncPickerCellEditor({
    cell,
    value,
    startKey,
    active: editing,
    label,
    onValueChange,
    save,
  }: AnyEditorProps) {
    const id = useId()
    const text = cell.table.getText()
    const [query, setQuery] = useState(startKey ?? "")
    const [choices, setChoices] = useState<Choice[]>([])
    const [loading, setLoading] = useState(true)
    const [active, setActive] = useState(-1)

    useEffect(() => {
      const controller = new AbortController()
      const timer = setTimeout(() => {
        loadOptions(query, {
          signal: controller.signal,
          cell: cell as unknown as Cell<TableFeatures, TData, TValue>,
        }).then(
          (options) => {
            // a response to earlier input is dropped
            if (controller.signal.aborted) return
            const next = options.map(toChoice)
            setChoices(next)
            setActive(next.length ? 0 : -1)
            setLoading(false)
          },
          () => {
            if (controller.signal.aborted) return
            setChoices([])
            setActive(-1)
            setLoading(false)
          }
        )
      }, delay)
      return () => {
        clearTimeout(timer)
        controller.abort()
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps -- load again only when the query changes
    }, [query])

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      const target =
        event.key === "Home" || event.key === "End"
          ? undefined
          : step(event.key, active, choices.length)
      if (target !== undefined && choices.length) {
        event.preventDefault()
        setActive(target)
      } else if (event.key === "Enter" && choices[active] && !loading) {
        // the wrapper then saves the picked value
        onValueChange(choices[active].value)
      }
    }

    const status = loading
      ? text.editLoadingOptions
      : choices.length
        ? ""
        : text.editNoOptions

    return (
      <>
        <input
          ref={editing ? focusAtEnd : undefined}
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded
          aria-controls={id}
          aria-autocomplete="list"
          aria-activedescendant={
            choices[active] && !loading ? `${id}-${active}` : undefined
          }
          aria-busy={loading || undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={
            value === null || value === undefined ? undefined : String(value)
          }
          value={query}
          data-slot="data-grid-cell-editor-input"
          className={fieldClass}
          onChange={(event) => {
            setQuery(event.target.value)
            setLoading(true)
          }}
          onKeyDown={onKeyDown}
        />
        <OptionList
          id={id}
          label={text.editOptions}
          choices={loading ? [] : choices}
          active={active}
          isSelected={(option) => sameValue(option, value)}
          onActiveChange={setActive}
          onPick={(index) => save({ value: choices[index]!.value })}
        />
        <span
          aria-live="polite"
          data-slot="data-grid-cell-editor-status"
          className="px-2 text-xs text-muted-foreground empty:hidden"
        >
          {status}
        </span>
      </>
    )
  }
  return {
    component: AsyncPickerCellEditor,
    placement: "popup",
  } as unknown as GridCellEditor<TData, TValue>
}

function TagsCellEditor({
  cell,
  value,
  startKey,
  active: editing,
  label,
  onValueChange,
}: AnyEditorProps) {
  const hint = useId()
  const text = cell.table.getText()
  const rtl = cell.table.getDirection() === "rtl"
  const [tags, setTags] = useState(() => toArray(value).map(String))
  const [input, setInput] = useState(startKey ?? "")
  const field = useRef<HTMLInputElement>(null)
  const chips = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (editing) focusAtEnd(field.current)
  }, [editing])

  // Text not yet added still counts, so leaving the editor keeps it.
  const report = (nextTags: string[], pending: string) => {
    const typed = pending.trim()
    const next =
      typed && !nextTags.includes(typed) ? [...nextTags, typed] : nextTags
    onValueChange(keepIfSame(value, next))
  }
  useEffect(() => {
    if (startKey !== undefined) report(tags, startKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- report the starting key once
  }, [])

  const update = (nextTags: string[], pending: string) => {
    setTags(nextTags)
    setInput(pending)
    report(nextTags, pending)
  }

  const add = () => {
    const typed = input.trim()
    if (!typed) return false
    update(tags.includes(typed) ? tags : [...tags, typed], "")
    return true
  }

  const focusChip = (index: number) => {
    if (index >= tags.length || index < 0) {
      field.current?.focus({ preventScroll: true })
      return
    }
    chips.current
      ?.querySelectorAll<HTMLElement>("button")
      [index]?.focus({ preventScroll: true })
  }

  const remove = (index: number) => {
    // focus the next chip, else the input, before this one unmounts
    focusChip(index + 1)
    update(
      tags.filter((_, at) => at !== index),
      input
    )
  }

  const back = rtl ? "ArrowRight" : "ArrowLeft"
  const forward = rtl ? "ArrowLeft" : "ArrowRight"

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const atStart =
      event.currentTarget.selectionStart === 0 &&
      event.currentTarget.selectionEnd === 0
    if ((event.key === "Enter" || event.key === ",") && !event.altKey) {
      // Enter on an empty input saves through the wrapper
      if (add() || event.key === ",") event.preventDefault()
    } else if (event.key === "Backspace" && atStart && tags.length) {
      event.preventDefault()
      update(tags.slice(0, -1), input)
    } else if (event.key === back && atStart && tags.length) {
      event.preventDefault()
      focusChip(tags.length - 1)
    }
  }

  const onChipKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.key === back) {
      event.preventDefault()
      focusChip(Math.max(0, index - 1))
    } else if (event.key === forward) {
      event.preventDefault()
      focusChip(index + 1)
    } else if (
      event.key === "Backspace" ||
      event.key === "Delete" ||
      event.key === "Enter" ||
      event.key === " "
    ) {
      event.preventDefault()
      remove(index)
    }
  }

  return (
    <>
      <div
        ref={chips}
        className="flex max-w-80 flex-wrap items-center gap-1 rounded-md border border-border bg-background p-1"
      >
        {tags.map((tag, index) => (
          <span
            key={tag}
            data-slot="data-grid-cell-editor-tag"
            className="inline-flex items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs"
          >
            {tag}
            <button
              type="button"
              tabIndex={-1}
              aria-label={text.editRemoveTag({ tag })}
              className="rounded-sm outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring/60"
              onKeyDown={(event) => onChipKeyDown(event, index)}
              onClick={() => remove(index)}
            >
              <XIcon aria-hidden="true" className="size-3" />
            </button>
          </span>
        ))}
        <input
          ref={field}
          type="text"
          aria-label={label}
          aria-describedby={hint}
          autoComplete="off"
          value={input}
          data-slot="data-grid-cell-editor-input"
          className="h-6 min-w-20 flex-1 bg-transparent px-1 text-foreground outline-none"
          onChange={(event) => update(tags, event.target.value)}
          onKeyDown={onInputKeyDown}
        />
      </div>
      <span id={hint} className="text-xs text-muted-foreground">
        {text.editTagsHint}
      </span>
    </>
  )
}

/** Free-text tags saved as an array of strings: Enter adds one, Backspace removes one. */
export const tagsCellEditor: BuiltInCellEditor = {
  component: TagsCellEditor,
  placement: "popup",
}
