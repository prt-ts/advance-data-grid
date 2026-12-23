import type { DataGridText } from "@/headless/grid-text"

export type FilterOperand = string | number | boolean | null

export interface FilterCondition {
  /** A condition name from the column's filter type, e.g. `"contains"`. */
  condition: string
  /** The condition's operands; `between` takes two. */
  values?: FilterOperand[]
}

export type FilterJoin = "and" | "or"

/** A Condition Filter as stored in `columnFilters` state. Plain JSON. */
export interface ConditionFilterModel {
  kind: "condition"
  join: FilterJoin
  conditions: FilterCondition[]
}

export interface ConditionDefinition<TComparable = unknown> {
  label: string
  /** Text table key that translates `label` (built-in conditions). */
  textKey?: keyof DataGridText
  /** How many values the user enters; 1 when omitted. */
  operandCount?: 0 | 1 | 2
  /** `value` and `operands` are already parsed by the filter type; blank is `null`. */
  test: (value: TComparable | null, operands: TComparable[]) => boolean
}

export interface FilterTypeDefinition<TComparable = unknown> {
  /** Turns a cell value or an operand into a comparable value; `null` when blank. */
  parse: (value: unknown) => TComparable | null
  /** The HTML input type the Condition Filter uses for operands. */
  inputType: "text" | "number" | "date" | "datetime-local"
  /** Offered conditions in display order; the first is the default. */
  conditions: Record<string, ConditionDefinition<TComparable>>
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- registry mixes comparable types
export type FilterTypeRegistry = Record<string, FilterTypeDefinition<any>>

const isBlank = (value: unknown) =>
  value === null || value === undefined || value === ""

const blank = {
  textKey: "filterConditionBlank",
  label: "Empty",
  operandCount: 0,
  test: (v) => v === null,
} satisfies ConditionDefinition
const notBlank = {
  textKey: "filterConditionNotBlank",
  label: "Not empty",
  operandCount: 0,
  test: (v) => v !== null,
} satisfies ConditionDefinition

const textConditions: Record<string, ConditionDefinition<string>> = {
  contains: {
    textKey: "filterConditionContains",
    label: "Contains",
    test: (v, [o]) => v !== null && v.includes(o!),
  },
  notContains: {
    textKey: "filterConditionNotContains",
    label: "Doesn't contain",
    test: (v, [o]) => v === null || !v.includes(o!),
  },
  equals: {
    textKey: "filterConditionEquals",
    label: "Equals",
    test: (v, [o]) => v === o,
  },
  notEqual: {
    textKey: "filterConditionNotEqual",
    label: "Doesn't equal",
    test: (v, [o]) => v !== o,
  },
  startsWith: {
    textKey: "filterConditionStartsWith",
    label: "Starts with",
    test: (v, [o]) => v !== null && v.startsWith(o!),
  },
  endsWith: {
    textKey: "filterConditionEndsWith",
    label: "Ends with",
    test: (v, [o]) => v !== null && v.endsWith(o!),
  },
  blank,
  notBlank,
}

const comparisonConditions: Record<string, ConditionDefinition<number>> = {
  equals: {
    textKey: "filterConditionEquals",
    label: "Equals",
    test: (v, [o]) => v === o,
  },
  notEqual: {
    textKey: "filterConditionNotEqual",
    label: "Doesn't equal",
    test: (v, [o]) => v !== o,
  },
  lessThan: {
    textKey: "filterConditionLessThan",
    label: "Less than",
    test: (v, [o]) => v !== null && v < o!,
  },
  lessThanOrEqual: {
    textKey: "filterConditionLessThanOrEqual",
    label: "Less than or equal",
    test: (v, [o]) => v !== null && v <= o!,
  },
  greaterThan: {
    textKey: "filterConditionGreaterThan",
    label: "Greater than",
    test: (v, [o]) => v !== null && v > o!,
  },
  greaterThanOrEqual: {
    textKey: "filterConditionGreaterThanOrEqual",
    label: "Greater than or equal",
    test: (v, [o]) => v !== null && v >= o!,
  },
  between: {
    textKey: "filterConditionBetween",
    label: "Between",
    operandCount: 2,
    test: (v, [from, to]) =>
      v !== null && v >= Math.min(from!, to!) && v <= Math.max(from!, to!),
  },
  blank,
  notBlank,
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/

function toDate(value: unknown): Date | null {
  if (isBlank(value)) return null
  if (value instanceof Date) return value
  if (typeof value === "string") {
    const match = DATE_ONLY.exec(value)
    if (match) return new Date(+match[1]!, +match[2]! - 1, +match[3]!)
  }
  const date = new Date(value as string | number)
  return Number.isNaN(date.getTime()) ? null : date
}

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
const startOfMinute = (date: Date) => Math.floor(date.getTime() / 60_000)

export const builtInFilterTypes = {
  text: {
    inputType: "text",
    parse: (value) =>
      isBlank(value) ? null : String(value).toLocaleLowerCase(),
    conditions: textConditions,
  } satisfies FilterTypeDefinition<string>,
  number: {
    inputType: "number",
    parse: (value) => {
      if (isBlank(value)) return null
      const number = Number(value)
      return Number.isNaN(number) ? null : number
    },
    conditions: comparisonConditions,
  } satisfies FilterTypeDefinition<number>,
  date: {
    inputType: "date",
    parse: (value) => {
      const date = toDate(value)
      return date && startOfDay(date)
    },
    conditions: comparisonConditions,
  } satisfies FilterTypeDefinition<number>,
  datetime: {
    inputType: "datetime-local",
    parse: (value) => {
      const date = toDate(value)
      return date && startOfMinute(date)
    },
    conditions: comparisonConditions,
  } satisfies FilterTypeDefinition<number>,
  boolean: {
    inputType: "text",
    parse: (value) =>
      isBlank(value) ? null : value === true || value === "true",
    conditions: {
      isTrue: {
        textKey: "filterConditionIsTrue",
        label: "Yes",
        operandCount: 0,
        test: (v) => v === true,
      },
      isFalse: {
        textKey: "filterConditionIsFalse",
        label: "No",
        operandCount: 0,
        test: (v) => v === false,
      },
      blank,
      notBlank,
    },
  } satisfies FilterTypeDefinition<boolean>,
} satisfies FilterTypeRegistry

export type BuiltInFilterType = keyof typeof builtInFilterTypes

/** The condition's label in the grid's language. */
export function getConditionLabel(
  definition: ConditionDefinition,
  text: DataGridText
): string {
  const translated = definition.textKey && text[definition.textKey]
  return typeof translated === "string" ? translated : definition.label
}

/** An operand from the text the user typed: a number for number inputs, `null` when empty. */
export function parseFilterOperand(
  input: string,
  filterType: FilterTypeDefinition | undefined
): FilterOperand {
  if (input === "") return null
  return filterType?.inputType === "number" ? Number(input) : input
}

export function getOperandCount(
  filterType: FilterTypeDefinition,
  condition: string
): number {
  return filterType.conditions[condition]?.operandCount ?? 1
}

/** A condition counts once its type is known and every operand it needs is filled in. */
export function isConditionComplete(
  filterType: FilterTypeDefinition,
  condition: FilterCondition
): boolean {
  if (!filterType.conditions[condition.condition]) return false
  const count = getOperandCount(filterType, condition.condition)
  for (let i = 0; i < count; i++) {
    if (filterType.parse(condition.values?.[i]) === null) return false
  }
  return true
}

export function isConditionFilterModel(
  value: unknown
): value is ConditionFilterModel {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as ConditionFilterModel).kind === "condition" &&
    Array.isArray((value as ConditionFilterModel).conditions)
  )
}

