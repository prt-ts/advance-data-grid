import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react"

import { isNested, type WranglerTable } from "@/shared/wrangler/table"
import {
  useDataWrangler,
  type WranglerSheet,
} from "@/shared/wrangler/use-data-wrangler"
import {
  textFields,
  useWranglerLayout,
} from "@/shared/wrangler/use-wrangler-workspace"
import {
  formatNumber,
  useWrangler,
  type WranglerContextValue,
} from "@/shared/wrangler/wrangler-context"
import type { WranglerText } from "@/shared/wrangler/wrangler-text"

/** How much an object or a list holds, e.g. `2 items`. */
export function nestedSize(
  value: object,
  text: WranglerText,
  locale: string | undefined
) {
  const list = Array.isArray(value)
  const count = list ? value.length : Object.keys(value).length
  const size = { count, label: formatNumber(count, locale) }
  return list ? text.nestedItems(size) : text.nestedFields(size)
}

/** The short summary a nested cell shows: `[2 items]` or `{3 fields}`. */
export const nestedSummary = (
  value: object,
  text: WranglerText,
  locale: string | undefined
) => {
  const size = nestedSize(value, text, locale)
  return Array.isArray(value) ? `[${size}]` : `{${size}}`
}

/** A cell that holds an object or a list. */
export interface NestedCell {
  value: object
  /** What the breadcrumb calls it. */
  name: string
  /** The nearest such cell above (-1) or below (1) it in the column, among the shown rows. */
  getNeighbour: (step: 1 | -1) => NestedCell | undefined
  /** Makes it the cell that takes focus when the grid does. */
  select: () => void
}

/** Opens a cell's object or list from the level it is on. */
export const NestedContext = createContext<((cell: NestedCell) => void) | null>(
  null
)

/** A nested cell's button. It is opened from its cell with Enter, so it is no Tab stop. */
export function useNestedButton(cell: NestedCell) {
  const { text, locale } = useWrangler()
  const open = useContext(NestedContext)
  const { value, name } = cell
  return {
    summary: nestedSummary(value, text, locale),
    buttonProps: {
      type: "button" as const,
      tabIndex: -1,
      "data-wrangler-open": "",
      "aria-label": text.openNested({
        name,
        content: nestedSize(value, text, locale),
      }),
      onClick: () => open?.(cell),
    },
  }
}

/** Enter on a nested cell opens it; goes on the wrangler's outermost element, before the grid's keys. */
export function openNestedOnEnter(event: KeyboardEvent<HTMLElement>) {
  if (
    event.key !== "Enter" ||
    event.shiftKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey
  ) {
    return
  }
  const target = event.target as HTMLElement
  const button = target.matches("[data-wrangler-open]")
    ? target
    : target.getAttribute("role") === "gridcell"
      ? target.querySelector<HTMLElement>("[data-wrangler-open]")
      : null
  if (!button) return
  event.preventDefault()
  event.stopPropagation()
  button.click()
}

const holdsRecords = (value: object): value is object[] =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((item) => isNested(item) && !Array.isArray(item))

/** An object or a list as rows: one per item of a list, or per field of an object. */
export function nestedRows(
  value: object,
  { nestedField: field, nestedValue }: WranglerText
): Pick<WranglerSheet, "data" | "columns"> {
  if (holdsRecords(value)) return { data: value }
  if (Array.isArray(value)) {
    return {
      data: value.map((item) => ({ [nestedValue]: item })),
      columns: [{ name: nestedValue }],
    }
  }
  return {
    data: Object.entries(value).map(([name, item]) => ({
      [field]: name,
      [nestedValue]: item,
    })),
    columns: [{ name: field, type: "text" }, { name: nestedValue }],
  }
}

/** The state of one opened level: the same workspace, only for viewing, in the layout of the one it came from. */
export function useNestedWorkspace(
  { value, name }: NestedCell,
  root: WranglerContextValue
): WranglerContextValue {
  const { text, locale } = root
  const rows = useMemo(() => nestedRows(value, text), [value, text])
  const wrangler = useDataWrangler(rows)
  const layout = useWranglerLayout(wrangler, root.layout.parts, root.layout.set)
  const nameCell = useMemo(() => {
    if (!Array.isArray(value)) {
      const fields = Object.keys(value)
      return (_: string, row: number) => fields[row]!
    }
    const records = holdsRecords(value)
    return (column: string, row: number) => {
      const item = formatNumber(row + 1, locale)
      return records
        ? text.nestedItemField({ column, item })
        : text.nestedItem({ item })
    }
  }, [value, text, locale])
  return {
    ...root,
    wrangler,
    layout,
    nameCell,
    nestedValue: value,
    sheetName: name,
    readOnly: true,
    enableCellEditing: false,
    look: {},
  }
}

const noLevels: readonly NestedCell[] = []

/** Which nested values are open, each inside the one before; the first is a cell of the viewed table. */
export function useWranglerNested({
  wrangler,
  text,
  readOnly,
}: WranglerContextValue) {
  const table = wrangler.viewedTable
  const [state, setState] = useState<{
    table: WranglerTable
    levels: readonly NestedCell[]
  }>()
  // another table has other cells
  const levels = state?.table === table ? state.levels : noLevels
  const setLevels = (next: readonly NestedCell[]) =>
    setState({ table, levels: next })
  const containerRef = useRef<HTMLDivElement>(null)
  const returnTo = useRef<NestedCell | undefined>(undefined)
  const depth = levels.length
  const shown = useRef(depth)
  useEffect(() => {
    if (depth === shown.current) return
    const deeper = depth > shown.current
    shown.current = depth
    const cell = returnTo.current
    returnTo.current = undefined
    if (!deeper && !cell) return
    cell?.select()
    // once the grid knows its focused cell
    const timer = setTimeout(() => {
      const level = containerRef.current?.querySelector<HTMLElement>(
        `[data-level="${depth}"]`
      )
      const home = level?.querySelector<HTMLElement>('[role="grid"]') ?? level
      home?.focus()
    })
    return () => clearTimeout(timer)
  }, [depth])

  const goTo = (wanted: number) => {
    returnTo.current = levels[wanted]
    setLevels(levels.slice(0, wanted))
  }
  const last = levels.at(-1)
  const step = (by: 1 | -1) => {
    const cell = last?.getNeighbour(by)
    return cell && (() => setLevels([...levels.slice(0, -1), cell]))
  }
  return {
    levels,
    containerRef,
    /** Opens a cell of the level `from`; 0 is the data itself. */
    openFrom: (from: number) => (cell: NestedCell) =>
      setLevels([...levels.slice(0, from), cell]),
    /** Goes back until this many levels are open. */
    goTo,
    previous: step(-1),
    next: step(1),
    openAsSheet:
      last && !readOnly
        ? () =>
            wrangler.addSheet({
              name: last.name,
              ...nestedRows(last.value, text),
            })
        : undefined,
    /** Escape goes back one level; goes on each opened level. */
    goBackOnEscape: (event: KeyboardEvent<HTMLElement>) => {
      const target = event.target as HTMLElement
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        event.nativeEvent.isComposing ||
        // a popup closes, and a text field keeps its keys
        !event.currentTarget.contains(target) ||
        target.closest(textFields) ||
        target.matches('[aria-haspopup][aria-expanded="true"]')
      ) {
        return
      }
      event.preventDefault()
      goTo(depth - 1)
    },
  }
}

export type WranglerNestedModel = ReturnType<typeof useWranglerNested>
