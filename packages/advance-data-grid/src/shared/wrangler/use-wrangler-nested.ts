import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react"

import type { DataGridColumnDef } from "@/headless/features"
import {
  createWranglerTable,
  isNested,
  valueText,
  type WranglerColumn,
  type WranglerTable,
} from "@/shared/wrangler/table"
import type { WranglerCellContent } from "@/shared/wrangler/use-wrangler-grid"
import { formatNumber, useWrangler } from "@/shared/wrangler/wrangler-context"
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

/** Opens an object or a list; `name` is what the breadcrumb calls it. */
export type OpenNested = (
  value: object,
  name: string,
  trigger: HTMLElement
) => void

export const NestedContext = createContext<OpenNested | null>(null)

/** A nested cell's button. It is opened from its cell with Enter, so it is no Tab stop. */
export function useNestedButton({
  value,
  name,
}: {
  value: object
  name: string
}) {
  const { text, locale } = useWrangler()
  const open = useContext(NestedContext)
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
      onClick: ({ currentTarget }: { currentTarget: HTMLElement }) =>
        open?.(value, name, currentTarget),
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

/** An object or a list as a table: a row per item of a list, or per field of an object. */
export function nestedTable(value: object, text: WranglerText): WranglerTable {
  const { nestedField: field, nestedValue } = text
  if (!Array.isArray(value)) {
    return createWranglerTable(
      Object.entries(value).map(([name, item]) => ({
        [field]: name,
        [nestedValue]: item,
      })),
      [{ name: field, type: "text" }, { name: nestedValue }]
    )
  }
  const records =
    value.length > 0 &&
    value.every((item) => isNested(item) && !Array.isArray(item))
  return records
    ? createWranglerTable(value as object[])
    : createWranglerTable(
        value.map((item) => ({ [nestedValue]: item })),
        [{ name: nestedValue }]
      )
}

interface NestedLevel {
  value: object
  name: string
  /** The button that opened it, so focus can come back to its cell. */
  trigger: HTMLElement
}

const noLevels: readonly NestedLevel[] = []

/** Which nested values are open over the viewed table. */
export function useWranglerNested(table: WranglerTable) {
  const [state, setState] = useState<{
    table: WranglerTable
    levels: readonly NestedLevel[]
  }>()
  // another table has other cells
  const levels = state?.table === table ? state.levels : noLevels
  const containerRef = useRef<HTMLDivElement>(null)
  const returnTo = useRef<HTMLElement | undefined>(undefined)
  const depth = levels.length
  const shown = useRef(depth)
  useEffect(() => {
    if (depth === shown.current) return
    if (depth > shown.current) {
      containerRef.current
        ?.querySelector<HTMLElement>(
          `[data-level="${depth}"] [data-slot="data-grid"]`
        )
        ?.focus()
    } else {
      returnTo.current?.closest<HTMLElement>('[role="gridcell"]')?.focus()
    }
    returnTo.current = undefined
    shown.current = depth
  }, [depth])
  const open: OpenNested = (value, name, trigger) =>
    setState({ table, levels: [...levels, { value, name, trigger }] })
  return {
    levels,
    containerRef,
    open,
    /** Goes back until this many levels are open. */
    goTo: (wanted: number) => {
      returnTo.current = levels[wanted]?.trigger
      setState({ table, levels: levels.slice(0, wanted) })
    },
  }
}

export type WranglerNestedModel = ReturnType<typeof useWranglerNested>

interface NestedRow {
  index: number
}

/** The columns and rows of one open level, for a `<DataGrid>`. */
export function useNestedGrid(
  value: object,
  renderCell: (content: WranglerCellContent) => ReactNode
) {
  const { text, locale } = useWrangler()
  return useMemo(() => {
    const table = nestedTable(value, text)
    const rows = table.rowIds.map((index) => ({ index }))
    const childName = (column: WranglerColumn, row: number) => {
      const item = formatNumber(row + 1, locale)
      if (!Array.isArray(value)) {
        return String(table.columns[0]!.values[row])
      }
      return value.every((entry) => isNested(entry) && !Array.isArray(entry))
        ? text.nestedItemField({ column: column.name, item })
        : text.nestedItem({ item })
    }
    const columns = table.columns.map(
      (column): DataGridColumnDef<NestedRow> => {
        const show = (cell: unknown) =>
          cell === null || cell === undefined ? "" : valueText(cell)
        return {
          id: `column:${column.name}`,
          header: column.name,
          // a text column is filtered and copied as text, whatever each value is
          accessorFn: ({ index }) => {
            const cell = column.values[index]
            return column.type === "text" && cell !== null
              ? valueText(cell, true)
              : cell
          },
          dataType: column.type,
          format: show,
          size: 200,
          cell: ({ row }) => {
            const cell = column.values[row.original.index]
            return renderCell(
              isNested(cell)
                ? {
                    kind: "nested",
                    value: cell,
                    name: childName(column, row.original.index),
                    removed: false,
                  }
                : {
                    kind: "value",
                    value: cell === null ? null : valueText(cell),
                    removed: false,
                  }
            )
          },
        }
      }
    )
    return { data: rows, columns }
  }, [value, text, locale, renderCell])
}
