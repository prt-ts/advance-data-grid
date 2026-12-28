"use client"

import type {
  Cell,
  CellData,
  RowData,
  TableFeatures,
} from "@tanstack/react-table"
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
} from "@/headless/cell-editing-feature"
import { sameValue } from "@/headless/same-value"
import {
  editorPlaceholder,
  focusAtEnd,
  type AnyEditorProps,
  type CellEditorParts,
} from "@/shared/cell-editors/parts"
import type { BuiltInCellEditor } from "@/shared/resolve-cell-editor"

interface Choice {
  value: unknown
  label: string
  /** The last choice, which empties the cell. */
  clear?: boolean
}

const toChoice = (option: CellEditorOption): Choice =>
  typeof option === "object"
    ? { value: option.value, label: option.label ?? String(option.value) }
    : { value: option, label: String(option) }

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

const isBlank = (value: unknown) =>
  value === null ||
  value === undefined ||
  value === "" ||
  (Array.isArray(value) && value.length === 0)

/** The choices, then "Clear selection" unless the column has none or offers its own empty choice. */
const withClear = (cell: AnyEditorProps["cell"], choices: Choice[]) =>
  cell.column.columnDef.editorClearable === false ||
  !choices.length ||
  choices.some((choice) => isBlank(choice.value))
    ? choices
    : [
        ...choices,
        {
          value: null,
          label: cell.table.getText().editClearSelection,
          clear: true,
        },
      ]

