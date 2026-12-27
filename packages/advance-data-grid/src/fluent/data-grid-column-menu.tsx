"use client"

import {
  Button,
  makeStyles,
  Menu,
  MenuDivider,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  mergeClasses,
  tokens,
  type PositioningShorthand,
} from "@fluentui/react-components"
import {
  ArrowBidirectionalLeftRight16Regular,
  ArrowDownload16Regular,
  ArrowFit16Regular,
  ArrowSortDown16Regular,
  ArrowSortUp16Regular,
  ArrowUpload16Regular,
  Checkmark16Filled,
  ClipboardPaste16Regular,
  ClipboardTextLtr16Regular,
  Copy16Regular,
  Cut16Regular,
  DataBarVertical16Regular,
  Dismiss16Regular,
  DocumentTable16Regular,
  DocumentText16Regular,
  EyeOff16Regular,
  LayoutColumnThree16Regular,
  MoreVertical16Regular,
  Pin16Regular,
  PinOff16Regular,
  TextBulletListAdd20Regular,
  Organization16Regular,
  TextBulletListTree16Regular,
} from "@fluentui/react-icons"
import type { RowData } from "@tanstack/react-table"
import {
  Fragment,
  useEffect,
  useRef,
  type ComponentProps,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from "react"

import type { ColumnMenuItem } from "@/headless/column-menu-feature"
import type { GridHeader } from "@/headless/features"
import { useFocusReturn } from "@/fluent/use-focus-return"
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
import { getItemIcon } from "@/shared/use-column-menu"
import { forwardRef } from "@/lib/forward-ref"

export type {
  DataGridColumnMenuContext,
  DataGridColumnMenuProps,
} from "@/shared/use-column-menu"

const useStyles = makeStyles({
  // the list draws the popup's edge, so the menu itself lines up with the header
  popover: { padding: 0, border: "none", minWidth: "176px", maxWidth: "none" },
  list: {
    boxSizing: "border-box",
    padding: tokens.spacingVerticalXS,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorTransparentStroke}`,
    borderRadius: tokens.borderRadiusMedium,
  },
  mirrored: { transform: "scaleX(-1)" },
  button: {
    flexShrink: 0,
    marginInlineStart: "auto",
    opacity: "var(--data-grid-header-controls, 1)",
    ":focus-visible": { opacity: 1 },
    '&[aria-expanded="true"]': { opacity: 1 },
    "@media (pointer: coarse)": { opacity: 1 },
  },
})

const builtInIcons: Record<string, ReactElement> = {
  sortAscending: <ArrowSortUp16Regular />,
  sortDescending: <ArrowSortDown16Regular />,
  addToSort: <TextBulletListAdd20Regular fontSize={16} />,
  clearSort: <Dismiss16Regular />,
  pinStart: <Pin16Regular />,
  pinEnd: <PinToEnd />,
  unpin: <PinOff16Regular />,
  autoSize: <ArrowFit16Regular />,
  autoSizeAll: <ArrowBidirectionalLeftRight16Regular />,
  selectColumn: <LayoutColumnThree16Regular />,
  groupBy: <TextBulletListTree16Regular />,
  makeTree: <Organization16Regular />,
  ungroup: <Dismiss16Regular />,
  hide: <EyeOff16Regular />,
  copy: <Copy16Regular />,
  copyWithHeaders: <ClipboardTextLtr16Regular />,
  cut: <Cut16Regular />,
  paste: <ClipboardPaste16Regular />,
  exportCsv: <DocumentText16Regular />,
  exportExcel: <DocumentTable16Regular />,
  pinRowTop: <ArrowUpload16Regular />,
  pinRowBottom: <ArrowDownload16Regular />,
  unpinRow: <PinOff16Regular />,
  chartRange: <DataBarVertical16Regular />,
}

function PinToEnd() {
  return <Pin16Regular className={useStyles().mirrored} />
}

/** The column menu: one per grid, opened from header ⋮ buttons, right-click or the keyboard. */
export function DataGridColumnMenu<TData extends RowData = RowData>({
  children,
}: DataGridColumnMenuProps<TData>) {
  const menu = useColumnMenu<TData>()
  return menu ? (
    <OpenColumnMenu key={menu.columnId} menu={menu}>
      {children}
    </OpenColumnMenu>
  ) : null
}

function OpenColumnMenu<TData extends RowData>({
  menu,
  children,
}: DataGridColumnMenuProps<TData> & {
  menu: NonNullable<ReturnType<typeof useColumnMenu<TData>>>
}) {
  const styles = useStyles()
  const popupRef = useRef<HTMLDivElement>(null)
  const { columnId, open, keyboard, offsetX, context } = menu
  const header = menu.findHeader()

  useFocusReturn(open, popupRef, menu.takeReturnsFocus)
  useEffect(() => {
    if (open && keyboard) focusFirstMenuItem(popupRef.current)
  }, [open, keyboard])

  return (
    <Menu
      open={open}
      hasIcons
      onOpenChange={(event, data) => {
        if (data.open) return
        if (
          data.type === "clickOutside" &&
          isColumnMenuButton(event.target, columnId)
        ) {
          return
        }
        context.close()
      }}
      positioning={menuPosition(header, offsetX, context.column.table)}
    >
      <MenuPopover className={styles.popover}>
        <MenuList
          ref={popupRef}
          className={styles.list}
          data-slot="data-grid-column-menu"
          data-column-menu-for={columnId}
          aria-label={menu.label}
          aria-labelledby={undefined}
        >
          {children ? (
            children(context)
          ) : (
            <DataGridColumnMenuItems items={context.items} />
          )}
        </MenuList>
      </MenuPopover>
    </Menu>
  )
}

/** Under the header's end, or under the pointer when a right-click opened it. */
function menuPosition(
  header: HTMLElement | null,
  offsetX: number | undefined,
  grid: { getDirection: () => "ltr" | "rtl" }
): PositioningShorthand {
  if (offsetX === undefined || !header) {
    return { position: "below", align: "end", offset: 2, target: header }
  }
  const fromStart =
    grid.getDirection() === "rtl" ? header.offsetWidth - offsetX : offsetX
  return {
    position: "below",
    align: "start",
    offset: { mainAxis: 0, crossAxis: fromStart },
    target: header,
  }
}

export interface DataGridColumnMenuItemsProps {
  items: ColumnMenuItem[]
}

/** Renders column menu items, with a separator between groups. */
export function DataGridColumnMenuItems({
  items,
}: DataGridColumnMenuItemsProps): ReactNode {
  return items.map((item, index) => {
    const separated = index > 0 && items[index - 1]?.group !== item.group
    const itemProps = {
      "data-item-id": item.id,
      disabled: item.disabled,
      icon: <>{item.icon ?? getItemIcon(builtInIcons, item.id)}</>,
    }
    let content: ReactNode
    if (item.items) {
      content = (
        <Menu hasIcons>
          <MenuTrigger disableButtonEnhancement>
            <MenuItem {...itemProps}>{item.label}</MenuItem>
          </MenuTrigger>
          <MenuPopover>
            <MenuList>
              <DataGridColumnMenuItems items={item.items} />
            </MenuList>
          </MenuPopover>
        </Menu>
      )
    } else if (item.checked !== undefined) {
      content = (
        <MenuItem
          {...itemProps}
          role="menuitemcheckbox"
          aria-checked={item.checked}
          persistOnClick
          checkmark={item.checked ? <Checkmark16Filled /> : <></>}
          onClick={() => item.onSelect?.()}
        >
          {item.label}
        </MenuItem>
      )
    } else {
      content = (
        <MenuItem {...itemProps} onClick={() => item.onSelect?.()}>
          {item.label}
        </MenuItem>
      )
    }
    return (
      <Fragment key={item.id}>
        {separated ? <MenuDivider /> : null}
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
    onClick,
    onPointerDown,
    ...props
  }: DataGridColumnMenuButtonProps<TData>) {
    const styles = useStyles()
    const controller = useColumnMenuController("DataGridColumnMenuButton")
    const { column } = header
    const open = useColumnMenuOpen(controller, column.id)
    return (
      <Button
        appearance="subtle"
        size="small"
        icon={<MoreVertical16Regular />}
        tabIndex={-1}
        aria-label={column.table.getText().columnMenuButton}
        aria-haspopup="menu"
        aria-expanded={open}
        data-slot="data-grid-column-menu-button"
        data-column-menu-for={column.id}
        className={mergeClasses(styles.button, className)}
        onPointerDown={(event) => {
          // keeps a press from starting a column drag
          event.stopPropagation()
          onPointerDown?.(event as PointerEvent<HTMLButtonElement>)
        }}
        onClick={(event) => {
          onClick?.(event as MouseEvent<HTMLButtonElement>)
          if (event.defaultPrevented) return
          if (open) controller.close()
          else controller.open(column.id, { keyboard: event.detail === 0 })
        }}
        {...props}
      />
    )
  }
)
