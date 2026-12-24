"use client"

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type Active,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type Over,
} from "@dnd-kit/core"
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  type SortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Subscribe, type RowData } from "@tanstack/react-table"
import { ChevronDownIcon, GripVerticalIcon } from "lucide-react"
import { useId, useState, type ComponentProps, type ReactNode } from "react"

import { reorderColumnIds } from "@/headless/column-reordering-feature"
import type { DataGridInstance } from "@/headless/features"
import { columnLabel } from "@/shared/column-label"
import {
  areaIds,
  areaLabel,
  keyboardCodes,
  placeColumn,
  type AnyColumn,
  type AnyGrid,
  type DragData,
  type DropData,
  type PanelArea,
} from "@/shared/panel-areas"
import { AreaList } from "@/components/data-grid/data-grid-panel-areas"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridColumnsPanelProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
  /** Shows the Pivot Mode switch and the row group and value lists under the columns (default true). */
  grouping?: boolean
}

interface ColumnRow {
  /** Unique in the list: a Column Group split by pinning or moves shows once per part. */
  key: string
  column: AnyColumn
  depth: number
  leaves: AnyColumn[]
  isGroup: boolean
}

interface ColumnDrag extends DragData {
  rowKey?: string
}

// Display order (start pinned, centre, end pinned), hidden columns included.
function panelColumns(grid: AnyGrid) {
  if (grid.getIsPivotMode()) {
    return grid.getAllLeafColumns().filter((column) => column.getCanPivot())
  }
  return [
    ...grid.getStartLeafColumns(),
    ...grid.getCenterLeafColumns(),
    ...grid.getEndLeafColumns(),
  ].filter((column) => column.getCanHide() || column.getCanReorder())
}

function columnRows(
  leaves: AnyColumn[],
  isCollapsed: (groupId: string) => boolean
) {
  const rows: ColumnRow[] = []
  const parts = new Map<string, number>()
  let open: ColumnRow[] = []
  for (const leaf of leaves) {
    const path: AnyColumn[] = []
    for (let parent = leaf.parent; parent; parent = parent.parent) {
      path.unshift(parent)
    }
    let shared = 0
    while (shared < path.length && open[shared]?.column === path[shared]) {
      shared++
    }
    open = open.slice(0, shared)
    let hidden = open.some((group) => isCollapsed(group.column.id))
    for (const column of path.slice(shared)) {
      const part = parts.get(column.id) ?? 0
      parts.set(column.id, part + 1)
      const group: ColumnRow = {
        key: part ? `${column.id}#${part}` : column.id,
        column,
        depth: open.length,
        leaves: [],
        isGroup: true,
      }
      open.push(group)
      if (!hidden) rows.push(group)
      hidden ||= isCollapsed(column.id)
    }
    for (const group of open) group.leaves.push(leaf)
    if (!hidden) {
      rows.push({
        key: leaf.id,
        column: leaf,
        depth: open.length,
        leaves: [leaf],
        isGroup: false,
      })
    }
  }
  return rows
}

// The order that moving `source` to `target` gives, or undefined when it can't go there.
function movedOrder(grid: AnyGrid, source: ColumnRow, target: ColumnRow) {
  const [from] = source.leaves
  const [to] = target.leaves
  if (!from || !to || source.leaves.includes(to)) return undefined
  const pinned = from.getIsPinned()
  if (pinned !== to.getIsPinned()) return undefined
  const ids = pinned
    ? (grid.atoms.columnPinning.get()[pinned] ?? [])
    : grid.getAllLeafColumns().map((column) => column.id)
  const order = reorderColumnIds(grid, ids, source.column.id, to.id)
  return order && { pinned, order }
}

// The columns under the pointer's area or chip, otherwise the nearest column.
const collisionDetection: CollisionDetection = (args) => {
  const dataOf = (id: unknown) =>
    args.droppableContainers.find((container) => container.id === id)?.data
      .current as DropData | undefined
  if (args.pointerCoordinates) {
    const hits = pointerWithin(args).filter((hit) => dataOf(hit.id)?.area)
    const chip = hits.find((hit) => dataOf(hit.id)?.columnId)
    if (chip) return [chip]
    if (hits.length) return hits.slice(0, 1)
  }
  const pointer = args.pointerCoordinates !== null
  return closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter((container) => {
      const data = container.data.current as DropData | undefined
      return pointer ? !data?.area : true
    }),
  })
}

