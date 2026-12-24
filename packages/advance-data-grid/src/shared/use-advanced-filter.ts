"use client"

import type { RowData } from "@tanstack/react-table"
import { useLayoutEffect, useRef, type ComponentProps } from "react"

import {
  createAdvancedFilterGroup,
  type AdvancedFilterCondition,
  type AdvancedFilterGroup,
  type AdvancedFilterModel,
  type AdvancedFilterNode,
} from "@/headless/advanced-filter"
import type { GridColumn } from "@/headless/features"
import {
  getConditionLabel,
  parseFilterOperand,
  getOperandCount,
} from "@/headless/filter-types"
import { columnLabel } from "@/shared/column-label"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import { useMergedRef } from "@/lib/use-merged-ref"

export type Path = number[]
type FocusTarget = { path: Path; part: "column" | "add" }

export interface AdvancedFilterContext {
  grid: AnyDataGrid
  columns: GridColumn<RowData>[]
  setNode: (path: Path, node: AdvancedFilterNode | null) => void
  insert: (path: Path, node: AdvancedFilterNode) => void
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

export const pathKey = (path: Path) => path.join(".")

/** The Advanced Filter builder's edits, and where focus goes after each. */
export function useAdvancedFilter(
  grid: AnyDataGrid,
  model: AdvancedFilterModel | null,
  ref: ComponentProps<"div">["ref"]
) {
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

  const context: AdvancedFilterContext = {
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

  return {
    containerRef,
    context,
    rootGroup: {
      context,
      group: root,
      path: [] as Path,
      label: text.advancedFilter,
    },
    clear: {
      label: text.advancedFilterClear,
      disabled: !model,
      onClick: () => {
        grid.setAdvancedFilter(null)
        setFocus({ path: [], part: "add" })
      },
    },
  }
}

export interface GroupEditorProps {
  context: AdvancedFilterContext
  group: AdvancedFilterGroup
  path: Path
  label: string
  onRemove?: () => void
}

/** One AND/OR group: its join, its children and the buttons that add to it. */
export function getGroupEditor({ context, group, path }: GroupEditorProps) {
  const text = context.grid.getText()
  const disabled = !context.columns.length
  return {
    join: {
      label: text.advancedFilterMatch,
      value: group.join,
      options: [
        { value: "and", label: text.advancedFilterAnd },
        { value: "or", label: text.advancedFilterOr },
      ],
      onChange: (join: string) =>
        context.setNode(path, { ...group, join: join === "or" ? "or" : "and" }),
    },
    removeLabel: text.advancedFilterRemoveGroup,
    emptyText: text.advancedFilterEmpty,
    children: group.children.map((child, index) => {
      const props = {
        context,
        path: [...path, index],
        onRemove: () => context.setNode([...path, index], null),
      }
      return child.kind === "group"
        ? {
            kind: child.kind,
            props: {
              ...props,
              group: child,
              label: text.advancedFilterGroup({ index: index + 1 }),
            },
          }
        : {
            kind: child.kind,
            props: {
              ...props,
              condition: child,
              label: text.advancedFilterCondition({ index: index + 1 }),
            },
          }
    }),
    addCondition: {
      label: text.advancedFilterAddCondition,
      disabled,
      onClick: () => context.insert(path, newCondition(context.columns)),
    },
    addGroup: {
      label: text.advancedFilterAddGroup,
      disabled,
      onClick: () =>
        context.insert(
          path,
          createAdvancedFilterGroup("and", [newCondition(context.columns)])
        ),
    },
  }
}

export interface ConditionEditorProps {
  context: AdvancedFilterContext
  condition: AdvancedFilterCondition
  path: Path
  label: string
  onRemove: () => void
}

/** One condition: its column, operator and values. */
export function getConditionEditor({
  context,
  condition,
  path,
}: ConditionEditorProps) {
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

  return {
    column: {
      label: text.advancedFilterColumn,
      value: condition.columnId,
      options: [
        ...(column ? [] : [{ value: condition.columnId, label: "" }]),
        ...context.columns.map((c) => ({ value: c.id, label: columnLabel(c) })),
      ],
      onChange: changeColumn,
    },
    operator: {
      label: text.advancedFilterOperator,
      value: condition.condition,
      options: Object.entries(filterType?.conditions ?? {}).map(
        ([value, definition]) => ({
          value,
          label: getConditionLabel(definition, text),
        })
      ),
      onChange: (next: string) => update({ ...condition, condition: next }),
    },
    inputs: labels.slice(0, count).map((inputLabel, index) => ({
      label: inputLabel,
      type: filterType?.inputType,
      value: values[index] == null ? "" : String(values[index]),
      onChange: (next: string) => setValue(index, next),
    })),
    removeLabel: text.advancedFilterRemoveCondition,
  }
}
