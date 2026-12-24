"use client"

import {
  makeStyles,
  Menu,
  MenuButton,
  MenuDivider,
  MenuGroup,
  MenuGroupHeader,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
} from "@fluentui/react-components"
import { ArrowDownload16Regular } from "@fluentui/react-icons"
import type { RowData } from "@tanstack/react-table"
import { Fragment } from "react"

import {
  getExportFormats,
  type DataGridExportMenuProps,
} from "@/shared/export-menu"

export type {
  DataGridExcelExport,
  DataGridExportMenuProps,
} from "@/shared/export-menu"

const useStyles = makeStyles({
  count: { fontVariantNumeric: "tabular-nums" },
})

export function DataGridExportMenu<TData extends RowData, TSelected = unknown>({
  className,
  children,
  ...options
}: DataGridExportMenuProps<TData, TSelected>) {
  const styles = useStyles()
  const text = options.grid.getText()
  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        <MenuButton
          data-slot="data-grid-export-trigger"
          size="small"
          icon={children ? undefined : <ArrowDownload16Regular />}
          className={className}
        >
          {children ?? text.csvExport}
        </MenuButton>
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          {getExportFormats(options).map(({ heading, items }, index) => (
            <Fragment key={heading}>
              {index > 0 ? <MenuDivider /> : null}
              <MenuGroup>
                <MenuGroupHeader>{heading}</MenuGroupHeader>
                {items.map(({ scope, label, count, disabled, download }) => (
                  <MenuItem
                    key={scope}
                    disabled={disabled}
                    secondaryContent={{
                      children: count,
                      className: styles.count,
                    }}
                    onClick={() => download()}
                  >
                    {label}
                  </MenuItem>
                ))}
              </MenuGroup>
            </Fragment>
          ))}
        </MenuList>
      </MenuPopover>
    </Menu>
  )
}

/** Alias of `DataGridExportMenu`. */
export const DataGridCsvExportMenu = DataGridExportMenu
export type DataGridCsvExportMenuProps<
  TData extends RowData,
  TSelected = unknown,
> = DataGridExportMenuProps<TData, TSelected>
