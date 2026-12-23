import type {
  Column,
  FilterFn,
  Row,
  RowData,
  TableFeature,
  TableFeatures,
} from "@tanstack/react-table"

import { formatColumnValue } from "@/headless/column-data-type-feature"

declare module "@tanstack/table-core" {
  interface Plugins {
    quickSearchFeature: TableFeature
  }
}

type SearchTable = {
  options: {
    locale?: unknown
    dataTypes?: unknown
    columns?: unknown
    text?: unknown
  }
  getColumn: (id: string) => Column<TableFeatures, RowData> | undefined
}

interface SearchCache {
  locale: unknown
  dataTypes: unknown
  columns: unknown
  gridText: unknown
  text: WeakMap<Row<TableFeatures, RowData>, Map<string, string>>
}

const caches = new WeakMap<SearchTable, SearchCache>()

/** The Quick Search text (stock `globalFilter`), "" when none. */
export function getQuickSearch(table: unknown): string {
  const atoms = (table as { atoms: { globalFilter?: { get: () => unknown } } })
    .atoms
  return String(atoms.globalFilter?.get() ?? "")
}

export function searchText(
  table: SearchTable,
  row: Row<TableFeatures, RowData>,
  columnId: string
): string {
  const { locale, dataTypes, columns, text: gridText } = table.options
  let cache = caches.get(table)
  if (
    !cache ||
    cache.locale !== locale ||
    cache.dataTypes !== dataTypes ||
    cache.columns !== columns ||
    cache.gridText !== gridText
  ) {
    cache = { locale, dataTypes, columns, gridText, text: new WeakMap() }
    caches.set(table, cache)
  }
  let byColumn = cache.text.get(row)
  if (!byColumn) {
    byColumn = new Map()
    cache.text.set(row, byColumn)
  }
  let text = byColumn.get(columnId)
  if (text === undefined) {
    const column = table.getColumn(columnId)
    text = column
      ? formatColumnValue(
          column,
          row,
          row.getValue(columnId)
        ).toLocaleLowerCase()
      : ""
    byColumn.set(columnId, text)
  }
  return text
}

let lastSearch: unknown
let lastNeedle = ""

/** Keeps rows where a searchable column's displayed value contains the search text. */
export const quickSearchFilterFn: FilterFn<TableFeatures, RowData> = (
  row,
  columnId,
  search: unknown
) => {
  if (search !== lastSearch) {
    lastSearch = search
    lastNeedle = String(search ?? "")
      .trim()
      .toLocaleLowerCase()
  }
  if (!lastNeedle) return true
  return searchText(
    row.table as unknown as SearchTable,
    row,
    columnId
  ).includes(lastNeedle)
}

export const quickSearchFeature: TableFeature = {
  getDefaultTableOptions: <
    TFeatures extends TableFeatures,
    TData extends RowData,
  >() => ({
    globalFilterFn: quickSearchFilterFn as unknown as FilterFn<
      TFeatures,
      TData
    >,
    getColumnCanGlobalFilter: () => true,
  }),
}