type Matcher = (value: unknown) => boolean

const compiled = new WeakMap<
  ConditionFilterModel,
  { filterType: FilterTypeDefinition; matches: Matcher }
>()

function compile(
  model: ConditionFilterModel,
  filterType: FilterTypeDefinition
): Matcher {
  const tests = model.conditions
    .filter((condition) => isConditionComplete(filterType, condition))
    .map((condition) => {
      const definition = filterType.conditions[condition.condition]!
      const operands = (condition.values ?? [])
        .slice(0, definition.operandCount ?? 1)
        .map((operand) => filterType.parse(operand))
      return (value: unknown) => definition.test(value, operands)
    })
  if (!tests.length) return () => true
  const parse = filterType.parse
  return model.join === "or"
    ? (value) => {
        const parsed = parse(value)
        return tests.some((test) => test(parsed))
      }
    : (value) => {
        const parsed = parse(value)
        return tests.every((test) => test(parsed))
      }
}

/** Whether a cell value passes a Condition Filter. Incomplete conditions are ignored. */
export function matchesConditionFilter(
  model: ConditionFilterModel,
  filterType: FilterTypeDefinition,
  value: unknown
): boolean {
  let entry = compiled.get(model)
  if (!entry || entry.filterType !== filterType) {
    entry = { filterType, matches: compile(model, filterType) }
    compiled.set(model, entry)
  }
  return entry.matches(value)
}
