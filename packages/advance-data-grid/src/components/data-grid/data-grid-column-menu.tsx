"use client"

import type { RowData } from "@tanstack/react-table"
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  ChartColumn,
  ClipboardCopy,
  ClipboardPaste,
  Columns3,
  Copy,
  EllipsisVertical,
  FileSpreadsheet,
  FileText,
  Scissors,
  EyeOff,
  ListPlus,
  FolderTree,
  ListTree,
  MoveHorizontal,
  Pin,
  PinOff,
  UnfoldHorizontal,
  X,
} from "lucide-react"
import { Fragment, useRef, type ComponentProps, type ReactNode } from "react"

import { type ColumnMenuItem } from "@/headless/column-menu-feature"
import type { GridHeader } from "@/headless/features"
import {
  useColumnMenuController,
  useColumnMenuOpen,
} from "@/shared/data-grid-column-menu-controller"
import {
  focusFirstMenuItem,
  isColumnMenuButton,
  useColumnMenu,
  type DataGridColumnMenuProps,
} from "@/shared/use-column-menu"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"
import { getItemIcon } from "@/shared/use-column-menu"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

const builtInIcons: Record<string, ReactNode> = {
  sortAscending: <ArrowUp />,
  sortDescending: <ArrowDown />,
  addToSort: <ListPlus />,
  clearSort: <X />,
  pinStart: <Pin />,
  pinEnd: <Pin className="-scale-x-100" />,
  unpin: <PinOff />,
  autoSize: <MoveHorizontal />,
  autoSizeAll: <UnfoldHorizontal />,
  selectColumn: <Columns3 />,
  groupBy: <ListTree />,
  makeTree: <FolderTree />,
  ungroup: <X />,
  hide: <EyeOff />,
  copy: <Copy />,
  copyWithHeaders: <ClipboardCopy />,
  cut: <Scissors />,
  paste: <ClipboardPaste />,
  exportCsv: <FileText />,
  exportExcel: <FileSpreadsheet />,
  pinRowTop: <ArrowUpToLine />,
  pinRowBottom: <ArrowDownToLine />,
  unpinRow: <PinOff />,
  chartRange: <ChartColumn />,
}

export type {
  DataGridColumnMenuContext,
  DataGridColumnMenuProps,
} from "@/shared/use-column-menu"

/** The column menu: one per grid, opened from header ⋮ buttons, right-click or the keyboard. */
export function DataGridColumnMenu<TData extends RowData = RowData>({
  children,
}: DataGridColumnMenuProps<TData>) {
  const menu = useColumnMenu<TData>()
  const popupRef = useRef<HTMLDivElement>(null)
  if (!menu) return null
  const { columnId, offsetX, context, findHeader } = menu

  return (
    <DropdownMenu
      open={menu.open}
      onOpenChange={(open, details) => {
        if (open) return
        if (
          details.reason === "outside-press" &&
          isColumnMenuButton(details.event.target, columnId)
        ) {
          details.cancel()
          return
        }
        context.close()
      }}
      modal={false}
      onOpenChangeComplete={(open) => {
        if (open && menu.keyboard) focusFirstMenuItem(popupRef.current)
      }}
    >
      <DropdownMenuContent
        ref={popupRef}
        data-slot="data-grid-column-menu"
        data-column-menu-for={columnId}
        aria-label={menu.label}
        className="w-max min-w-44"
        finalFocus={menu.takeReturnsFocus}
        side="bottom"
        align={offsetX === undefined ? "end" : "start"}
        sideOffset={offsetX === undefined ? 2 : 0}
        anchor={{
          contextElement: findHeader() ?? undefined,
          getBoundingClientRect: () => {
            const rect = findHeader()?.getBoundingClientRect() ?? new DOMRect()
            if (offsetX === undefined) return rect
            return new DOMRect(rect.left + offsetX, rect.top, 0, rect.height)
          },
        }}
      >
        {children ? (
          children(context)
        ) : (
          <DataGridColumnMenuItems items={context.items} />
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export interface DataGridColumnMenuItemsProps {
  items: ColumnMenuItem[]
}

/** Renders column menu items, with a separator between groups. */
export function DataGridColumnMenuItems({
  items,
}: DataGridColumnMenuItemsProps) {
  return items.map((item, index) => {
    const separated = index > 0 && items[index - 1]?.group !== item.group
    const icon = item.icon ?? getItemIcon(builtInIcons, item.id)
    let content: ReactNode
    if (item.items) {
      content = (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger
            data-item-id={item.id}
            disabled={item.disabled}
          >
            {icon}
            {item.label}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DataGridColumnMenuItems items={item.items} />
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      )
    } else if (item.checked !== undefined) {
      content = (
        <DropdownMenuCheckboxItem
          data-item-id={item.id}
          checked={item.checked}
          disabled={item.disabled}
          onCheckedChange={() => item.onSelect?.()}
        >
          {icon}
          {item.label}
        </DropdownMenuCheckboxItem>
      )
    } else {
      content = (
        <DropdownMenuItem
          data-item-id={item.id}
          disabled={item.disabled}
          onClick={() => item.onSelect?.()}
        >
          {icon}
          {item.label}
        </DropdownMenuItem>
      )
    }
    return (
      <Fragment key={item.id}>
        {separated ? <DropdownMenuSeparator /> : null}
        {content}
      </Fragment>
    )
  })
}

export interface DataGridColumnMenuButtonProps<
  TData extends RowData = RowData,
> extends ComponentProps<"button"> {
  header: GridHeader<TData>
}

/** The header's ⋮ button; rendered by `DataGridHeaderCell` when the column's menu opens from a button. */
export const DataGridColumnMenuButton = forwardRef(
  function DataGridColumnMenuButton<TData extends RowData = RowData>({
    header,
    className,
    style,
    onClick,
    onPointerDown,
    ...props
  }: DataGridColumnMenuButtonProps<TData>) {
    const controller = useColumnMenuController("DataGridColumnMenuButton")
    const { column } = header
    const open = useColumnMenuOpen(controller, column.id)
    return (
      <button
        type="button"
        tabIndex={-1}
        aria-label={column.table.getText().columnMenuButton}
        aria-haspopup="menu"
        aria-expanded={open}
        data-slot="data-grid-column-menu-button"
        data-column-menu-for={column.id}
        className={cn(
          "flex size-6 flex-none cursor-pointer items-center justify-center rounded-sm text-muted-foreground opacity-0 outline-none group-focus-within/header:opacity-100 group-hover/header:opacity-100 hover:bg-accent hover:text-accent-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring aria-expanded:opacity-100 pointer-coarse:opacity-100",
          className
        )}
        style={{ flex: "none", marginInlineStart: "auto", ...style }}
        onPointerDown={(event) => {
          // keeps a press from starting a column drag
          event.stopPropagation()
          onPointerDown?.(event)
        }}
        onClick={(event) => {
          onClick?.(event)
          if (event.defaultPrevented) return
          if (open) controller.close()
          else controller.open(column.id, { keyboard: event.detail === 0 })
        }}
        {...props}
      >
        <EllipsisVertical size={16} aria-hidden />
      </button>
    )
  }
)
