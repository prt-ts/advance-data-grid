"use client"

import { DndContext, DragOverlay } from "@dnd-kit/core"
import { SortableContext } from "@dnd-kit/sortable"
import { Subscribe, type RowData } from "@tanstack/react-table"
import {
  CheckIcon,
  GripVerticalIcon,
  PencilIcon,
  StarIcon,
  Trash2Icon,
} from "lucide-react"
import type { ComponentProps, FormEventHandler } from "react"

import type { DataGridInstance } from "@/headless/features"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import {
  useViewsPanel,
  useViewsPanelItem,
  type ViewsPanel,
  type ViewsPanelItem,
} from "@/shared/use-views-panel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridViewsPanelProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
}

/** Saves the current layout as a view, and lists the saved views to switch to, reorder, rename and delete. */
export const DataGridViewsPanel = forwardRef(function DataGridViewsPanel<
  TData extends RowData = RowData,
>({ grid, className, ...props }: DataGridViewsPanelProps<TData>) {
  return (
    <div
      data-slot="data-grid-views-panel"
      className={cn("flex min-h-0 flex-col gap-3 p-3", className)}
      {...props}
    >
      <Subscribe source={grid.store} selector={() => grid.getIsViewChanged()}>
        {() => <Views grid={grid as unknown as AnyDataGrid} />}
      </Subscribe>
    </div>
  )
})

function Views({ grid }: { grid: AnyDataGrid }) {
  const panel = useViewsPanel(grid)
  return (
    <>
      {panel.form ? <NameForm {...panel.form} /> : null}
      {panel.message ? (
        <div role="status" className="flex items-center gap-2">
          <span
            className={cn(
              "min-w-0 flex-1",
              panel.message.retry ? "text-destructive" : "text-muted-foreground"
            )}
          >
            {panel.message.text}
          </span>
          {panel.message.retry ? (
            <Button variant="outline" size="sm" onClick={panel.message.retry}>
              {panel.retryLabel}
            </Button>
          ) : null}
        </div>
      ) : null}
      <DndContext {...panel.dndProps}>
        <SortableContext {...panel.sortable}>
          <ul
            aria-label={panel.listLabel}
            className="flex flex-col gap-0.5"
            onKeyDown={panel.onKeyDown}
          >
            {panel.items.map((item) => (
              <ViewItem key={item.key} item={item} panel={panel} />
            ))}
          </ul>
        </SortableContext>
        <DragOverlay dropAnimation={null}>
          {panel.draggedLabel === undefined ? null : (
            <div className="flex h-7 w-fit items-center gap-1 rounded-md border border-border bg-background pe-3 shadow-md">
              <GripVerticalIcon
                aria-hidden
                className="size-4 text-muted-foreground"
              />
              {panel.draggedLabel}
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </>
  )
}

function ViewItem({
  item,
  panel,
}: {
  item: ViewsPanelItem
  panel: ViewsPanel
}) {
  const { isDragging, itemProps, handleProps } = useViewsPanelItem(item)
  return (
    <li
      {...itemProps}
      className={cn(
        "flex flex-col rounded-md",
        item.buttonProps["aria-pressed"] && "bg-muted",
        isDragging && "opacity-50"
      )}
      onKeyDown={item.onKeyDown}
    >
      {item.rename ? (
        <NameForm
          {...item.rename}
          autoFocus
          className="p-1"
          cancel={{ label: panel.cancelLabel, onClick: item.cancel }}
        />
      ) : (
        <div className="flex items-center pe-1">
          {handleProps ? (
            <button
              {...handleProps}
              className="flex size-6 flex-none cursor-grab touch-none items-center justify-center rounded-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:invisible"
            >
              <GripVerticalIcon aria-hidden className="size-4" />
            </button>
          ) : null}
          <button
            {...item.buttonProps}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-start outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-pressed:font-medium"
          >
            <CheckIcon
              aria-hidden
              className={cn(
                "size-4 flex-none text-primary",
                !item.buttonProps["aria-pressed"] && "invisible"
              )}
            />
            <span className="truncate">{item.name}</span>{" "}
            {item.changes ? (
              <span className="ms-auto flex-none text-xs font-normal text-muted-foreground">
                {panel.changedLabel}
              </span>
            ) : null}
          </button>
          {item.makeDefault ? (
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={item.makeDefault.label}
              aria-pressed={item.makeDefault.pressed}
              title={item.makeDefault.label}
              onClick={item.makeDefault.onClick}
            >
              <StarIcon
                className={cn(
                  item.makeDefault.pressed && "fill-primary text-primary"
                )}
              />
            </Button>
          ) : null}
          {item.actions ? (
            <>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={item.actions.rename.label}
                title={item.actions.rename.label}
                onClick={item.actions.rename.onClick}
              >
                <PencilIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={item.actions.delete.label}
                title={item.actions.delete.label}
                onClick={item.actions.delete.onClick}
              >
                <Trash2Icon />
              </Button>
            </>
          ) : null}
        </div>
      )}
      {item.confirmDelete ? (
        <div
          role="group"
          aria-label={item.confirmDelete.question}
          className="flex flex-wrap items-center gap-2 px-2 pb-2"
        >
          <span className="w-full" style={{ overflowWrap: "break-word" }}>
            {item.confirmDelete.question}
          </span>
          <Button
            autoFocus
            variant="destructive"
            size="sm"
            onClick={item.confirmDelete.onClick}
          >
            {item.confirmDelete.label}
          </Button>
          <Button variant="ghost" size="sm" onClick={item.cancel}>
            {panel.cancelLabel}
          </Button>
        </div>
      ) : null}
      {item.changes && !item.rename && !item.confirmDelete ? (
        <div className="flex flex-wrap gap-1 px-2 pb-2">
          {item.changes.save ? (
            <Button
              variant="outline"
              size="sm"
              onClick={item.changes.save.onClick}
            >
              {item.changes.save.label}
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            onClick={item.changes.discard.onClick}
          >
            {item.changes.discard.label}
          </Button>
        </div>
      ) : null}
    </li>
  )
}

function NameForm({
  inputProps,
  placeholder,
  error,
  errorId,
  disabled,
  submitLabel,
  onSubmit,
  cancel,
  autoFocus,
  className,
}: {
  inputProps: ComponentProps<"input">
  placeholder?: string
  error?: string
  errorId: string
  disabled: boolean
  submitLabel: string
  onSubmit: FormEventHandler
  cancel?: { label: string; onClick: () => void }
  autoFocus?: boolean
  className?: string
}) {
  return (
    <form
      className={cn("flex flex-wrap items-center gap-2", className)}
      onSubmit={onSubmit}
    >
      <Input
        {...inputProps}
        autoFocus={autoFocus}
        placeholder={placeholder}
        className={cn("h-7 min-w-0", cancel ? "w-full" : "flex-1")}
      />
      <Button type="submit" size="sm" disabled={disabled}>
        {submitLabel}
      </Button>
      {cancel ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={cancel.onClick}
        >
          {cancel.label}
        </Button>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="w-full text-xs text-destructive"
        >
          {error}
        </p>
      ) : null}
    </form>
  )
}
