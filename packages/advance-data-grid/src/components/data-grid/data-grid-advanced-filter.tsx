"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import { FunnelIcon, ListFilterIcon, PlusIcon, XIcon } from "lucide-react"
import {
  useContext,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from "react"

import {
  createAdvancedFilterGroup,
  type AdvancedFilterCondition,
  type AdvancedFilterGroup,
  type AdvancedFilterModel,
  type AdvancedFilterNode,
} from "@/headless/advanced-filter"
import type { AnyDataGrid } from "@/components/data-grid/data-grid-context"
import type { DataGridInstance, GridColumn } from "@/headless/features"
import {
  getConditionLabel,
  parseFilterOperand,
  getOperandCount,
  type FilterJoin,
} from "@/headless/filter-types"
import { GridContext } from "@/components/data-grid/data-grid-context"
import { columnLabel } from "@/components/data-grid/data-grid-header-filter"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { useMergedRef } from "@/lib/use-merged-ref"
import { forwardRef } from "@/lib/forward-ref"

type Path = number[]
type FocusTarget = { path: Path; part: "column" | "add" }

interface BuilderContext {
  grid: AnyDataGrid
  columns: GridColumn<RowData>[]
  setNode: (path: Path, node: AdvancedFilterNode | null) => void
  insert: (path: Path, node: AdvancedFilterNode) => void
}

function useGrid(gridProp: unknown, part: string): AnyDataGrid {
  const contextGrid = useContext(GridContext)
  const grid = (gridProp ?? contextGrid) as AnyDataGrid | null
  if (!grid)
    throw new Error(`${part} needs a grid prop outside <DataGridRoot>.`)
  return grid
}

function nodeAt(root: AdvancedFilterGroup, path: Path): AdvancedFilterNode {
  let node: AdvancedFilterNode = root
  for (const index of path)
    node = (node as AdvancedFilterGroup).children[index]!
  return node
}

function replaceAt(
  group: AdvancedFilterGroup,
  path: Path,
  node: AdvancedFilterNode | null
): AdvancedFilterGroup {
  const [index, ...rest] = path
  const children = [...group.children]
  if (rest.length === 0) {
    if (node) children[index!] = node
    else children.splice(index!, 1)
  } else {
    children[index!] = replaceAt(
      children[index!] as AdvancedFilterGroup,
      rest,
      node
    )
  }
  return { ...group, children }
}

function newCondition(columns: GridColumn<RowData>[]): AdvancedFilterCondition {
  const column = columns[0]
  const filterType = column?.getFilterTypeDefinition()
  return {
    kind: "condition",
    columnId: column?.id ?? "",
    condition: filterType ? (Object.keys(filterType.conditions)[0] ?? "") : "",
  }
}

const pathKey = (path: Path) => path.join(".")

export interface DataGridAdvancedFilterProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
}

/** The Advanced Filter builder; changes apply as the user edits. */
export const DataGridAdvancedFilter = forwardRef(
  function DataGridAdvancedFilter<TData extends RowData = RowData>({
    grid: gridProp,
    ...props
  }: DataGridAdvancedFilterProps<TData>) {
    const grid = useGrid(gridProp, "DataGridAdvancedFilter")
    return (
      <Subscribe source={grid.atoms.advancedFilter}>
        {(model) => <Builder grid={grid} model={model} {...props} />}
      </Subscribe>
    )
  }
)

