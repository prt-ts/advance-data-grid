import {
  isConditionComplete,
  type FilterCondition,
  type FilterJoin,
  type FilterTypeDefinition,
} from "@/headless/filter-types"

/** One condition on one column, e.g. Stock greater than 10. */
export interface AdvancedFilterCondition extends FilterCondition {
  kind: "condition"
  columnId: string
}

/** Conditions and nested groups joined by AND or OR. */
export interface AdvancedFilterGroup {
  kind: "group"
  join: FilterJoin
  children: AdvancedFilterNode[]
}

export type AdvancedFilterNode = AdvancedFilterCondition | AdvancedFilterGroup

/** The Advanced Filter as stored in `advancedFilter` state: a root group. Plain JSON. */
export type AdvancedFilterModel = AdvancedFilterGroup

/** Gives a column's filter type, or undefined when the column can't be filtered. */
export type AdvancedFilterColumnResolver = (
  columnId: string
) => FilterTypeDefinition | undefined

/** Whether a row passes; reads cell values through `getValue`. */
export type AdvancedFilterMatcher = (
  getValue: (columnId: string) => unknown
) => boolean

export function createAdvancedFilterGroup(
  join: FilterJoin = "and",
  children: AdvancedFilterNode[] = []
): AdvancedFilterGroup {
  return { kind: "group", join, children }
}

export function isAdvancedFilterModel(
  value: unknown
): value is AdvancedFilterModel {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as AdvancedFilterGroup).kind === "group" &&
    Array.isArray((value as AdvancedFilterGroup).children)
  )
}

/**
 * Compiles a model into a row matcher, or `null` when nothing would be filtered.
 * Incomplete conditions, unknown columns and empty groups are ignored.
 */
export function compileAdvancedFilter(
  model: AdvancedFilterNode | null | undefined,
  resolveColumn: AdvancedFilterColumnResolver
): AdvancedFilterMatcher | null {
  if (!model) return null
  if (model.kind === "condition") {
    const filterType = resolveColumn(model.columnId)
    if (!filterType || !isConditionComplete(filterType, model)) return null
    const definition = filterType.conditions[model.condition]!
    const operands = (model.values ?? [])
      .slice(0, definition.operandCount ?? 1)
      .map((operand) => filterType.parse(operand))
    const { columnId } = model
    return (getValue) =>
      definition.test(filterType.parse(getValue(columnId)), operands)
  }
  if (!Array.isArray(model.children)) return null
  const matchers = model.children
    .map((child) => compileAdvancedFilter(child, resolveColumn))
    .filter((matcher): matcher is AdvancedFilterMatcher => matcher !== null)
  if (!matchers.length) return null
  if (matchers.length === 1) return matchers[0]!
  return model.join === "or"
    ? (getValue) => matchers.some((matches) => matches(getValue))
    : (getValue) => matchers.every((matches) => matches(getValue))
}

/** The model without incomplete conditions, unknown columns and empty groups; `null` when nothing is left. */
export function getActiveAdvancedFilter(
  model: AdvancedFilterModel | null | undefined,
  resolveColumn: AdvancedFilterColumnResolver
): AdvancedFilterModel | null {
  const prune = (node: AdvancedFilterNode): AdvancedFilterNode | null => {
    if (node.kind === "condition") {
      const filterType = resolveColumn(node.columnId)
      return filterType && isConditionComplete(filterType, node) ? node : null
    }
    const children = (node.children ?? [])
      .map(prune)
      .filter((child): child is AdvancedFilterNode => child !== null)
    return children.length ? { ...node, children } : null
  }
  return model ? (prune(model) as AdvancedFilterModel | null) : null
}
