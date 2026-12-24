import {
  type CellData,
  type ColumnPinningState,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import { getColumnDefId, type ColumnDefLike } from "@/headless/column-def-ids"

export interface ColumnDef_FixedColumn {
  /** `"start"` or `"end"` keeps the column pinned at that edge, outside the columns users pin; it can't be moved or unpinned. `"auto"` does so at the start only while other columns are pinned there. */
  fixed?: "start" | "end" | "auto" | false
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    fixedColumnFeature: TableFeature
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    fixedColumnFeature: ColumnDef_FixedColumn
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type FixedColumnDef = ColumnDefLike & ColumnDef_FixedColumn
interface FixedColumns {
  start: string[]
  end: string[]
  auto: string[]
}
interface PinningAtom {
  get: () => ColumnPinningState
  subscribe?: (...args: never[]) => unknown
  /** The state without the fixed columns; a saved layout holds this. */
  source?: PinningAtom
}
interface FixedColumnTable {
  options: {
    columns: readonly FixedColumnDef[]
    defaultColumn?: ColumnDef_FixedColumn
  }
  atoms: { columnPinning?: PinningAtom }
}

function findFixedColumns(
  defs: readonly FixedColumnDef[],
  inherited: ColumnDef_FixedColumn["fixed"],
  found: FixedColumns = { start: [], end: [], auto: [] }
) {
  for (const def of defs) {
    const fixed = def.fixed ?? inherited
    if (def.columns) findFixedColumns(def.columns, fixed, found)
    else if (fixed) {
      const id = getColumnDefId(def)
      if (id !== undefined) found[fixed].push(id)
    }
  }
  return found
}

/** The pinning to draw: fixed columns outermost, then the columns the user pinned. */
function addFixedColumns(
  pinning: ColumnPinningState,
  { start, end, auto }: FixedColumns
): ColumnPinningState {
  if (!start.length && !end.length && !auto.length) return pinning
  const fixed = new Set([...start, ...end])
  const userStart = pinning.start.filter((id) => !fixed.has(id))
  const userEnd = pinning.end.filter((id) => !fixed.has(id))
  const joining =
    start.length || userStart.length
      ? auto.filter((id) => !userEnd.includes(id))
      : []
  return {
    start: [
      ...joining,
      ...start,
      ...userStart.filter((id) => !joining.includes(id)),
    ],
    end: [...userEnd, ...end],
  }
}

interface FixableColumn {
  columnDef: ColumnDef_FixedColumn
  parent?: FixableColumn
}

/** Whether the column, or the Column Group around it, is `fixed`. */
export function isFixedColumn(anyColumn: unknown): boolean {
  let column = anyColumn as FixableColumn | undefined
  while (column && column.columnDef.fixed === undefined) column = column.parent
  return Boolean(column?.columnDef.fixed)
}

export const fixedColumnFeature: TableFeature = {
  // `columnPinning` state keeps only what the user pinned; everything that draws reads this atom
  initTableInstanceData: (anyTable) => {
    const table = anyTable as unknown as FixedColumnTable
    const source = table.atoms.columnPinning
    if (!source) return
    let defs: unknown
    let byDefault: ColumnDef_FixedColumn["fixed"]
    let fixed: FixedColumns
    let from: ColumnPinningState | undefined
    let drawn: ColumnPinningState
    const get = () => {
      const pinning = source.get()
      const { columns, defaultColumn } = table.options
      if (defs !== columns || byDefault !== defaultColumn?.fixed) {
        defs = columns
        byDefault = defaultColumn?.fixed
        fixed = findFixedColumns(columns, byDefault)
        from = undefined
      }
      if (from !== pinning) {
        from = pinning
        const next = addFixedColumns(pinning, fixed)
        // inline column definitions are new each render: keep the same object
        if (!drawn || !samePinning(drawn, next)) drawn = next
      }
      return drawn
    }
    table.atoms.columnPinning = {
      get,
      subscribe: source.subscribe?.bind(source),
      source,
    }
  },
  assignColumnPrototype: (prototype) => {
    const base = prototype as unknown as {
      getCanPin?: (this: FixableColumn) => boolean
      pin?: (this: FixableColumn, position: unknown) => void
    }
    const { getCanPin, pin } = base
    if (!getCanPin || !pin) return
    base.getCanPin = function () {
      return !isFixedColumn(this) && getCanPin.call(this)
    }
    base.pin = function (position) {
      if (!isFixedColumn(this)) pin.call(this, position)
    }
  },
}

const sameIds = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id, index) => id === b[index])
const samePinning = (a: ColumnPinningState, b: ColumnPinningState) =>
  sameIds(a.start, b.start) && sameIds(a.end, b.end)
