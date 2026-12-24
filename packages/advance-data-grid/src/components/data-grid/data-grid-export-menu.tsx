"use client"

import type { RowData } from "@tanstack/react-table"
import { Download } from "lucide-react"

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
import {
  getExportFormats,
  type DataGridExportMenuProps,
} from "@/shared/export-menu"

export type {
  DataGridExcelExport,
  DataGridExportMenuProps,
} from "@/shared/export-menu"

export function DataGridExportMenu<TData extends RowData, TSelected = unknown>({
  className,
  children,
  ...options
}: DataGridExportMenuProps<TData, TSelected>) {
  const text = options.grid.getText()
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
        {getExportFormats(options).map(({ heading, items }, index) => (
          <DropdownMenuGroup key={heading}>
            {index > 0 ? <DropdownMenuSeparator /> : null}
            <DropdownMenuLabel>{heading}</DropdownMenuLabel>
            {items.map(({ scope, label, count, disabled, download }) => (
              <DropdownMenuItem
                key={scope}
                disabled={disabled}
                onClick={download}
              >
                {label}
                <span className="ml-auto pl-4 text-xs text-muted-foreground tabular-nums">
                  {count}
                </span>
              </DropdownMenuItem>
            ))}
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
