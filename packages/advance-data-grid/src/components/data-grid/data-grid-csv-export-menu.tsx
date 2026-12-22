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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export const csvExportMenuText = {
  trigger: "Export",
  heading: "Export to CSV",
  all: "All rows",
  visible: "Visible rows",
  selected: "Selected rows",
}

export interface DataGridCsvExportMenuProps<
  TData extends RowData,
  TSelected = unknown,
> extends Omit<CsvDownloadOptions, "rows"> {
  grid: DataGridInstance<TData, TSelected>
  /** Row scopes offered, in order; all three when omitted. */
  scopes?: ExportRowScope[]
  className?: string
  /** Replaces the trigger's content. */
  children?: ReactNode
}

export function DataGridCsvExportMenu<
  TData extends RowData,
  TSelected = unknown,
>({
  grid,
  scopes = ["all", "visible", "selected"],
  className,
  children,
  ...options
}: DataGridCsvExportMenuProps<TData, TSelected>) {
  const count = (scope: ExportRowScope) =>
    scope === "all"
      ? grid.getCoreRowModel().flatRows.length
      : getExportRows(grid, scope).length

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-slot="data-grid-csv-export-trigger"
        className={className}
        render={<Button variant="outline" size="sm" />}
      >
        {children ?? (
          <>
            <Download aria-hidden />
            {csvExportMenuText.trigger}
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{csvExportMenuText.heading}</DropdownMenuLabel>
          {scopes.map((scope) => {
            const rows = count(scope)
            return (
              <DropdownMenuItem
                key={scope}
                disabled={rows === 0}
                onClick={() => downloadCsv(grid, { ...options, rows: scope })}
              >
                {csvExportMenuText[scope]}
                <span className="ml-auto pl-4 text-xs text-muted-foreground tabular-nums">
                  {rows.toLocaleString(grid.getLocale())}
                </span>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
