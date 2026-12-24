"use client"

import { useDndContext, useDroppable } from "@dnd-kit/core"
import {
  horizontalListSortingStrategy,
  SortableContext,
  useSortable,
} from "@dnd-kit/sortable"
import {
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  Rows3Icon,
  XIcon,
} from "lucide-react"
import { CSS } from "@dnd-kit/utilities"
import { useContext, useEffect, type ComponentProps } from "react"

import { useGridContext } from "@/components/data-grid/data-grid-context"
import {
  columnLabel,
  groupChipDragId,
  groupPanelDropId,
  isColumnDrag,
  isGroupChipDrag,
  useGroupPanelPresence,
  type GroupChipDragData,
  type GroupPanelDropData,
} from "@/components/data-grid/data-grid-dnd"
import {
  MotionContext,
  motionDuration,
  motionEasing,
  prefersReducedMotion,
} from "@/components/data-grid/data-grid-motion"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useMergedRef } from "@/lib/use-merged-ref"
import { forwardRef } from "@/lib/forward-ref"

export type DataGridGroupPanelProps = Omit<ComponentProps<"div">, "role">

// Only column and chip drags may land here (rows stay among rows).
const isOtherDrag = (dragged: unknown) =>
  dragged !== undefined && !isColumnDrag(dragged) && !isGroupChipDrag(dragged)

/** The bar where column headers are dropped to set up Row Grouping. Render it in `DataGridRoot`'s `toolbar`. */
export const DataGridGroupPanel = forwardRef(function DataGridGroupPanel({
  className,
  ref,
  ...props
}: DataGridGroupPanelProps) {
  const grid = useGridContext("DataGridGroupPanel")
  const text = grid.getText()
  const { register } = useGroupPanelPresence()
  useEffect(register, [register])
  const columnsById = grid.getAllFlatColumnsById()
  const grouping = grid.atoms.grouping
    .get()
    .filter((columnId) => columnsById[columnId])
  const dragged = useDndContext().active?.data.current
  const { setNodeRef, isOver } = useDroppable({
    id: groupPanelDropId,
    data: { type: "group-panel" } satisfies GroupPanelDropData,
    disabled: isOtherDrag(dragged),
  })
  const panelRef = useMergedRef(ref, setNodeRef)
  const columnOver =
    isOver &&
    isColumnDrag(dragged) &&
    Boolean(columnsById[dragged.columnId]?.getCanGroup())

  return (
    <div
      ref={panelRef}
      role="group"
      aria-label={text.groupPanel}
      data-slot="data-grid-group-panel"
      data-over={columnOver || undefined}
      className={cn(
        "flex min-h-10 flex-wrap items-center gap-2 rounded-lg border border-dashed border-border px-2 py-1.5 text-sm",
        columnOver && "border-primary bg-muted",
        className
      )}
      {...props}
    >
      <Rows3Icon
        aria-hidden
        className="size-4 flex-none text-muted-foreground"
      />
      {grouping.length ? (
        <SortableContext
          items={grouping.map(groupChipDragId)}
          strategy={horizontalListSortingStrategy}
        >
          <ul className="flex flex-wrap items-center gap-2">
            {grouping.map((columnId) => (
              <GroupChip key={columnId} columnId={columnId} />
            ))}
          </ul>
          <span className="ms-auto flex gap-1">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => grid.toggleAllRowsExpanded(true)}
            >
              <ChevronsUpDownIcon aria-hidden />
              {text.groupPanelExpandAll}
            </Button>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => grid.toggleAllRowsExpanded(false)}
            >
              <ChevronsDownUpIcon aria-hidden />
              {text.groupPanelCollapseAll}
            </Button>
          </span>
        </SortableContext>
      ) : (
        <span className="px-1 text-muted-foreground">
          {text.groupPanelEmpty}
        </span>
      )}
    </div>
  )
})

function GroupChip({ columnId }: { columnId: string }) {
  const grid = useGridContext("DataGridGroupPanel")
  const label = columnLabel(grid.getAllFlatColumnsById()[columnId])
  const dragged = useDndContext().active?.data.current
  const animates = useContext(MotionContext).enabled && !prefersReducedMotion()
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    isDragging,
    isOver,
    transform,
    transition,
  } = useSortable({
    id: groupChipDragId(columnId),
    data: { type: "group-chip", columnId } satisfies GroupChipDragData,
    disabled: { draggable: false, droppable: isOtherDrag(dragged) },
    // chips step aside live while another chip is dragged
    transition: animates
      ? { duration: motionDuration, easing: motionEasing }
      : null,
  })
  const dropBefore =
    isOver && !isDragging && (isColumnDrag(dragged) || isGroupChipDrag(dragged))

  return (
    <li
      ref={setNodeRef}
      data-slot="data-grid-group-chip"
      data-dragging={isDragging || undefined}
      data-drop-position={dropBefore ? "before" : undefined}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "flex items-center rounded-md border border-border bg-muted text-foreground",
        isDragging && "opacity-50",
        dropBefore && "ring-2 ring-primary"
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        className="h-6 cursor-grab rounded-s-md ps-2 pe-1 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {label}
      </button>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={grid.getText().removeGrouping({ column: label })}
        onClick={() =>
          grid.setGrouping((old) => old.filter((id) => id !== columnId))
        }
        onPointerDown={(event) => event.stopPropagation()}
      >
        <XIcon aria-hidden />
      </Button>
    </li>
  )
}