const Builder = forwardRef(function Builder({
  grid,
  model,
  className,
  ref,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  grid: AnyDataGrid
  model: AdvancedFilterModel | null
}) {
  const text = grid.getText()
  const root = model ?? createAdvancedFilterGroup()
  const columns = grid.getAdvancedFilterColumns()
  const container = useRef<HTMLDivElement>(null)
  const containerRef = useMergedRef(ref, container)
  // Set before a state change; focused once the change has rendered.
  const pendingFocus = useRef<FocusTarget | null>(null)
  const setFocus = (target: FocusTarget) => {
    pendingFocus.current = target
  }

  useLayoutEffect(() => {
    const focus = pendingFocus.current
    if (!focus) return
    pendingFocus.current = null
    container.current
      ?.querySelector(`[data-advanced-filter-path="${pathKey(focus.path)}"]`)
      ?.querySelector<HTMLElement>(
        `[data-advanced-filter-focus="${focus.part}"]`
      )
      ?.focus()
  })

  function commit(next: AdvancedFilterGroup) {
    grid.setAdvancedFilter(next.children.length ? next : null)
  }

  const context: BuilderContext = {
    grid,
    columns,
    setNode: (path, node) => {
      if (path.length === 0) {
        commit(node as AdvancedFilterGroup)
        return
      }
      commit(replaceAt(root, path, node))
      if (node) return
      // Focus a neighbour of the removed node, or its group's Add condition.
      const parentPath = path.slice(0, -1)
      const index = path.at(-1)!
      const siblings = (nodeAt(root, parentPath) as AdvancedFilterGroup)
        .children.length
      if (siblings > 1) {
        const next = index < siblings - 1 ? index : index - 1
        setFocus({ path: [...parentPath, next], part: "column" })
      } else {
        setFocus({ path: parentPath, part: "add" })
      }
    },
    insert: (groupPath, node) => {
      const group = nodeAt(root, groupPath) as AdvancedFilterGroup
      const updated = { ...group, children: [...group.children, node] }
      commit(groupPath.length ? replaceAt(root, groupPath, updated) : updated)
      const path = [...groupPath, group.children.length]
      setFocus({
        path: node.kind === "group" ? [...path, 0] : path,
        part: "column",
      })
    },
  }

  return (
    <div
      ref={containerRef}
      data-slot="data-grid-advanced-filter"
      className={cn("flex flex-col gap-3", className)}
      {...props}
    >
      <GroupEditor
        context={context}
        group={root}
        path={[]}
        label={text.advancedFilter}
      />
      <Button
        variant="ghost"
        size="sm"
        className="self-end"
        disabled={!model}
        onClick={() => {
          grid.setAdvancedFilter(null)
          setFocus({ path: [], part: "add" })
        }}
      >
        {text.advancedFilterClear}
      </Button>
    </div>
  )
})

