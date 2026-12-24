"use client"

import type { RowData } from "@tanstack/react-table"
import { useRef } from "react"

import { focusFirstMenuItem } from "@/shared/use-column-menu"
import { useCellMenu, type DataGridCellMenuProps } from "@/shared/use-cell-menu"
import { DataGridColumnMenuItems } from "@/components/data-grid/data-grid-column-menu"
import {
  DropdownMenu,
  DropdownMenuContent,
} from "@/components/ui/dropdown-menu"

export type {
  DataGridCellMenuContext,
  DataGridCellMenuProps,
} from "@/shared/use-cell-menu"

/** Renders cell menu items, with a separator between groups. */
export const DataGridCellMenuItems = DataGridColumnMenuItems

/** The cell menu: one per grid, opened by right-click, Shift+F10 or the Menu key on a cell. */
export function DataGridCellMenu<TData extends RowData = RowData>({
  children,
}: DataGridCellMenuProps<TData>) {
  const menu = useCellMenu<TData>()
  const popupRef = useRef<HTMLDivElement>(null)
  if (!menu) return null
  const { offset, context, findCell } = menu

  return (
    <DropdownMenu
      open={menu.open}
      onOpenChange={(open) => {
        if (!open) context.close()
      }}
      modal={false}
      onOpenChangeComplete={(open) => {
        if (open && menu.keyboard) focusFirstMenuItem(popupRef.current)
      }}
    >
      <DropdownMenuContent
        ref={popupRef}
        data-slot="data-grid-cell-menu"
        aria-label={menu.label}
        className="w-max min-w-44"
        side="bottom"
        align="start"
        sideOffset={offset ? 0 : 2}
        anchor={{
          contextElement: findCell() ?? undefined,
          getBoundingClientRect: () => {
            const rect = findCell()?.getBoundingClientRect() ?? new DOMRect()
            if (!offset) return rect
            return new DOMRect(rect.left + offset.x, rect.top + offset.y, 0, 0)
          },
        }}
      >
        {children ? (
          children(context)
        ) : (
          <DataGridCellMenuItems items={context.items} />
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