const step = (key: string, active: number, count: number) => {
  const last = Math.max(0, count - 1)
  // the options can shrink while the list is open
  const index = Math.min(active, last)
  const moves: Record<string, number> = {
    // the arrows wrap around the ends
    ArrowDown: index >= last ? 0 : index + 1,
    ArrowUp: index <= 0 ? last : index - 1,
    Home: 0,
    End: last,
    PageDown: Math.min(last, index + 8),
    PageUp: Math.max(0, index - 8),
  }
  return moves[key]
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

const columnChoices = (cell: AnyEditorProps["cell"]) =>
  (cell.column.columnDef.editorOptions ?? []).map(toChoice)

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

/** The Cell Editors that pick from options or collect tags. */
export function createChoiceCellEditors({
  useClasses,
  Selected,
  RemoveTag,
  Clear,
  icons,
}: Pick<
  CellEditorParts,
  "useClasses" | "Selected" | "RemoveTag" | "Clear" | "icons"
>) {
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
    const classes = useClasses()
    const list = useRef<HTMLDivElement>(null)
    useLayoutEffect(() => {
      if (focusable && autoFocus) list.current?.focus({ preventScroll: true })
      // eslint-disable-next-line react-hooks/exhaustive-deps -- focus when it becomes active
    }, [autoFocus])
    const clearable = choices.at(-1)?.clear
    useLayoutEffect(() => {
      // Clear selection is always in view
      list.current
        ?.querySelector(`[data-index="${active}"]:not([data-clear])`)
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
        className={classes.optionList}
        style={clearable ? { scrollPaddingBottom: 44 } : undefined}
        onKeyDown={onKeyDown}
      >
        {choices.map((choice, index) => {
          const selected = !choice.clear && isSelected(choice.value)
          return (
            <div
              key={index}
              id={`${id}-${index}`}
              role="option"
              data-index={index}
              data-active={index === active || undefined}
              data-clear={choice.clear}
              aria-selected={selected}
              className={
                choice.clear
                  ? `${classes.option} ${classes.clearOption}`
                  : classes.option
              }
              onPointerMove={() => onActiveChange(index)}
              // keep focus on the list or input
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onPick(index)}
            >
              {choice.clear ? <Clear /> : <Selected visible={selected} />}
              {choice.label}
            </div>
          )
        })}
      </div>
    )
  }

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
    const shown = withClear(cell, choices)
    const find = useTypeahead(choices, locale)
    const [start] = useState(() => findStartKey(choices, startKey, locale))
    const [selected, setSelected] = useState<unknown>(() =>
      start >= 0 ? choices[start]!.value : value
    )
    const [activeIndex, setActive] = useState(() =>
      start >= 0
        ? start
        : Math.max(
            0,
            choices.findIndex((choice) => sameValue(choice.value, value))
          )
    )

    // the options can get fewer while the list is open
    const active = Math.min(activeIndex, Math.max(0, shown.length - 1))

    // clearing an empty cell changes nothing
    const valueOf = (choice: Choice) =>
      choice.clear && isBlank(value) ? value : choice.value

    const select = (index: number) => {
      const choice = shown[index]
      if (!choice) return
      setActive(index)
      setSelected(choice.value)
      onValueChange(valueOf(choice))
    }
    useEffect(() => {
      if (start >= 0) onValueChange(choices[start]!.value)
      // eslint-disable-next-line react-hooks/exhaustive-deps -- report the starting key once
    }, [])

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      const target = step(event.key, active, shown.length)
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
        choices={shown}
        active={active}
        focusable
        autoFocus={editing}
        isSelected={(option) => sameValue(option, selected)}
        onKeyDown={onKeyDown}
        onActiveChange={setActive}
        onPick={(index) => save({ value: valueOf(shown[index]!) })}
      />
    )
  }

  /** Picks one value from the column's `editorOptions`. */
  const selectCellEditor: BuiltInCellEditor = {
    component: SelectCellEditor,
    icon: icons.options,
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
    const classes = useClasses()
    const locale = cell.table.getLocale()
    const text = cell.table.getText()
    const choices = columnChoices(cell)
    const shown = withClear(cell, choices)
    const find = useTypeahead(choices, locale)
    const [selected, setSelected] = useState(() => toArray(value))
    const [activeIndex, setActive] = useState(() => {
      const start = findStartKey(choices, startKey, locale)
      if (start >= 0) return start
      return Math.max(
        0,
        choices.findIndex((choice) =>
          toArray(value).some((item) => sameValue(item, choice.value))
        )
      )
    })
    // the options can get fewer while the list is open
    const active = Math.min(activeIndex, Math.max(0, shown.length - 1))
    const isSelected = (option: unknown) =>
      selected.some((item) => sameValue(item, option))

    const toggle = (index: number) => {
      const choice = shown[index]
      if (!choice) return
      setActive(index)
      if (choice.clear) {
        setSelected([])
        onValueChange(isBlank(value) ? value : [])
        return
      }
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
      const target = step(event.key, active, shown.length)
      if (target !== undefined) {
        event.preventDefault()
        setActive(target)
      } else if (event.key === "Enter" && shown[active]?.clear) {
        // the wrapper then saves it
        toggle(active)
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
          choices={shown}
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
        <span id={hint} className={classes.hint}>
          {text.editMultiSelectHint}
        </span>
      </>
    )
  }

  /** Ticks any number of values from the column's `editorOptions`; saves them as an array. */
  const multiSelectCellEditor: BuiltInCellEditor = {
    component: MultiSelectCellEditor,
    multiple: true,
    icon: icons.options,
    placement: "popup",
  }

  /** A search-as-you-type picker that loads its options, e.g. from a server. */
  function createAsyncPickerCellEditor<
    TData extends RowData = RowData,
    TValue extends CellData = CellData,
  >({
    loadOptions,
    delay = 250,
  }: AsyncPickerCellEditorOptions<TData, TValue>): GridCellEditor<
    TData,
    TValue
  > {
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
      const classes = useClasses()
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
              // nothing to clear in an empty cell
              setChoices(isBlank(value) ? next : withClear(cell, next))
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
              editorPlaceholder(cell) ??
              (isBlank(value) ? undefined : String(value))
            }
            value={query}
            data-slot="data-grid-cell-editor-input"
            className={classes.field}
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
            className={classes.status}
          >
            {status}
          </span>
        </>
      )
    }
    return {
      component: AsyncPickerCellEditor,
      icon: icons.options,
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
    const classes = useClasses()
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
        <div ref={chips} className={classes.tagBox}>
          {tags.map((tag, index) => (
            <span
              key={tag}
              data-slot="data-grid-cell-editor-tag"
              className={classes.tag}
            >
              {tag}
              <button
                type="button"
                tabIndex={-1}
                aria-label={text.editRemoveTag({ tag })}
                className={classes.tagRemove}
                onKeyDown={(event) => onChipKeyDown(event, index)}
                onClick={() => remove(index)}
              >
                <RemoveTag />
              </button>
            </span>
          ))}
          <input
            ref={field}
            type="text"
            aria-label={label}
            aria-describedby={hint}
            autoComplete="off"
            placeholder={tags.length ? undefined : editorPlaceholder(cell)}
            value={input}
            data-slot="data-grid-cell-editor-input"
            className={classes.tagInput}
            onChange={(event) => update(tags, event.target.value)}
            onKeyDown={onInputKeyDown}
          />
        </div>
        <span id={hint} className={classes.hint}>
          {text.editTagsHint}
        </span>
      </>
    )
  }

  /** Free-text tags saved as an array of strings: Enter adds one, Backspace removes one. */
  const tagsCellEditor: BuiltInCellEditor = {
    component: TagsCellEditor,
    multiple: true,
    placement: "popup",
  }

  return {
    selectCellEditor,
    multiSelectCellEditor,
    createAsyncPickerCellEditor,
    tagsCellEditor,
  }
}
