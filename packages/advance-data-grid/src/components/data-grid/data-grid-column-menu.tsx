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
  ListTree,
  MoveHorizontal,
  Pin,
  PinOff,
  UnfoldHorizontal,
  X,
} from "lucide-react"
import {
  Fragment,
  useContext,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from "react"

import { type ColumnMenuItem } from "@/headless/column-menu-feature"
import type { GridColumn, GridHeader } from "@/headless/features"
import {
  useGridContext,
  useLayoutContext,
} from "@/components/data-grid/data-grid-context"
import {
  useColumnMenuController,
  useColumnMenuOpen,
} from "@/components/data-grid/data-grid-column-menu-controller"
import { FocusContext } from "@/components/data-grid/data-grid-focus"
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
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridColumnMenuContext<TData extends RowData = RowData> {
  column: GridColumn<TData>
  /** The items capabilities registered, after the grid's `columnMenuItems` option. */
  items: ColumnMenuItem[]
  close: () => void
}

export interface DataGridColumnMenuProps<TData extends RowData = RowData> {
  /** Replaces the menu's content; default renders `items` with `DataGridColumnMenuItems`. */
  children?: (context: DataGridColumnMenuContext<TData>) => ReactNode
}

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

/** The column menu: one per grid, opened from header ⋮ buttons, right-click or the keyboard. */
export function DataGridColumnMenu<TData extends RowData = RowData>({
  children,
}: DataGridColumnMenuProps<TData>) {
  const grid = useGridContext("DataGridColumnMenu")
  const layout = useLayoutContext("DataGridColumnMenu")
  const controller = useColumnMenuController("DataGridColumnMenu")
  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    () => null
  )
  const column = state ? grid.getColumn(state.columnId) : undefined
  const popupRef = useRef<HTMLDivElement>(null)
  const focus = useContext(FocusContext)
  const focusInCells = useRef(false)

  useLayoutEffect(() => {
    // A header that leaves the column window takes its menu with it.
    if (state?.open && !controller.findHeader(state.columnId)) {
      controller.close()
    }
  }, [controller, state, layout])

  if (!state || !column) return null
  const close = () => controller.close()
  const element = controller.gridRef.current
  const context: DataGridColumnMenuContext<TData> = {
    column: column as unknown as GridColumn<TData>,
    items: column.getColumnMenuItems(element).map((item) =>
      item.id === "selectColumn"
        ? {
            ...item,
            onSelect: () => {
              item.onSelect?.()
              focus?.focusCells([column.id])
              focusInCells.current = true
            },
          }
        : item
    ),
    close,
  }
  const { columnId, offsetX } = state

  return (
    <DropdownMenu
      open={state.open}
      onOpenChange={(open, details) => {
        if (open) return
        const target = details.event.target
        // the menu's own ⋮ button toggles it on click
        if (
          details.reason === "outside-press" &&
          target instanceof Element &&
          target.closest(
            `[data-slot="data-grid-column-menu-button"][data-column-menu-for="${CSS.escape(columnId)}"]`
          )
        ) {
          details.cancel()
          return
        }
        close()
      }}
      modal={false}
      onOpenChangeComplete={(open) => {
        if (open && state.keyboard) focusFirstItem(popupRef.current)
      }}
    >
      <DropdownMenuContent
        ref={popupRef}
        data-slot="data-grid-column-menu"
        data-column-menu-for={columnId}
        aria-label={headerText(column)}
        className="w-max min-w-44"
        finalFocus={() => {
          const restore = !focusInCells.current
          focusInCells.current = false
          return restore
        }}
        side="bottom"
        align={offsetX === undefined ? "end" : "start"}
        sideOffset={offsetX === undefined ? 2 : 0}
        anchor={{
          contextElement: controller.findHeader(columnId) ?? undefined,
          getBoundingClientRect: () => {
            const header = controller.findHeader(columnId)
            const rect = header?.getBoundingClientRect() ?? new DOMRect()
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

function focusFirstItem(popup: HTMLElement | null) {
  popup
    ?.querySelector<HTMLElement>(
      '[role^="menuitem"]:not([aria-disabled="true"]):not([data-disabled])'
    )
    ?.focus()
}

function headerText(column: GridColumn<RowData>) {
  const header = column.columnDef.header
  return typeof header === "string" ? header : column.id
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
    const icon = item.icon ?? builtInIcons[item.id]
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
          "flex size-6 flex-none cursor-pointer items-center justify-center rounded-md text-muted-foreground opacity-0 outline-none group-focus-within/header:opacity-100 group-hover/header:opacity-100 hover:bg-accent hover:text-accent-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring aria-expanded:opacity-100 pointer-coarse:opacity-100",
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
