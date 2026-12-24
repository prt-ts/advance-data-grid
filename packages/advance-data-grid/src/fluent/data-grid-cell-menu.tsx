"use client"

import {
  makeStyles,
  Menu,
  MenuList,
  MenuPopover,
  tokens,
  type PositioningShorthand,
} from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import { useEffect, useRef } from "react"

import { DataGridColumnMenuItems } from "@/fluent/data-grid-column-menu"
import { useFocusReturn } from "@/fluent/use-focus-return"
import { focusFirstMenuItem } from "@/shared/use-column-menu"
import { useCellMenu, type DataGridCellMenuProps } from "@/shared/use-cell-menu"

export type {
  DataGridCellMenuContext,
  DataGridCellMenuProps,
} from "@/shared/use-cell-menu"

const useStyles = makeStyles({
  popover: { padding: 0, border: "none", minWidth: "176px", maxWidth: "none" },
  list: {
    boxSizing: "border-box",
    padding: tokens.spacingVerticalXS,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorTransparentStroke}`,
    borderRadius: tokens.borderRadiusMedium,
  },
})

/** Renders cell menu items, with a separator between groups. */
export const DataGridCellMenuItems = DataGridColumnMenuItems

/** The cell menu: one per grid, opened by right-click, Shift+F10 or the Menu key on a cell. */
export function DataGridCellMenu<TData extends RowData = RowData>({
  children,
}: DataGridCellMenuProps<TData>) {
  const menu = useCellMenu<TData>()
  return menu ? (
    <OpenCellMenu key={`${menu.rowId}:${menu.columnId}`} menu={menu}>
      {children}
    </OpenCellMenu>
  ) : null
}

function OpenCellMenu<TData extends RowData>({
  menu,
  children,
}: DataGridCellMenuProps<TData> & {
  menu: NonNullable<ReturnType<typeof useCellMenu<TData>>>
}) {
  const styles = useStyles()
  const popupRef = useRef<HTMLDivElement>(null)
  const { open, keyboard, offset, context } = menu

  useFocusReturn(open, popupRef)
  useEffect(() => {
    if (open && keyboard) focusFirstMenuItem(popupRef.current)
  }, [open, keyboard])

  return (
    <Menu
      open={open}
      hasIcons
      onOpenChange={(_, data) => {
        if (!data.open) context.close()
      }}
      positioning={menuPosition(
        menu.findCell(),
        offset,
        context.cell.column.table.getDirection() === "rtl"
      )}
    >
      <MenuPopover className={styles.popover}>
        <MenuList
          ref={popupRef}
          className={styles.list}
          data-slot="data-grid-cell-menu"
          aria-label={menu.label}
          aria-labelledby={undefined}
        >
          {children ? (
            children(context)
          ) : (
            <DataGridCellMenuItems items={context.items} />
          )}
        </MenuList>
      </MenuPopover>
    </Menu>
  )
}

/** Under the cell, or under the pointer when a right-click opened it. */
function menuPosition(
  cell: HTMLElement | null,
  offset: { x: number; y: number } | undefined,
  rtl: boolean
): PositioningShorthand {
  return {
    position: "below",
    align: "start",
    target: cell,
    offset:
      offset && cell
        ? {
            mainAxis: offset.y - cell.offsetHeight,
            crossAxis: rtl ? cell.offsetWidth - offset.x : offset.x,
          }
        : 2,
  }
}
