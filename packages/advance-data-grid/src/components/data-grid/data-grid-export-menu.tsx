"use client"

import type { RowData } from "@tanstack/react-table"
import { Download } from "lucide-react"
import type { ReactNode } from "react"

import { downloadCsv, type CsvDownloadOptions } from "@/headless/csv-export"
import { getExportRows, type ExportRowScope } from "@/headless/export-table"
import type { DataGridInstance } from "@/headless/features"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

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

export function DataGridExportMenu<TData extends RowData, TSelected = unknown>({
  grid,
  scopes = ["all", "visible", "selected"],
  csv = true,
  excel,
  className,
  children,
  ...options
}: DataGridExportMenuProps<TData, TSelected>) {
  const text = grid.getText()
  const counts = scopes.map((scope) =>
    scope === "all"
      ? grid.getCoreRowModel().flatRows.length
      : getExportRows(grid, scope).length
  )
  const formats: {
    heading: string
    download: (rows: ExportRowScope) => unknown
  }[] = []
  if (csv) {
    formats.push({
      heading: text.csvExportHeading,
      download: (rows) => downloadCsv(grid, { ...options, rows }),
    })
  }
  if (excel) {
    formats.push({
      heading: text.excelExportHeading,
      download: (rows) => excel(grid, { rows }),
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-slot="data-grid-export-trigger"
        className={className}
        render={<Button variant="outline" size="sm" />}
      >
        {children ?? (
          <>
            <Download aria-hidden />
            {text.csvExport}
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto">
        {formats.map(({ heading, download }, index) => (
          <DropdownMenuGroup key={heading}>
            {index > 0 ? <DropdownMenuSeparator /> : null}
            <DropdownMenuLabel>{heading}</DropdownMenuLabel>
            {scopes.map((scope, scopeIndex) => {
              const rows = counts[scopeIndex] ?? 0
              return (
                <DropdownMenuItem
                  key={scope}
                  disabled={rows === 0}
                  onClick={() => download(scope)}
                >
                  {text[scopeText[scope]]}
                  <span className="ml-auto pl-4 text-xs text-muted-foreground tabular-nums">
                    {rows.toLocaleString(grid.getLocale())}
                  </span>
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuGroup>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Alias of `DataGridExportMenu`. */
export const DataGridCsvExportMenu = DataGridExportMenu
export type DataGridCsvExportMenuProps<
  TData extends RowData,
  TSelected = unknown,
> = DataGridExportMenuProps<TData, TSelected>
