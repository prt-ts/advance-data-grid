import type { RowData } from "@tanstack/react-table"
import type { ReactNode } from "react"

import { downloadCsv, type CsvDownloadOptions } from "@/headless/csv-export"
import { getExportRows, type ExportRowScope } from "@/headless/export-table"
import type { DataGridInstance } from "@/headless/features"

const scopeText = {
  all: "csvExportAllRows",
  visible: "csvExportVisibleRows",
  selected: "csvExportSelectedRows",
} as const

/** Writes an Excel file for a row scope, e.g. `downloadExcel` from the `/excel` entry. */
export type DataGridExcelExport<TData extends RowData, TSelected = unknown> = (
  grid: DataGridInstance<TData, TSelected>,
  options: { rows: ExportRowScope }
) => unknown

export interface DataGridExportMenuProps<
  TData extends RowData,
  TSelected = unknown,
> extends Omit<CsvDownloadOptions, "rows"> {
  grid: DataGridInstance<TData, TSelected>
  /** Row scopes offered, in order; all three when omitted. */
  scopes?: ExportRowScope[]
  /** Offers CSV downloads; true when omitted. */
  csv?: boolean
  /** Offers Excel downloads through this function. */
  excel?: DataGridExcelExport<TData, TSelected>
  className?: string
  /** Replaces the trigger's content. */
  children?: ReactNode
}

interface ExportFormat {
  heading: string
  items: {
    scope: ExportRowScope
    label: string
    /** How many rows it writes, in the Grid's locale. */
    count: string
    disabled: boolean
    download: () => unknown
  }[]
}

/** The file formats of an export menu, each with its row scopes. */
export function getExportFormats<TData extends RowData, TSelected>({
  grid,
  scopes = ["all", "visible", "selected"],
  csv = true,
  excel,
  ...options
}: Omit<
  DataGridExportMenuProps<TData, TSelected>,
  "className" | "children"
>): ExportFormat[] {
  const text = grid.getText()
  const counts = scopes.map((scope) =>
    scope === "all"
      ? grid.getCoreRowModel().flatRows.length
      : getExportRows(grid, scope).length
  )
  const format = (
    heading: string,
    download: (rows: ExportRowScope) => unknown
  ): ExportFormat => ({
    heading,
    items: scopes.map((scope, index) => {
      const rows = counts[index] ?? 0
      return {
        scope,
        label: text[scopeText[scope]],
        count: rows.toLocaleString(grid.getLocale()),
        disabled: rows === 0,
        download: () => download(scope),
      }
    }),
  })
  return [
    ...(csv
      ? [
          format(text.csvExportHeading, (rows) =>
            downloadCsv(grid, { ...options, rows })
          ),
        ]
      : []),
    ...(excel
      ? [format(text.excelExportHeading, (rows) => excel(grid, { rows }))]
      : []),
  ]
}
