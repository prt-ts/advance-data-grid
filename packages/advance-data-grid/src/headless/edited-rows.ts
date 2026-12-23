import type { RowData } from "@tanstack/react-table"

import type { EditDraftState } from "@/headless/edit-draft-feature"
import { sameValue } from "@/headless/same-value"

interface AccessorDef {
  id?: string
  accessorKey?: unknown
  accessorFn?: (row: never, index: number) => unknown
  columns?: AccessorDef[]
}

type Accessor = (row: unknown, index: number) => unknown

function findAccessor(
  columns: readonly AccessorDef[],
  columnId: string
): Accessor | undefined {
  for (const def of columns) {
    const key =
      def.accessorKey === undefined ? undefined : String(def.accessorKey)
    if ((def.id ?? key?.replaceAll(".", "_")) === columnId) {
      if (def.accessorFn) return def.accessorFn as Accessor
      if (key) {
        return (row: unknown) =>
          key
            .split(".")
            .reduce<unknown>(
              (value, part) => (value as Record<string, unknown>)?.[part],
              row
            )
      }
    }
    const found = def.columns && findAccessor(def.columns, columnId)
    if (found) return found
  }
  return undefined
}

/** Keeps the saved edits of cells whose value the host's new `data` left unchanged. */
export function rebaseSavedEdits<TData extends RowData>(
  saved: EditDraftState["saved"],
  previous: ReadonlyArray<TData>,
  next: ReadonlyArray<TData>,
  columns: readonly unknown[],
  getRowId: (row: TData, index: number) => string = (_, index) => String(index)
): EditDraftState["saved"] {
  const indexed = (rows: ReadonlyArray<TData>) =>
    new Map(rows.map((row, index) => [getRowId(row, index), { row, index }]))
  const before = indexed(previous)
  const after = indexed(next)
  const result: EditDraftState["saved"] = {}
  let changed = false
  for (const [rowId, values] of Object.entries(saved)) {
    const kept: Record<string, unknown> = {}
    for (const [columnId, value] of Object.entries(values)) {
      const read =
        findAccessor(columns as AccessorDef[], columnId) ??
        ((row: unknown) => (row as Record<string, unknown>)[columnId])
      const old = before.get(rowId)
      const now = after.get(rowId)
      if (
        old &&
        now &&
        sameValue(read(old.row, old.index), read(now.row, now.index))
      ) {
        kept[columnId] = value
      } else changed = true
    }
    if (Object.keys(kept).length) result[rowId] = kept
  }
  return changed ? result : saved
}

const editedValues = Symbol("editedValues")

/** The values `withEditedValues` put over a row, by column id. */
export const editedValuesOf = (row: unknown) =>
  (row as { [editedValues]?: Record<string, unknown> } | undefined)?.[
    editedValues
  ]

/** A copy of the row with edited values over it, by column id; any accessor reads them through `row.getValue`. */
export function withEditedValues<TData>(
  row: TData,
  values: Record<string, unknown>,
  isField: (columnId: string) => boolean = (columnId) =>
    Object.hasOwn(row as object, columnId)
): TData {
  const next = { ...(row as Record<string, unknown>) }
  // plain `accessorKey` columns also see the value on `row.original`
  for (const [columnId, value] of Object.entries(values)) {
    if (isField(columnId)) next[columnId] = value
  }
  Object.defineProperty(next, editedValues, {
    value: { ...editedValuesOf(row), ...values },
  })
  return next as TData
}

/** Writes the saved values and the Draft over `data`; any accessor reads them through `row.getValue`. */
export function applyEditDraftToRows<TData extends RowData>(
  rows: ReadonlyArray<TData>,
  draft: EditDraftState,
  getRowId: (row: TData, index: number) => string = (_, index) => String(index)
): ReadonlyArray<TData> {
  const { cells, saved } = draft
  if (!Object.keys(cells).length && !Object.keys(saved).length) return rows
  return rows.map((row, index) => {
    const id = getRowId(row, index)
    const values: Record<string, unknown> = { ...saved[id] }
    for (const change of Object.values(cells[id] ?? {})) {
      values[change.columnId] = change.newValue
    }
    return Object.keys(values).length ? withEditedValues(row, values) : row
  })
}
