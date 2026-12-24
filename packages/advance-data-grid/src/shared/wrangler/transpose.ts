import {
  valueText,
  WranglerError,
  type WranglerColumnInput,
  type WranglerRecord,
  type WranglerTable,
} from "@/shared/wrangler/table"

/** Every row becomes a column, so there can't be too many. */
export const transposeLimit = 1_000

/**
 * Swaps rows and columns, as `data` and `columns` for a new sheet. The first column gives the new
 * columns their names when its values are all there and all different, as ids are.
 */
export function transposeWranglerTable(table: WranglerTable): {
  data: WranglerRecord[]
  columns: WranglerColumnInput[]
} {
  const rows = table.rowIds.length
  if (rows > transposeLimit) {
    throw new WranglerError(
      `Only ${transposeLimit} rows or fewer can be transposed.`
    )
  }
  const [first] = table.columns
  const names = first?.values.map((value) => valueText(value).trim()) ?? []
  const label = first?.name || "column"
  const named =
    table.columns.length > 1 &&
    names.every((name) => name !== "" && name !== label) &&
    new Set(names).size === names.length
  const headers = named ? names : names.map((_, index) => `row ${index + 1}`)
  const nameColumn = named ? label : "column"
  const body = named ? table.columns.slice(1) : table.columns
  return {
    columns: [
      { name: nameColumn, type: "text" },
      ...headers.map((name) => ({ name })),
    ],
    data: body.map((column) =>
      Object.fromEntries([
        [nameColumn, column.name],
        ...headers.map((name, index) => [name, column.values[index]]),
      ])
    ),
  }
}

/** A part of the table: these rows and columns, in the table's order. */
export function selectFromTable(
  table: WranglerTable,
  { rowIds, columns }: { rowIds?: ReadonlySet<number>; columns?: string[] }
): WranglerTable {
  const kept = rowIds
    ? table.rowIds.flatMap((id, index) => (rowIds.has(id) ? [index] : []))
    : undefined
  return {
    ...table,
    rowIds: kept ? kept.map((index) => table.rowIds[index]!) : table.rowIds,
    columns: table.columns
      .filter((column) => !columns || columns.includes(column.name))
      .map((column) =>
        kept
          ? { ...column, values: kept.map((index) => column.values[index]) }
          : column
      ),
  }
}
