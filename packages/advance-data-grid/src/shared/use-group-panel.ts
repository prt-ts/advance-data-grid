"use client"

import { useDndContext, useDroppable } from "@dnd-kit/core"
import { horizontalListSortingStrategy, useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import {
  useContext,
  useEffect,
  type ComponentProps,
  type PointerEvent,
} from "react"

import { useMergedRef } from "@/lib/use-merged-ref"
import { columnLabel } from "@/shared/column-label"
import { useGridContext } from "@/shared/data-grid-context"
import {
  groupChipDragId,
  groupPanelDropId,
  isColumnDrag,
  isGroupChipDrag,
  useGroupPanelPresence,
  type GroupChipDragData,
  type GroupPanelDropData,
} from "@/shared/data-grid-dnd"
import {
  MotionContext,
  motionDuration,
  motionEasing,
  prefersReducedMotion,
} from "@/shared/data-grid-motion"

export type DataGridGroupPanelProps = Omit<ComponentProps<"div">, "role">

// Only column and chip drags may land here (rows stay among rows).
const isOtherDrag = (dragged: unknown) =>
  dragged !== undefined && !isColumnDrag(dragged) && !isGroupChipDrag(dragged)

/** The Group Panel: the grouped columns, and the drop target for column headers. */
export function useGroupPanel(ref: ComponentProps<"div">["ref"]) {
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

  return {
    panelProps: {
      ref: panelRef,
      role: "group",
      "aria-label": text.groupPanel,
      "data-slot": "data-grid-group-panel",
      "data-over": columnOver || undefined,
    },
    columnOver,
    grouping,
    sortable: {
      items: grouping.map(groupChipDragId),
      strategy: horizontalListSortingStrategy,
    },
    emptyLabel: text.groupPanelEmpty,
    expandAllLabel: text.groupPanelExpandAll,
    collapseAllLabel: text.groupPanelCollapseAll,
    toggleAll: (expanded: boolean) => grid.toggleAllRowsExpanded(expanded),
  }
}

/** One grouped column in the Group Panel. */
export function useGroupChip(columnId: string) {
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

  return {
    label,
    isDragging,
    dropBefore,
    chipProps: {
      ref: setNodeRef,
      "data-slot": "data-grid-group-chip",
      "data-dragging": isDragging || undefined,
      "data-drop-position": dropBefore ? "before" : undefined,
      style: { transform: CSS.Translate.toString(transform), transition },
    },
    dragProps: {
      ref: setActivatorNodeRef,
      type: "button",
      ...attributes,
      ...listeners,
    } as const,
    removeProps: {
      "aria-label": grid.getText().removeGrouping({ column: label }),
      onClick: () =>
        grid.setGrouping((old) => old.filter((id) => id !== columnId)),
      onPointerDown: (event: PointerEvent) => event.stopPropagation(),
    },
  }
}
