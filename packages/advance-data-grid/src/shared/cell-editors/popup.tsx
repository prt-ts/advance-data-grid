"use client"

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react"

import {
  formatEditDate,
  formatEditDateTime,
  formatEditTime,
  isDateOnly,
  parseLocaleDate,
  parseLocaleDateTime,
  readDate,
  readLocaleTime,
  timeOfDayToText,
  toTimeOfDay,
  type TimeOfDay,
} from "@/headless/locale-dates"
import {
  editorPlaceholder,
  focusAtEnd,
  type AnyEditorProps,
  type CellEditorParts,
} from "@/shared/cell-editors/parts"
import type { BuiltInCellEditor } from "@/shared/resolve-cell-editor"

const wallClockInUtc = (date: Date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60_000)

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

function addMonths(date: Date, months: number) {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1)
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0)
  target.setDate(Math.min(date.getDate(), last.getDate()))
  return target
}

const sameDay = (a: Date | null, b: Date) => !!a && dayKey(a) === dayKey(b)

const intlCache = new Map<string, Intl.DateTimeFormat>()
function intl(locale: string | undefined, options: Intl.DateTimeFormatOptions) {
  const key = `${locale ?? ""}|${JSON.stringify(options)}`
  let format = intlCache.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat(locale, options)
    intlCache.set(key, format)
  }
  return format
}

// 0 = Sunday, as Date#getDay.
function firstDayOfWeek(locale: string | undefined) {
  const resolved = new Intl.Locale(intl(locale, {}).resolvedOptions().locale)
  const info =
    (
      resolved as Intl.Locale & {
        getWeekInfo?: () => { firstDay: number }
        weekInfo?: { firstDay: number }
      }
    ).getWeekInfo?.() ??
    (resolved as { weekInfo?: { firstDay: number } }).weekInfo
  return (info?.firstDay ?? 7) % 7
}

interface CalendarProps {
  locale: string | undefined
  rtl: boolean
  selected: Date | null
  active: Date
  labels: { previous: string; next: string }
  onActiveChange: (day: Date) => void
  /** Enter or Space on a day, or a click (`click` true). */
  onPick: (day: Date, click: boolean) => void
}

type DateMode = "date" | "datetime"

const dateModes = {
  date: { format: formatEditDate, parse: parseLocaleDate },
  datetime: { format: formatEditDateTime, parse: parseLocaleDateTime },
}

const timeSlots: TimeOfDay[] = Array.from({ length: 48 }, (_, slot) => ({
  hours: Math.floor(slot / 2),
  minutes: (slot % 2) * 30,
  seconds: 0,
}))

// Enter presses the button instead of saving
const keepButtonKeys = (event: KeyboardEvent) => {
  if (event.key === "Enter") event.stopPropagation()
}

const minutesOf = (time: TimeOfDay) => time.hours * 60 + time.minutes

