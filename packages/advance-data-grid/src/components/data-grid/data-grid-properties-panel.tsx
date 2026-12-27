"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import {
  ChevronsDownUp,
  ChevronsUpDown,
  Columns3,
  FoldHorizontal,
  FunnelX,
  RotateCcw,
  Ungroup,
  UnfoldHorizontal,
  MoveHorizontal,
  X,
} from "lucide-react"
import { useId, type ReactNode } from "react"

import type { DataGridPropertyItem } from "@/headless/grid-properties-feature"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import { getItemIcon } from "@/shared/use-column-menu"
import {
  usePropertiesPanel,
  type DataGridPropertiesPanelProps,
} from "@/shared/use-properties-panel"

export type { DataGridPropertiesPanelProps } from "@/shared/use-properties-panel"

/** Lets users change how the Grid looks and works: density, stripes, totals, expand all and more. */
export const DataGridPropertiesPanel = forwardRef(
  function DataGridPropertiesPanel<TData extends RowData = RowData>({
    grid,
    className,
    ...props
  }: DataGridPropertiesPanelProps<TData>) {
    return (
      <div
        data-slot="data-grid-properties-panel"
        className={cn("flex flex-col", className)}
        {...props}
      >
        <Subscribe source={grid.store}>
          {() => <Sections grid={grid as unknown as AnyDataGrid} />}
        </Subscribe>
      </div>
    )
  }
)

const actionIcons: Record<string, ReactNode> = {
  expandAll: <ChevronsUpDown />,
  collapseAll: <ChevronsDownUp />,
  expandColumnGroups: <UnfoldHorizontal />,
  collapseColumnGroups: <FoldHorizontal />,
  fitColumns: <MoveHorizontal />,
  clearSorting: <X />,
  clearFilters: <FunnelX />,
  clearGrouping: <Ungroup />,
  resetColumns: <Columns3 />,
  resetGrid: <RotateCcw />,
}

function Sections({ grid }: { grid: AnyDataGrid }) {
  const id = useId()
  const { sections, reset } = usePropertiesPanel(grid)
  return (
    <>
      {sections.map(({ id: section, heading, actions, settings }, index) => (
        <div
          key={section}
          role="group"
          aria-labelledby={`${id}-${index}`}
          className="flex flex-col gap-2 border-b border-border p-3"
        >
          <h3 id={`${id}-${index}`} className="font-medium">
            {heading}
          </h3>
          {actions.length ? (
            <div className="-mx-2 flex flex-col">
              {actions.map((item) => (
                <Button
                  key={item.id}
                  variant="ghost"
                  size="sm"
                  className="h-auto min-h-7 justify-start px-2 py-1 text-start font-normal whitespace-normal"
                  disabled={item.disabled}
                  onClick={item.onSelect}
                >
                  <span
                    aria-hidden
                    className="flex size-4 flex-none items-center justify-center text-muted-foreground [&_svg]:size-4"
                  >
                    {item.icon ?? getItemIcon(actionIcons, item.id)}
                  </span>
                  {item.label}
                </Button>
              ))}
            </div>
          ) : null}
          {settings.map((item) => (
            <Setting key={item.id} item={item} />
          ))}
        </div>
      ))}
      <Button
        variant="ghost"
        size="sm"
        className="m-3 self-start"
        disabled={reset.disabled}
        onClick={reset.onClick}
      >
        {reset.label}
      </Button>
    </>
  )
}

function Setting({
  item,
}: {
  item: Exclude<DataGridPropertyItem, { kind: "action" }>
}) {
  const id = useId()
  return (
    <div className="flex min-h-7 items-center justify-between gap-2">
      <label
        id={`${id}-label`}
        htmlFor={id}
        className={cn("min-w-0", item.disabled && "opacity-50")}
      >
        {item.label}
      </label>
      {item.kind === "switch" ? (
        <Switch
          id={id}
          aria-labelledby={`${id}-label`}
          checked={item.checked}
          disabled={item.disabled}
          onCheckedChange={(checked) => item.onCheckedChange(checked)}
        />
      ) : (
        <NativeSelect
          id={id}
          size="sm"
          className="w-28 flex-none"
          value={item.value}
          disabled={item.disabled}
          onChange={(event) => item.onValueChange(event.target.value)}
        >
          {item.options.map(({ value, label }) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )}
    </div>
  )
}