/** Lists every column to search, show or hide, and drag into a new order or into row groups and values. */
export const DataGridColumnsPanel = forwardRef(function DataGridColumnsPanel<
  TData extends RowData = RowData,
>({
  grid: typedGrid,
  grouping = true,
  className,
  ...props
}: DataGridColumnsPanelProps<TData>) {
  const grid = typedGrid as unknown as AnyGrid
  return (
    <div
      data-slot="data-grid-columns-panel"
      className={cn("flex min-h-0 flex-1 flex-col", className)}
      {...props}
    >
      <Subscribe
        source={grid.store}
        selector={(state) => ({
          columnVisibility: state.columnVisibility,
          columnOrder: state.columnOrder,
          columnPinning: state.columnPinning,
          grouping: state.grouping,
          pivot: state.pivot,
          columnAggregation: state.columnAggregation,
        })}
      >
        {() => <ColumnsPanelContent grid={grid} grouping={grouping} />}
      </Subscribe>
    </div>
  )
})

function ColumnsPanelContent({
  grid,
  grouping,
}: {
  grid: AnyGrid
  grouping: boolean
}) {
  const text = grid.getText()
  const dndId = useId()
  const [search, setSearch] = useState("")
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set())
  const [active, setActive] = useState<Active | null>(null)
  const pivotMode = grid.getIsPivotMode()
  const query = search.trim().toLocaleLowerCase()
  const matches = (column: AnyColumn): boolean =>
    columnLabel(column).toLocaleLowerCase().includes(query) ||
    (column.parent !== undefined && matches(column.parent))
  const listed = panelColumns(grid).filter(matches)
  const rows = columnRows(listed, (id) => !query && collapsed.has(id))
  const groupIds = [
    ...new Set(
      columnRows(listed, () => false)
        .filter((row) => row.isGroup)
        .map((row) => row.column.id)
    ),
  ]
  const allCollapsed =
    groupIds.length > 0 && groupIds.every((id) => collapsed.has(id))
  const canGroup =
    grouping && grid.getAllLeafColumns().some((column) => column.getCanPivot())
  const areas: PanelArea[] = !canGroup
    ? []
    : pivotMode
      ? ["rows", "columns", "values"]
      : ["rows", "aggregations"]
  const hideable = listed.filter((column) => column.getCanHide())
  const shown = hideable.filter((column) => column.getIsVisible()).length

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes,
    })
  )
  const rowOf = (key: unknown) => rows.find((row) => row.key === key)
  const drag = active?.data.current as ColumnDrag | undefined
  const activeRow = rowOf(drag?.rowKey)
  const name = (source: Active) =>
    columnLabel(
      grid.getColumn(
        (source.data.current as ColumnDrag | undefined)?.columnId ?? ""
      )
    )
  const announce = (source: Active, over: Over | null, moved: boolean) => {
    const from = source.data.current as ColumnDrag | undefined
    const to = over?.data.current as DropData | undefined
    const column = name(source)
    if (to?.area) {
      const place = { column, area: areaLabel(grid, to.area) }
      return moved ? text.pivotPanelDropped(place) : text.pivotPanelOver(place)
    }
    if (from?.from) {
      return to
        ? text.pivotPanelDropped({ column, area: areaLabel(grid, null) })
        : text.pivotPanelCancelled({ column })
    }
    const keys = rows.map((row) => row.key)
    const at = {
      column,
      position: keys.indexOf(String((over ?? source).id)) + 1,
      count: keys.length,
    }
    if (!over) return text.columnNotOver(at)
    return moved ? text.columnMoved(at) : text.columnOver(at)
  }
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      text.columnPickedUp({
        column: name(active),
        position: rows.findIndex((row) => row.key === active.id) + 1,
        count: rows.length,
      }),
    onDragOver: ({ active, over }) => announce(active, over, false),
    onDragEnd: ({ active, over }) => announce(active, over, true),
    onDragCancel: ({ active }) =>
      text.columnMoveCancelled({ column: name(active) }),
  }

  // moves each row to where the drop would put it, groups with their columns
  const strategy: SortingStrategy = ({
    rects,
    activeIndex,
    overIndex,
    index,
  }) => {
    const source = rows[activeIndex]
    const target = rows[overIndex]
    const row = rows[index]
    if (pivotMode || !source || !target || !row) return null
    const moved = movedOrder(grid, source, target)
    if (!moved) return null
    const position = new Map(moved.order.map((id, at) => [id, at]))
    const slots = listed.flatMap((column, at) =>
      column.getIsPinned() === moved.pinned ? [at] : []
    )
    const sorted = slots
      .map((at) => listed[at]!)
      .sort((a, b) => position.get(a.id)! - position.get(b.id)!)
    const next = [...listed]
    slots.forEach((slot, at) => {
      next[slot] = sorted[at]!
    })
    const to = columnRows(next, (id) => !query && collapsed.has(id)).findIndex(
      (item) => item.key === row.key
    )
    const before = rects[index]
    const after = rects[to]
    if (!before || !after) return null
    return { x: 0, y: after.top - before.top, scaleX: 1, scaleY: 1 }
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActive(null)
    const from = active.data.current as ColumnDrag | undefined
    const to = over?.data.current as DropData | undefined
    if (!from || !over || !to) return
    if (to.area) {
      const index = to.columnId
        ? areaIds(grid, to.area).indexOf(to.columnId)
        : undefined
      const columns = rowOf(from.rowKey)?.leaves ?? [
        grid.getColumn(from.columnId),
      ]
      for (const column of columns) {
        if (column?.getCanPivot()) {
          placeColumn(grid, column.id, from.from, to.area, index)
        }
      }
      return
    }
    if (from.from) {
      placeColumn(grid, from.columnId, from.from, null)
      return
    }
    const source = rowOf(from.rowKey)
    const target = rowOf(over.id)
    const moved =
      !pivotMode && source && target && movedOrder(grid, source, target)
    if (!moved) return
    const { pinned, order } = moved
    if (pinned) grid.setColumnPinning((old) => ({ ...old, [pinned]: order }))
    else grid.setColumnOrder(order)
  }

  const setVisible = (columns: AnyColumn[], visible: boolean) =>
    grid.setColumnVisibility((old) => ({
      ...old,
      ...Object.fromEntries(columns.map((column) => [column.id, visible])),
    }))
  const toggleGroup = (id: string) =>
    setCollapsed((old) => {
      const next = new Set(old)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={collisionDetection}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: text.columnsPanelMoveInstructions,
        },
      }}
      onDragStart={({ active }) => setActive(active)}
      onDragCancel={() => setActive(null)}
      onDragEnd={onDragEnd}
    >
      <div
        className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        // Escape cancels the drag, not the side panel.
        onKeyDown={(event) => {
          if (active && event.key === "Escape") event.stopPropagation()
        }}
      >
        {canGroup ? (
          <label className="flex h-12 flex-none cursor-pointer items-center gap-2 border-b border-border px-3 font-medium">
            <Switch
              aria-label={text.pivotPanelMode}
              checked={pivotMode}
              onCheckedChange={(checked) => grid.togglePivotMode(checked)}
            />
            <span aria-hidden>{text.pivotPanelMode}</span>
          </label>
        ) : null}
        <div className="flex flex-none items-center gap-2 px-3 pt-3 pb-2">
          {groupIds.length ? (
            <GroupToggle
              label={text.columnsPanelToggleGroups}
              expanded={!allCollapsed}
              onToggle={() =>
                setCollapsed(new Set(allCollapsed ? [] : groupIds))
              }
            />
          ) : null}
          {pivotMode ? null : (
            <Checkbox
              aria-label={text.columnsPanelToggleAll}
              checked={hideable.length > 0 && shown === hideable.length}
              indeterminate={shown > 0 && shown < hideable.length}
              disabled={hideable.length === 0}
              onCheckedChange={(checked) => setVisible(hideable, checked)}
            />
          )}
          <Input
            type="search"
            aria-label={text.columnsPanelSearch}
            placeholder={text.columnsPanelSearch}
            className="min-w-0 flex-1"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {rows.length ? (
          <SortableContext
            items={rows.map((row) => row.key)}
            strategy={strategy}
          >
            <ul
              aria-label={text.sidePanelColumns}
              className="flex min-h-40 flex-1 basis-0 flex-col overflow-y-auto px-3 pb-2"
            >
              {rows.map((row) => (
                <ColumnItem
                  key={row.key}
                  row={row}
                  grid={grid}
                  hasGroups={groupIds.length > 0}
                  collapsed={!query && collapsed.has(row.column.id)}
                  onToggle={() => toggleGroup(row.column.id)}
                  onVisibleChange={(columns, visible) =>
                    setVisible(columns, visible)
                  }
                />
              ))}
            </ul>
          </SortableContext>
        ) : (
          <p className="flex-1 px-3 py-1 text-muted-foreground">
            {text.columnsPanelNoMatches}
          </p>
        )}
        {areas.map((area) => (
          <AreaList key={area} grid={grid} area={area} />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {active ? (
          <div className="flex h-7 w-fit items-center gap-1 rounded-md border border-border bg-background pe-3 shadow-md">
            <GripVerticalIcon
              aria-hidden
              className="size-4 text-muted-foreground"
            />
            {activeRow ? columnLabel(activeRow.column) : name(active)}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

function GroupToggle({
  label,
  expanded,
  onToggle,
}: {
  label: string
  expanded: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={expanded}
      className="flex size-5 flex-none cursor-pointer items-center justify-center rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary"
      onClick={onToggle}
    >
      <ChevronDownIcon
        aria-hidden
        className={cn("size-4", !expanded && "-rotate-90 rtl:rotate-90")}
      />
    </button>
  )
}

// In Pivot Mode a ticked column is one the pivot uses: numbers as values, others as row groups.
function setInPivot(grid: AnyGrid, column: AnyColumn, used: boolean) {
  if (used) {
    const numeric = column.getDataTypeDefinition().align === "end"
    const area = numeric || !column.getCanGroup() ? "values" : "rows"
    placeColumn(grid, column.id, null, area)
    return
  }
  for (const area of ["rows", "columns", "values"] as const) {
    if (areaIds(grid, area).includes(column.id)) {
      placeColumn(grid, column.id, area, null)
    }
  }
}

function ColumnItem({
  row,
  grid,
  hasGroups,
  collapsed,
  onToggle,
  onVisibleChange,
}: {
  row: ColumnRow
  grid: AnyGrid
  hasGroups: boolean
  collapsed: boolean
  onToggle: () => void
  onVisibleChange: (columns: AnyColumn[], visible: boolean) => void
}) {
  const { column } = row
  const text = grid.getText()
  const label = columnLabel(column)
  const pivotMode = grid.getIsPivotMode()
  const canDrag =
    column.getCanReorder() || row.leaves.some((leaf) => leaf.getCanPivot())
  const {
    setNodeRef,
    setActivatorNodeRef,
    listeners,
    attributes,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: row.key,
    data: {
      columnId: column.id,
      from: null,
      area: null,
      rowKey: row.key,
    } satisfies ColumnDrag & DropData,
    disabled: { draggable: !canDrag },
  })
  const choices = pivotMode
    ? row.leaves
    : row.leaves.filter((leaf) => leaf.getCanHide())
  const isOn = (leaf: AnyColumn) =>
    pivotMode
      ? (["rows", "columns", "values"] as const).some((area) =>
          areaIds(grid, area).includes(leaf.id)
        )
      : leaf.getIsVisible()
  const on = row.leaves.filter(isOn).length
  return (
    <li
      ref={setNodeRef}
      data-slot="data-grid-columns-panel-item"
      data-column-id={column.id}
      data-dragging={isDragging || undefined}
      className={cn(
        "flex h-7 flex-none items-center gap-1.5",
        isDragging && "opacity-50"
      )}
      style={{
        paddingInlineStart: row.depth * 20,
        transform: CSS.Translate.toString(transform),
        transition,
      }}
    >
      {row.isGroup ? (
        <GroupToggle
          label={text[collapsed ? "expandColumnGroup" : "collapseColumnGroup"]({
            column: label,
          })}
          expanded={!collapsed}
          onToggle={onToggle}
        />
      ) : hasGroups ? (
        <span aria-hidden className="w-5 flex-none" />
      ) : null}
      <PanelCheckbox
        label={label}
        checked={on > 0 && on === row.leaves.length}
        indeterminate={on > 0 && on < row.leaves.length}
        disabled={choices.length === 0}
        onCheckedChange={(checked) => {
          if (!pivotMode) onVisibleChange(choices, checked)
          else for (const leaf of choices) setInPivot(grid, leaf, checked)
        }}
      >
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={text.columnsPanelMoveColumn({ column: label })}
          disabled={!canDrag}
          className="flex size-6 flex-none cursor-grab touch-none items-center justify-center rounded-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:invisible"
          {...attributes}
          {...listeners}
        >
          <GripVerticalIcon aria-hidden className="size-4" />
        </button>
      </PanelCheckbox>
    </li>
  )
}

function PanelCheckbox({
  label,
  checked,
  indeterminate,
  disabled,
  onCheckedChange,
  children,
}: {
  label: string
  checked: boolean
  indeterminate?: boolean
  disabled?: boolean
  onCheckedChange: (checked: boolean) => void
  children: ReactNode
}) {
  const id = useId()
  return (
    <>
      <Checkbox
        id={id}
        aria-label={label}
        checked={checked}
        indeterminate={indeterminate}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
      {children}
      <label
        htmlFor={id}
        className={cn("min-w-0 flex-1 truncate", !disabled && "cursor-pointer")}
      >
        {label}
      </label>
    </>
  )
}
