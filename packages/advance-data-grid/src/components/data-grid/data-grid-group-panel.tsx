"use client"

import { SortableContext } from "@dnd-kit/sortable"
import {
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  Rows3Icon,
  XIcon,
} from "lucide-react"

import {
  useGroupChip,
  useGroupPanel,
  type DataGridGroupPanelProps,
} from "@/shared/use-group-panel"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export type { DataGridGroupPanelProps } from "@/shared/use-group-panel"

/** The bar where column headers are dropped to set up Row Grouping. Render it in `DataGridRoot`'s `toolbar`. */
export const DataGridGroupPanel = forwardRef(function DataGridGroupPanel({
  className,
  ref,
  ...props
}: DataGridGroupPanelProps) {
  const panel = useGroupPanel(ref)
  const { grouping, columnOver } = panel
  return (
    <div
      {...panel.panelProps}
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
        <SortableContext {...panel.sortable}>
          <ul className="flex flex-wrap items-center gap-2">
            {grouping.map((columnId) => (
              <GroupChip key={columnId} columnId={columnId} />
            ))}
          </ul>
          <span className="ms-auto flex gap-1">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => panel.toggleAll(true)}
            >
              <ChevronsUpDownIcon aria-hidden />
              {panel.expandAllLabel}
            </Button>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => panel.toggleAll(false)}
            >
              <ChevronsDownUpIcon aria-hidden />
              {panel.collapseAllLabel}
            </Button>
          </span>
        </SortableContext>
      ) : (
        <span className="px-1 text-muted-foreground">{panel.emptyLabel}</span>
      )}
    </div>
  )
})

function GroupChip({ columnId }: { columnId: string }) {
  const { label, isDragging, dropBefore, chipProps, dragProps, removeProps } =
    useGroupChip(columnId)
  return (
    <li
      {...chipProps}
      className={cn(
        "flex items-center rounded-md border border-border bg-muted text-foreground",
        isDragging && "opacity-50",
        dropBefore && "ring-2 ring-primary"
      )}
    >
      <button
        {...dragProps}
        className="h-6 cursor-grab rounded-s-md ps-2 pe-1 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {label}
      </button>
      <Button variant="ghost" size="icon-xs" {...removeProps}>
        <XIcon aria-hidden />
      </Button>
    </li>
  )
}