/** The long-text, date and time Cell Editors, which open in a popup. */
export function createPopupCellEditors({
  useClasses,
  PreviousMonth,
  NextMonth,
  icons,
}: Pick<
  CellEditorParts,
  "useClasses" | "PreviousMonth" | "NextMonth" | "icons"
>) {
  function LongTextCellEditor({
    cell,
    value,
    startKey,
    active: editing,
    label,
    onValueChange,
  }: AnyEditorProps) {
    const classes = useClasses()
    const hint = useId()
    const [text, setText] = useState(() =>
      startKey !== undefined
        ? startKey
        : value === null || value === undefined
          ? ""
          : String(value)
    )
    useEffect(() => {
      if (startKey !== undefined) onValueChange(startKey)
      // eslint-disable-next-line react-hooks/exhaustive-deps -- report the starting key once
    }, [])

    const change = (next: string) => {
      setText(next)
      onValueChange(next)
    }

    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
      // Alt+Enter adds a line, like Excel; Enter still saves.
      if (event.key !== "Enter" || !event.altKey) return
      event.preventDefault()
      const field = event.currentTarget
      field.setRangeText("\n", field.selectionStart, field.selectionEnd, "end")
      change(field.value)
    }

    return (
      <>
        <textarea
          ref={editing ? focusAtEnd : undefined}
          aria-label={label}
          aria-describedby={hint}
          rows={4}
          placeholder={editorPlaceholder(cell)}
          spellCheck
          value={text}
          data-slot="data-grid-cell-editor-textarea"
          className={classes.textarea}
          onChange={(event) => change(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <span id={hint} className={classes.hint}>
          {cell.table.getText().editNewLineHint}
        </span>
      </>
    )
  }

  /** Multi-line text in a popup; Alt+Enter adds a line. */
  const longTextCellEditor: BuiltInCellEditor = {
    component: LongTextCellEditor,
    icon: icons.longText,
    placement: "popup",
  }

  function Calendar({
    locale,
    rtl,
    selected,
    active,
    labels,
    onActiveChange,
    onPick,
  }: CalendarProps) {
    const classes = useClasses()
    const heading = useId()
    const table = useRef<HTMLTableElement>(null)
    const focusRequest = useRef(false)
    const firstDay = firstDayOfWeek(locale)
    const monthStart = new Date(active.getFullYear(), active.getMonth(), 1)
    const gridStart = addDays(
      monthStart,
      -((monthStart.getDay() - firstDay + 7) % 7)
    )
    const weeks = Array.from({ length: 6 }, (_, week) =>
      Array.from({ length: 7 }, (_, day) => addDays(gridStart, week * 7 + day))
    )
    const weekday = intl(locale, { weekday: "short" })
    const weekdayLong = intl(locale, { weekday: "long" })
    const dayLabel = intl(locale, { dateStyle: "full" })
    const dayNumber = intl(locale, { day: "numeric" })

    useLayoutEffect(() => {
      if (!focusRequest.current) return
      focusRequest.current = false
      table.current
        ?.querySelector<HTMLButtonElement>(`[data-date="${dayKey(active)}"]`)
        ?.focus({ preventScroll: true })
    })

    const move = (day: Date) => {
      focusRequest.current = true
      onActiveChange(day)
    }

    // a key press keeps focus on the button, to press it again
    const changeMonth = (event: MouseEvent, months: number) => {
      const month = addMonths(active, months)
      if (event.detail === 0) onActiveChange(month)
      else move(month)
    }

    const onKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
      const forward = rtl ? -1 : 1
      const weekStart = addDays(active, -((active.getDay() - firstDay + 7) % 7))
      const next: Record<string, () => Date> = {
        ArrowLeft: () => addDays(active, -forward),
        ArrowRight: () => addDays(active, forward),
        ArrowUp: () => addDays(active, -7),
        ArrowDown: () => addDays(active, 7),
        Home: () => weekStart,
        End: () => addDays(weekStart, 6),
        PageUp: () => addMonths(active, event.shiftKey ? -12 : -1),
        PageDown: () => addMonths(active, event.shiftKey ? 12 : 1),
      }
      if (event.key === "Enter" || event.key === " ") {
        // Enter then saves through the editor wrapper, like any editor
        if (event.key === " ") event.preventDefault()
        onPick(active, false)
        return
      }
      const target = next[event.key]
      if (!target) return
      event.preventDefault()
      move(target())
    }

    return (
      <div data-slot="data-grid-calendar" className={classes.calendar}>
        <div className={classes.calendarHeader}>
          <button
            type="button"
            aria-label={labels.previous}
            className={classes.monthButton}
            onKeyDown={keepButtonKeys}
            onClick={(event) => changeMonth(event, -1)}
          >
            <PreviousMonth rtl={rtl} />
          </button>
          <span id={heading} aria-live="polite" className={classes.monthName}>
            {intl(locale, { month: "long", year: "numeric" }).format(active)}
          </span>
          <button
            type="button"
            aria-label={labels.next}
            className={classes.monthButton}
            onKeyDown={keepButtonKeys}
            onClick={(event) => changeMonth(event, 1)}
          >
            <NextMonth rtl={rtl} />
          </button>
        </div>
        <table
          ref={table}
          role="grid"
          aria-labelledby={heading}
          className={classes.calendarTable}
          onKeyDown={onKeyDown}
        >
          <thead>
            <tr>
              {weeks[0]!.map((day) => (
                <th
                  key={day.getDay()}
                  scope="col"
                  abbr={weekdayLong.format(day)}
                  className={classes.weekday}
                >
                  {weekday.format(day)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={dayKey(week[0]!)}>
                {week.map((day) => {
                  const isSelected = sameDay(selected, day)
                  const outside = day.getMonth() !== active.getMonth()
                  return (
                    <td
                      key={dayKey(day)}
                      role="gridcell"
                      aria-selected={isSelected}
                      className={classes.day}
                    >
                      <button
                        type="button"
                        tabIndex={sameDay(active, day) ? 0 : -1}
                        aria-label={dayLabel.format(day)}
                        data-date={dayKey(day)}
                        data-selected={isSelected || undefined}
                        data-outside={outside || undefined}
                        className={classes.dayButton}
                        onClick={(event) => {
                          if (event.detail === 0) return
                          onActiveChange(day)
                          onPick(day, true)
                        }}
                      >
                        {dayNumber.format(day)}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  function createDateEditor(mode: DateMode): BuiltInCellEditor {
    const { format, parse } = dateModes[mode]
    function DateCellEditor({
      cell,
      value,
      startKey,
      active: editing,
      label,
      onValueChange,
      save,
    }: AnyEditorProps) {
      const classes = useClasses()
      const locale = cell.table.getLocale()
      const text = cell.table.getText()
      const initial = readDate(value)
      const [input, setInput] = useState(() =>
        startKey !== undefined
          ? startKey
          : initial
            ? format(initial, locale)
            : ""
      )
      const [selected, setSelected] = useState(() =>
        startKey !== undefined ? (parse(startKey, locale) ?? null) : initial
      )
      const [active, setActive] = useState(() => selected ?? new Date())
      const parsed = parse(input, locale)
      const invalid = parsed === undefined

      // a day without a time, shown in UTC, stays that day in UTC
      const inUtc =
        isDateOnly(value) &&
        cell.column.columnDef.formatOptions?.timeZone === "UTC"
      const toSaved = (date: Date | null) =>
        date && inUtc ? wallClockInUtc(date) : date

      // A picked day keeps the time of day it had.
      const withTime = (day: Date) => {
        const from = selected ?? initial
        const next = new Date(day)
        if (from) {
          next.setHours(
            from.getHours(),
            from.getMinutes(),
            from.getSeconds(),
            from.getMilliseconds()
          )
        }
        return next
      }

      const report = (next: string) => {
        const date = parse(next, locale)
        if (date === undefined) return
        onValueChange(toSaved(date))
        setSelected(date)
        if (date) setActive(date)
      }
      useEffect(() => {
        const date =
          startKey === undefined ? undefined : parse(startKey, locale)
        if (date !== undefined) onValueChange(toSaved(date))
        // eslint-disable-next-line react-hooks/exhaustive-deps -- report the starting key once
      }, [])

      const pick = (day: Date) => {
        const date = withTime(day)
        setSelected(date)
        setInput(format(date, locale))
        const saved = toSaved(date)
        onValueChange(saved)
        return saved
      }

      return (
        <>
          <input
            ref={editing ? focusAtEnd : undefined}
            type="text"
            aria-label={label}
            aria-invalid={invalid || undefined}
            autoComplete="off"
            spellCheck={false}
            placeholder={editorPlaceholder(cell)}
            value={input}
            data-slot="data-grid-cell-editor-input"
            className={classes.field}
            onChange={(event) => {
              setInput(event.target.value)
              report(event.target.value)
            }}
            onKeyDown={(event) => {
              if (invalid && event.key === "Enter") {
                event.preventDefault()
              } else if (event.key === "ArrowDown" && !event.altKey) {
                event.preventDefault()
                event.currentTarget.parentElement
                  ?.querySelector<HTMLElement>('[data-date][tabindex="0"]')
                  ?.focus({ preventScroll: true })
              }
            }}
          />
          <Calendar
            locale={locale}
            rtl={cell.table.getDirection() === "rtl"}
            selected={selected}
            active={active}
            labels={{
              previous: text.editPreviousMonth,
              next: text.editNextMonth,
            }}
            onActiveChange={setActive}
            onPick={(day, click) => {
              const date = pick(day)
              // a click on a day finishes a date; a date-time still needs its time
              if (mode === "date" && click) save({ value: date })
            }}
          />
        </>
      )
    }
    return {
      component: DateCellEditor,
      placement: "popup",
      icon: icons.date,
    }
  }

  /** Date typed in the user's locale or picked from a calendar. */
  const dateCellEditor: BuiltInCellEditor = createDateEditor("date")

  /** Date and time typed in the user's locale; the calendar picks the day. */
  const dateTimeCellEditor: BuiltInCellEditor = createDateEditor("datetime")

  function TimeCellEditor({
    cell,
    value,
    startKey,
    active: editing,
    label,
    onValueChange,
    save,
  }: AnyEditorProps) {
    const classes = useClasses()
    const locale = cell.table.getLocale()
    const listLabel = cell.table.getText().editTimeOptions
    const initial = toTimeOfDay(value) ?? null
    const [input, setInput] = useState(() =>
      startKey !== undefined
        ? startKey
        : initial
          ? formatEditTime(initial, locale)
          : ""
    )
    const [time, setTime] = useState(() =>
      startKey !== undefined
        ? (readLocaleTime(startKey, locale) ?? null)
        : initial
    )
    const list = useRef<HTMLDivElement>(null)
    const parsed = readLocaleTime(input, locale)
    const invalid = parsed === undefined
    const nearest = (from: TimeOfDay | null) =>
      from ? Math.min(47, Math.round(minutesOf(from) / 30)) : 18

    // A Date keeps its day; anything else becomes "HH:mm" text.
    const toValue = (next: TimeOfDay | null) => {
      if (!next) return null
      if (value instanceof Date) {
        const date = new Date(value)
        date.setHours(next.hours, next.minutes, next.seconds, 0)
        return date
      }
      return timeOfDayToText(next)
    }

    const report = (text: string) => {
      const next = readLocaleTime(text, locale)
      if (next === undefined) return
      setTime(next)
      onValueChange(toValue(next))
    }
    useEffect(() => {
      const next =
        startKey === undefined ? undefined : readLocaleTime(startKey, locale)
      if (next !== undefined) onValueChange(toValue(next))
      // eslint-disable-next-line react-hooks/exhaustive-deps -- report the starting key once
    }, [])

    const choose = (slot: TimeOfDay) => {
      setTime(slot)
      setInput(formatEditTime(slot, locale))
      const next = toValue(slot)
      onValueChange(next)
      return next
    }

    const focusSlot = (index: number) => {
      const options =
        list.current?.querySelectorAll<HTMLElement>('[role="option"]')
      const option = options?.[Math.max(0, Math.min(47, index))]
      option?.focus({ preventScroll: true })
      option?.scrollIntoView({ block: "nearest" })
    }

    useLayoutEffect(() => {
      list.current
        ?.querySelectorAll<HTMLElement>('[role="option"]')
        [nearest(initial)]?.scrollIntoView({ block: "center" })
      // eslint-disable-next-line react-hooks/exhaustive-deps -- scroll to the start time once
    }, [])

    const selectedIndex = time
      ? timeSlots.findIndex((slot) => minutesOf(slot) === minutesOf(time))
      : -1

    const onListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      const index = Number(
        (event.target as HTMLElement).getAttribute("data-index") ?? -1
      )
      const step: Record<string, number> = {
        ArrowDown: index + 1,
        ArrowUp: index - 1,
        Home: 0,
        End: 47,
        PageDown: index + 8,
        PageUp: index - 8,
      }
      const target = step[event.key]
      if (target === undefined) return
      event.preventDefault()
      const clamped = Math.max(0, Math.min(47, target))
      choose(timeSlots[clamped]!)
      focusSlot(clamped)
    }

    return (
      <>
        <input
          ref={editing ? focusAtEnd : undefined}
          type="text"
          aria-label={label}
          aria-invalid={invalid || undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={editorPlaceholder(cell)}
          value={input}
          data-slot="data-grid-cell-editor-input"
          className={classes.field}
          onChange={(event) => {
            setInput(event.target.value)
            report(event.target.value)
          }}
          onKeyDown={(event) => {
            if (invalid && event.key === "Enter") {
              event.preventDefault()
            } else if (event.key === "ArrowDown" && !event.altKey) {
              event.preventDefault()
              focusSlot(selectedIndex >= 0 ? selectedIndex : nearest(time))
            }
          }}
        />
        <div
          ref={list}
          role="listbox"
          aria-label={listLabel}
          data-slot="data-grid-time-options"
          className={classes.timeList}
          onKeyDown={onListKeyDown}
        >
          {timeSlots.map((slot, index) => (
            <div
              key={index}
              role="option"
              tabIndex={-1}
              data-index={index}
              aria-selected={index === selectedIndex}
              className={classes.timeOption}
              onClick={() => save({ value: choose(slot) })}
            >
              {formatEditTime(slot, locale)}
            </div>
          ))}
        </div>
      </>
    )
  }

  /** Time of day typed in the user's locale or picked from half-hour slots. */
  const timeCellEditor: BuiltInCellEditor = {
    component: TimeCellEditor,
    icon: icons.time,
    placement: "popup",
  }

  return {
    longTextCellEditor,
    dateCellEditor,
    dateTimeCellEditor,
    timeCellEditor,
  }
}