function GroupEditor({
  context,
  group,
  path,
  label,
  onRemove,
}: {
  context: BuilderContext
  group: AdvancedFilterGroup
  path: Path
  label: string
  onRemove?: () => void
}) {
  const text = context.grid.getText()
  const nested = path.length > 0
  return (
    <div
      role="group"
      aria-label={label}
      data-advanced-filter-path={pathKey(path)}
      className={cn(
        "flex flex-col gap-2",
        nested && "rounded-xl border border-border p-2 ps-3"
      )}
    >
      <div className="flex items-center gap-2">
        <NativeSelect
          aria-label={text.advancedFilterMatch}
          size="sm"
          className="w-32"
          value={group.join}
          onChange={(event) =>
            context.setNode(path, {
              ...group,
              join: event.target.value as FilterJoin,
            })
          }
        >
          <NativeSelectOption value="and">
            {text.advancedFilterAnd}
          </NativeSelectOption>
          <NativeSelectOption value="or">
            {text.advancedFilterOr}
          </NativeSelectOption>
        </NativeSelect>
        {onRemove ? (
          <Button
            variant="ghost"
            size="sm"
            className="ms-auto"
            onClick={onRemove}
          >
            <XIcon aria-hidden="true" />
            {text.advancedFilterRemoveGroup}
          </Button>
        ) : null}
      </div>
      {group.children.length === 0 ? (
        <p className="text-muted-foreground">{text.advancedFilterEmpty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {group.children.map((child, index) => {
            const childPath = [...path, index]
            const remove = () => context.setNode(childPath, null)
            return (
              <li key={index}>
                {child.kind === "group" ? (
                  <GroupEditor
                    context={context}
                    group={child}
                    path={childPath}
                    label={text.advancedFilterGroup({ index: index + 1 })}
                    onRemove={remove}
                  />
                ) : (
                  <ConditionEditor
                    context={context}
                    condition={child}
                    path={childPath}
                    label={text.advancedFilterCondition({ index: index + 1 })}
                    onRemove={remove}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          data-advanced-filter-focus="add"
          disabled={!context.columns.length}
          onClick={() => context.insert(path, newCondition(context.columns))}
        >
          <PlusIcon aria-hidden="true" />
          {text.advancedFilterAddCondition}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!context.columns.length}
          onClick={() =>
            context.insert(
              path,
              createAdvancedFilterGroup("and", [newCondition(context.columns)])
            )
          }
        >
          <PlusIcon aria-hidden="true" />
          {text.advancedFilterAddGroup}
        </Button>
      </div>
    </div>
  )
}

function ConditionEditor({
  context,
  condition,
  path,
  label,
  onRemove,
}: {
  context: BuilderContext
  condition: AdvancedFilterCondition
  path: Path
  label: string
  onRemove: () => void
}) {
  const text = context.grid.getText()
  const column = context.columns.find((c) => c.id === condition.columnId)
  const filterType = column?.getFilterTypeDefinition()
  const count = filterType
    ? getOperandCount(filterType, condition.condition)
    : 0
  const labels =
    count === 2
      ? [text.advancedFilterFrom, text.advancedFilterTo]
      : [text.advancedFilterValue]
  const values = condition.values ?? []
  const update = (next: AdvancedFilterCondition) => context.setNode(path, next)

  function changeColumn(columnId: string) {
    const nextType = context.columns
      .find((c) => c.id === columnId)
      ?.getFilterTypeDefinition()
    if (!nextType) return
    const keep =
      nextType === filterType ||
      (nextType.inputType === filterType?.inputType &&
        !!nextType.conditions[condition.condition])
    update(
      keep
        ? { ...condition, columnId }
        : {
            kind: "condition",
            columnId,
            condition: Object.keys(nextType.conditions)[0] ?? "",
          }
    )
  }

  function setValue(index: number, input: string) {
    const next = [...values]
    next[index] = parseFilterOperand(input, filterType)
    update({ ...condition, values: next })
  }

  return (
    <div
      role="group"
      aria-label={label}
      data-advanced-filter-path={pathKey(path)}
      className="flex flex-wrap items-center gap-2"
    >
      <NativeSelect
        aria-label={text.advancedFilterColumn}
        size="sm"
        className="w-36"
        data-advanced-filter-focus="column"
        value={condition.columnId}
        onChange={(event) => changeColumn(event.target.value)}
      >
        {column ? null : <NativeSelectOption value={condition.columnId} />}
        {context.columns.map((c) => (
          <NativeSelectOption key={c.id} value={c.id}>
            {columnLabel(c)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <NativeSelect
        aria-label={text.advancedFilterOperator}
        size="sm"
        className="w-40"
        value={condition.condition}
        onChange={(event) =>
          update({ ...condition, condition: event.target.value })
        }
      >
        {Object.entries(filterType?.conditions ?? {}).map(
          ([name, definition]) => (
            <NativeSelectOption key={name} value={name}>
              {getConditionLabel(definition, text)}
            </NativeSelectOption>
          )
        )}
      </NativeSelect>
      {labels.slice(0, count).map((inputLabel, index) => (
        <Input
          key={inputLabel}
          aria-label={inputLabel}
          type={filterType?.inputType}
          className="h-7 w-32"
          value={values[index] == null ? "" : String(values[index])}
          onChange={(event) => setValue(index, event.target.value)}
        />
      ))}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={text.advancedFilterRemoveCondition}
        onClick={onRemove}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  )
}

export interface DataGridAdvancedFilterButtonProps<
  TData extends RowData = RowData,
> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
  /** Replaces the popup's content; the Advanced Filter builder by default. */
  children?: ReactNode
  /** Shows only the icon, with the label in a tooltip. */
  iconOnly?: boolean
  className?: string
}

/** A button, marked while the Advanced Filter filters rows, that opens the builder. */
export function DataGridAdvancedFilterButton<TData extends RowData = RowData>({
  grid: gridProp,
  children,
  iconOnly = false,
  className,
}: DataGridAdvancedFilterButtonProps<TData>) {
  const grid = useGrid(gridProp, "DataGridAdvancedFilterButton")
  return (
    <Subscribe source={grid.atoms.advancedFilter}>
      {() => {
        const text = grid.getText()
        const filtered = grid.getIsAdvancedFiltered()
        const Icon = filtered ? FunnelIcon : ListFilterIcon
        const label = filtered
          ? text.advancedFilterFiltered
          : text.advancedFilter
        const trigger = (
          <PopoverTrigger
            render={
              <Button
                variant="outline"
                size={iconOnly ? "icon" : "default"}
                aria-label={label}
                data-filtered={filtered || undefined}
                data-slot="data-grid-advanced-filter-button"
                className={cn("data-filtered:text-primary", className)}
              />
            }
          >
            <Icon
              aria-hidden="true"
              className={cn(filtered && "fill-current")}
            />
            {iconOnly ? null : text.advancedFilter}
          </PopoverTrigger>
        )
        return (
          <Popover>
            {iconOnly ? (
              <Tooltip>
                <TooltipTrigger render={trigger} />
                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            ) : (
              trigger
            )}
            <PopoverContent
              aria-label={text.advancedFilter}
              align={iconOnly ? "end" : "start"}
              className="w-auto max-w-[calc(100vw-2rem)] p-3"
            >
              {children ?? <DataGridAdvancedFilter grid={grid} />}
            </PopoverContent>
          </Popover>
        )
      }}
    </Subscribe>
  )
}
